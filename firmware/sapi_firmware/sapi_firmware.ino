/* Sapi, robô da Sapienza: programa do ESP32 (placa "ESP32 Dev Module").
   Recebe comandos do SapiLab por Bluetooth BLE ou pela rede Wi-Fi do próprio robô. Usa um modo de cada vez.
   Protocolo em docs/protocolo.md. Grave com Partition Scheme "Huge APP".
   Não precisa de bibliotecas além das que vêm com o pacote ESP32. */
#include <Arduino.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include <Preferences.h>
#include <WiFi.h>
#include <esp_http_server.h>
#include <unistd.h>
#include "angulos.h"
#include "pagina.h"

// Pinos: perna direita, perna esquerda, bota direita, bota esquerda (lados de quem olha o robô de frente).
const int PINO_SERVO[4] = {26, 27, 32, 33};
const int PINO_TRIG = 18, PINO_ECHO = 19, PINO_SOM = 25, PINO_LUZ = 4;
const int CANAL_SOM = 4, CANAL_LUZ = 6;               // canais longe dos servos (0 a 3)
const uint32_t MAX_MOVENDO = 180000, DESCANSO = 60000; // 3 minutos andando, 1 de descanso
const uint32_t SEM_SINAL = 6000, SOLTA_SERVO = 1000;   // app calado: para. Parado: desliga os servos.
const int PERTO_DEMAIS = 8;                            // cm

#define SVC "6e400001-b5a3-f393-e0a9-e50e24dcca9e"
#define RX  "6e400002-b5a3-f393-e0a9-e50e24dcca9e"
#define TX  "6e400003-b5a3-f393-e0a9-e50e24dcca9e"

Preferences mem;
BLECharacteristic* tx = nullptr;
httpd_handle_t site = nullptr;
volatile int dono = -1;                                // no Wi-Fi: a conexão do aparelho que comanda. Só um por vez.
bool wifi = false;
int senha = 0;                                         // 8 números, sorteados em cada robô
char nome[16];
QueueHandle_t fila;
volatile bool conectado = false, parar = false;
volatile uint32_t ultimoSinal = 0;
int zero[4], sentido[4], ciclos[3];                    // ciclos: casa, giro à esquerda, giro à direita
float pos[4] = {0, 0, 0, 0};
bool ligados = false;
uint32_t movendo = 0, fimMov = 0, descansaAte = 0;

// ---------- PWM, para as versões 2 e 3 do pacote ESP32 ----------
void pwmLiga(int pino, int canal, int hz, int bits) {
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  ledcAttachChannel(pino, hz, bits, canal);
#else
  ledcSetup(canal, hz, bits); ledcAttachPin(pino, canal);
#endif
}
void pwm(int pino, int canal, uint32_t v) {
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  ledcWrite(pino, v);
#else
  ledcWrite(canal, v);
#endif
}
void som(int hz) {
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  ledcWriteTone(PINO_SOM, hz);
#else
  ledcWriteTone(CANAL_SOM, hz);
#endif
}

// ---------- servos ----------
void servo(int i, float graus) {
  float us = 1500 + sentido[i] * graus * 10.3f + zero[i] * 10.3f;
  pwm(PINO_SERVO[i], i, (uint32_t)(us * 16384.0f / 20000.0f)); // 50 Hz, 14 bits
}
void escreve(const float a[4]) { for (int i = 0; i < 4; i++) { pos[i] = a[i]; servo(i, a[i]); } }
void liga() { // um de cada vez, para não derrubar a tensão das pilhas
  if (ligados) return;
  for (int i = 0; i < 4; i++) { servo(i, 0); pos[i] = 0; delay(200); }
  ligados = true;
}
void solta() { for (int i = 0; i < 4; i++) pwm(PINO_SERVO[i], i, 0); ligados = false; }
void pesNoChao() {
  float a[4], b[4]; for (int i = 0; i < 4; i++) a[i] = pos[i];
  for (int p = 1; p <= 20; p++) { for (int i = 0; i < 4; i++) b[i] = a[i] * (20 - p) / 20.0f; escreve(b); delay(20); }
  fimMov = millis();
}
int distancia() {
  digitalWrite(PINO_TRIG, LOW); delayMicroseconds(3);
  digitalWrite(PINO_TRIG, HIGH); delayMicroseconds(10); digitalWrite(PINO_TRIG, LOW);
  uint32_t t = pulseIn(PINO_ECHO, HIGH, 15000);
  return t ? (int)(t / 58) : 200;
}
bool deveParar() { return parar || !conectado || millis() - ultimoSinal > SEM_SINAL; }

// Devolve a resposta para o app.
const char* mover(const char* nome, int vezes, float vel, bool olha) {
  const Mov* m = nullptr;
  for (int i = 0; i < N_MOVS; i++) if (!strcmp(MOVS[i].nome, nome)) m = &MOVS[i];
  if (!m) return "ERR MOVIMENTO";
  if (descansaAte && (int32_t)(descansaAte - millis()) > 0) return "ERR DESCANSO";
  descansaAte = 0;
  if (millis() - fimMov > DESCANSO) movendo = 0;
  if (olha && distancia() < PERTO_DEMAIS) return "ERR OBSTACULO";
  uint32_t total = (uint32_t)(m->t * vel * vezes), ms;
  if (total > MAX_MOVENDO) return "ERR VALOR";
  if (movendo + total > MAX_MOVENDO) { // não cabe: descansa antes de sair do lugar, para não parar no meio da casa
    descansaAte = millis() + DESCANSO; if (!descansaAte) descansaAte = 1; movendo = 0; return "ERR DESCANSO"; }
  liga();
  uint32_t t0 = millis(); int volta = 0; const char* r = "OK";
  while ((ms = millis() - t0) < total) {
    if (deveParar()) { r = "ERR PARADO"; break; }
    if (movendo + ms > MAX_MOVENDO) { descansaAte = millis() + DESCANSO; if (!descansaAte) descansaAte = 1; r = "ERR DESCANSO"; break; }
    float a[4]; angulos(*m, ms, vezes, vel, a); escreve(a);
    int v = ms / (m->t * vel);
    if (olha && v != volta) { volta = v; if (distancia() < PERTO_DEMAIS) { r = "ERR OBSTACULO"; break; } }
    delay(10);
  }
  movendo += millis() - t0; pesNoChao();
  if (!strcmp(r, "ERR DESCANSO")) movendo = 0;
  return r;
}

// ---------- calibração guardada ----------
void carrega() {
  mem.begin("sapi", false); char k[4];
  for (int i = 0; i < 4; i++) { sprintf(k, "z%d", i); zero[i] = mem.getInt(k, 0); sprintf(k, "v%d", i); sentido[i] = mem.getInt(k, 1); }
  wifi = mem.getInt("w", 0); senha = mem.getInt("s", 0);
  ciclos[0] = mem.getInt("c", 11); ciclos[1] = mem.getInt("e", 5); ciclos[2] = mem.getInt("d", 5);
}
bool calibra(const char* k, int v) {
  int i = k[1] - '0';
  if (k[0] == 'z' && i >= 0 && i < 4 && abs(v) <= 15) { zero[i] = v; mem.putInt(k, v); return true; }
  if (k[0] == 'v' && i >= 0 && i < 4) { sentido[i] = -sentido[i]; mem.putInt(k, sentido[i]); return true; }
  int q = k[0] == 'c' ? 0 : k[0] == 'e' ? 1 : k[0] == 'd' ? 2 : -1;
  if (q >= 0 && !k[1] && v >= 1 && v <= 60) { ciclos[q] = v; mem.putInt(k, v); return true; }
  return false;
}

// Sorteia a senha da rede. Chame com o rádio já ligado: é ele que dá números imprevisíveis.
void sorteiaSenha() { senha = 10000000 + esp_random() % 90000000; mem.putInt("s", senha); }

// ---------- conversa com o app: igual no Bluetooth e no Wi-Fi ----------
struct Linha { char t[40]; };
struct Entrada { // junta os pedaços até completar uma linha
  Linha l; int n = 0;
  void recebe(const uint8_t* d, size_t q) {
    ultimoSinal = millis();
    for (size_t i = 0; i < q; i++) {
      if (d[i] != '\n') { if (n < 39) l.t[n++] = d[i]; continue; }
      l.t[n] = 0; n = 0;
      if (!strcmp(l.t, "P")) parar = true;           // parar passa na frente da fila
      else if (strcmp(l.t, "K")) { parar = false; xQueueSend(fila, &l, 0); }
    }
  }
} entrada;
void chega() { entrada.n = 0; ultimoSinal = millis(); conectado = true; }
void sai() { parar = true; conectado = false; xQueueReset(fila); } // parar: o passo em curso não continua se outro aparelho entrar logo

void mandaWs(int fd, const char* s) {
  httpd_ws_frame_t f = {}; f.type = HTTPD_WS_TYPE_TEXT; f.payload = (uint8_t*)s; f.len = strlen(s);
  httpd_ws_send_data(site, fd, &f);                    // entrega ao servidor e espera terminar
}
void responde(const char* s) {
  String t = String(s) + "\n";
  if (wifi) { int fd = dono; if (fd >= 0) mandaWs(fd, t.c_str()); return; }
  for (unsigned i = 0; i < t.length(); i += 20) { String p = t.substring(i, i + 20); tx->setValue((uint8_t*)p.c_str(), p.length()); tx->notify(); delay(8); }
}

// ---------- Bluetooth ----------
class Recebe : public BLECharacteristicCallbacks { void onWrite(BLECharacteristic* c) override { entrada.recebe(c->getData(), c->getLength()); } };
class Liga : public BLEServerCallbacks {
  void onConnect(BLEServer*) override { chega(); }
  void onDisconnect(BLEServer*) override { sai(); BLEDevice::startAdvertising(); }
};
void iniciaBluetooth() {
  BLEDevice::init(nome);
  BLEServer* s = BLEDevice::createServer(); s->setCallbacks(new Liga());
  BLEService* v = s->createService(SVC);
  tx = v->createCharacteristic(TX, BLECharacteristic::PROPERTY_NOTIFY); tx->addDescriptor(new BLE2902());
  BLECharacteristic* r = v->createCharacteristic(RX, BLECharacteristic::PROPERTY_WRITE | BLECharacteristic::PROPERTY_WRITE_NR);
  r->setCallbacks(new Recebe());
  v->start();
  BLEDevice::getAdvertising()->addServiceUUID(SVC); BLEDevice::getAdvertising()->setScanResponse(true);
  BLEDevice::startAdvertising();
}

// ---------- Wi-Fi: o robô cria a rede, entrega o SapiLab e recebe os comandos ----------
esp_err_t entregaPagina(httpd_req_t* q) {
  char u[48]; size_t n = strcspn(q->uri, "?#");
  if (n < sizeof u) {
    memcpy(u, q->uri, n); u[n] = 0;
    for (int i = 0; i < N_PAGINAS; i++) if (!strcmp(PAGINAS[i].uri, u)) {
      httpd_resp_set_type(q, PAGINAS[i].tipo); httpd_resp_set_hdr(q, "Cache-Control", "no-cache");
      if (PAGINAS[i].gzip) httpd_resp_set_hdr(q, "Content-Encoding", "gzip");
      return httpd_resp_send(q, (const char*)PAGINAS[i].dados, PAGINAS[i].n);
    }
  }
  httpd_resp_set_status(q, "404 Not Found"); return httpd_resp_send(q, "404", 3);
}
esp_err_t conversa(httpd_req_t* q) {
  if (q->method == HTTP_GET) return ESP_OK;            // acabou de conectar
  uint8_t b[64]; httpd_ws_frame_t f = {}; f.type = HTTPD_WS_TYPE_TEXT;
  esp_err_t e = httpd_ws_recv_frame(q, &f, 0); if (e != ESP_OK) return e;
  if (f.len > sizeof b) return ESP_FAIL;               // grande demais: fecha a conexão
  if (!f.len) return ESP_OK;
  f.payload = b; e = httpd_ws_recv_frame(q, &f, sizeof b); if (e != ESP_OK) return e;
  if (f.type != HTTPD_WS_TYPE_TEXT) return ESP_OK;
  int fd = httpd_req_to_sockfd(q);
  if (dono != fd) {
    const char* s; char t[24];
    if (dono >= 0) s = "ERR OCUPADO\n";
    else { chega(); dono = fd; sprintf(t, "N %s\n", nome); s = t; }
    httpd_ws_frame_t r = {}; r.type = HTTPD_WS_TYPE_TEXT; r.payload = (uint8_t*)s; r.len = strlen(s);
    e = httpd_ws_send_frame(q, &r); if (dono != fd) return e;
  }
  entrada.recebe(b, f.len); return ESP_OK;
}
void fechou(httpd_handle_t, int fd) { if (fd == dono) { dono = -1; sai(); } close(fd); }
bool iniciaWifi() {
  WiFi.persistent(false); WiFi.mode(WIFI_AP);
  if (!senha) sorteiaSenha();
  char s[12]; sprintf(s, "%d", senha);
  int canal = 1 + 5 * (int)((ESP.getEfuseMac() >> 40) % 3); // 1, 6 ou 11: espalha os robôs da sala
  if (!WiFi.softAP(nome, s, canal, 0, 4)) return false;
  WiFi.setTxPower(WIFI_POWER_11dBm);                   // alcance de uma sala, com picos menores nas pilhas
  httpd_config_t c = HTTPD_DEFAULT_CONFIG();
  c.lru_purge_enable = true; c.close_fn = fechou; c.uri_match_fn = httpd_uri_match_wildcard;
  if (httpd_start(&site, &c) != ESP_OK) return false;
  httpd_uri_t w = {}; w.uri = "/ws"; w.method = HTTP_GET; w.handler = conversa; w.is_websocket = true;
  httpd_uri_t p = {}; p.uri = "/*"; p.method = HTTP_GET; p.handler = entregaPagina;
  return httpd_register_uri_handler(site, &w) == ESP_OK && httpd_register_uri_handler(site, &p) == ESP_OK;
}

// Ligar com a mão parada na frente do sensor por 3 segundos troca de modo, sem precisar do app.
bool maoNoSensor() {
  int falhas = 0;
  for (int i = 0; i < 15; i++) {
    int d = distancia(); if (d < 2 || d > 12) { if (++falhas > 2) return false; }
    if (i % 5 == 4) { som(700 + i * 40); delay(80); som(0); }
    delay(200);
  }
  return true;
}
void avisa() { for (int i = 0; i < (wifi ? 2 : 1); i++) { som(wifi ? 1200 : 800); delay(90); som(0); delay(120); } } // 1 bipe: Bluetooth. 2 bipes: Wi-Fi.

void executa(const char* t) {
  char a[16] = "", b[16] = ""; int x = 0, y = 0; char s[64];
  switch (t[0]) {
    case 'A': case 'R': { // anda casas para a frente ou para trás
      int n = atoi(t + 1); if (n < 1 || n > 12) { responde("ERR VALOR"); break; }
      responde(mover(t[0] == 'A' ? "frente" : "tras", n * ciclos[0], 1, t[0] == 'A')); break; }
    case 'G': { bool e = strchr(t, 'E'); responde(mover(e ? "giroA" : "giroB", ciclos[e ? 1 : 2], 1, false)); break; }
    case 'D': if (sscanf(t, "D %15s %d %d", a, &x, &y) == 3 && x >= 1 && x <= 12 && y >= 100 && y <= 200) responde(mover(a, x, y / 100.0f, false)); else responde("ERR VALOR"); break;
    case 'T': if (sscanf(t, "T %d %d", &x, &y) == 2 && x >= 100 && x <= 4000 && y > 0 && y <= 2000) {
        som(x); uint32_t t0 = millis(); while (millis() - t0 < (uint32_t)y * 9 / 10 && !deveParar()) delay(5); som(0); delay(y / 10); responde("OK"); } else responde("ERR VALOR"); break;
    case 'L': x = entre(atoi(t + 1), 0, 100); pwm(PINO_LUZ, CANAL_LUZ, x * 255 / 100); responde("OK"); break;
    case 'S': sprintf(s, "S %d", distancia()); responde(s); break;
    case 'J': if (sscanf(t, "J %d %d", &x, &y) == 2 && x >= 0 && x < 4 && abs(y) <= 10) {
        liga(); float p[4] = {0, 0, 0, 0}; p[x] = y; escreve(p); delay(800); pesNoChao(); responde("OK"); } else responde("ERR VALOR"); break;
    case 'C': if (sscanf(t, "C %7s %d", b, &x) == 2 && calibra(b, x)) { liga(); pesNoChao(); responde("OK"); } else responde("ERR VALOR"); break;
    case 'I': sprintf(s, "I %d %d %d %d %d %d %d %d %d %d %d", zero[0], zero[1], zero[2], zero[3], sentido[0], sentido[1], sentido[2], sentido[3], ciclos[0], ciclos[1], ciclos[2]); responde(s); break;
    case 'W': // modo de conexão: W consulta, W 0 Bluetooth, W 1 Wi-Fi, W 2 sorteia outra senha (vale quando ligar de novo)
      if (!t[1] || !strcmp(t, "W 2")) { if (t[1]) sorteiaSenha(); sprintf(s, "W %d %s %d", wifi, nome, senha); responde(s); break; }
      if (strcmp(t, "W 0") && strcmp(t, "W 1")) { responde("ERR VALOR"); break; }
      responde("OK"); if ((t[2] == '1') == wifi) break;
      mem.putInt("w", t[2] == '1'); delay(400); solta(); ESP.restart(); break;
    default: responde("ERR COMANDO");
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(PINO_TRIG, OUTPUT); pinMode(PINO_ECHO, INPUT);
  fila = xQueueCreate(8, sizeof(Linha));
  carrega();
  for (int i = 0; i < 4; i++) { pwmLiga(PINO_SERVO[i], i, 50, 14); pwm(PINO_SERVO[i], i, 0); } // começam soltos
  pwmLiga(PINO_SOM, CANAL_SOM, 1000, 10); som(0);
  pwmLiga(PINO_LUZ, CANAL_LUZ, 5000, 8); pwm(PINO_LUZ, CANAL_LUZ, 40);
  sprintf(nome, "Sapi-%04X", (unsigned)((ESP.getEfuseMac() >> 32) & 0xFFFF));
  if (maoNoSensor()) { wifi = !wifi; mem.putInt("w", wifi); }
  bool ok = true; if (wifi) ok = iniciaWifi(); else { iniciaBluetooth(); if (!senha) sorteiaSenha(); }
  if (ok) avisa(); else { som(200); delay(1500); som(0); } // som grave e longo: o Wi-Fi não abriu
  char s[96]; sprintf(s, "%s, modo %s, senha do Wi-Fi: %d", nome, wifi ? "Wi-Fi (http://192.168.4.1)" : "Bluetooth", senha); Serial.println(s);
}

void loop() {
  Linha l;
  if (xQueueReceive(fila, &l, pdMS_TO_TICKS(20))) executa(l.t);
  if (ligados && millis() - fimMov > SOLTA_SERVO) solta(); // nunca segura um servo parado
  if (wifi && dono >= 0 && millis() - ultimoSinal > SEM_SINAL) { dono = -1; sai(); } // aparelho sumiu: libera para outro
  if (!conectado) som(0);
}

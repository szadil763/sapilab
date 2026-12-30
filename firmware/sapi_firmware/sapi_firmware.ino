/* Sapi, robô da Sapienza: programa do ESP32 (placa "ESP32 Dev Module").
   Recebe comandos do SapiLab por Bluetooth BLE. Protocolo em docs/protocolo.md.
   Não precisa de bibliotecas além das que vêm com o pacote ESP32. */
#include <Arduino.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include <Preferences.h>
#include "angulos.h"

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
BLECharacteristic* tx;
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

// ---------- Bluetooth ----------
void responde(const char* s) {
  String t = String(s) + "\n";
  for (unsigned i = 0; i < t.length(); i += 20) { String p = t.substring(i, i + 20); tx->setValue((uint8_t*)p.c_str(), p.length()); tx->notify(); delay(8); }
}
struct Linha { char t[40]; };
class Recebe : public BLECharacteristicCallbacks {
  Linha l; int n = 0;
  void onWrite(BLECharacteristic* c) override {
    uint8_t* d = c->getData(); size_t q = c->getLength(); ultimoSinal = millis();
    for (size_t i = 0; i < q; i++) {
      if (d[i] != '\n') { if (n < 39) l.t[n++] = d[i]; continue; }
      l.t[n] = 0; n = 0;
      if (!strcmp(l.t, "P")) parar = true;           // parar passa na frente da fila
      else if (strcmp(l.t, "K")) { parar = false; xQueueSend(fila, &l, 0); }
    }
  }
};
class Liga : public BLEServerCallbacks {
  void onConnect(BLEServer*) override { conectado = true; parar = false; ultimoSinal = millis(); }
  void onDisconnect(BLEServer*) override { conectado = false; xQueueReset(fila); BLEDevice::startAdvertising(); }
};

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
  static char nome[16]; sprintf(nome, "Sapi-%04X", (unsigned)((ESP.getEfuseMac() >> 32) & 0xFFFF));
  BLEDevice::init(nome);
  BLEServer* s = BLEDevice::createServer(); s->setCallbacks(new Liga());
  BLEService* v = s->createService(SVC);
  tx = v->createCharacteristic(TX, BLECharacteristic::PROPERTY_NOTIFY); tx->addDescriptor(new BLE2902());
  BLECharacteristic* r = v->createCharacteristic(RX, BLECharacteristic::PROPERTY_WRITE | BLECharacteristic::PROPERTY_WRITE_NR);
  r->setCallbacks(new Recebe());
  v->start();
  BLEDevice::getAdvertising()->addServiceUUID(SVC); BLEDevice::getAdvertising()->setScanResponse(true);
  BLEDevice::startAdvertising();
  Serial.println(nome);
}

void loop() {
  Linha l;
  if (xQueueReceive(fila, &l, pdMS_TO_TICKS(20))) executa(l.t);
  if (ligados && millis() - fimMov > SOLTA_SERVO) solta(); // nunca segura um servo parado
  if (!conectado) som(0);
}

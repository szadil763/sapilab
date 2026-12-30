#include "../firmware/sapi_firmware/sapi_firmware.ino"
#include <cassert>
#include <functional>
uint32_t AGORA = 1000; int ECO = 0; std::map<int, uint32_t> PWM; void (*TIQUE)() = nullptr; S_ Serial; E_ ESP; std::string SAIDA; BLECharacteristicCallbacks* ENTRA; BLEServerCallbacks* LIGA;
int REINICIOS = 0; WiFi_ WiFi; httpd_config_t CFG; std::vector<httpd_uri_t> ROTAS; std::map<int, std::string> WS;
BLECharacteristic W; uint32_t EM = 0; const char* DEPOIS = nullptr; bool VIVO = true, CAI = false;
void manda(const char* t) { W.v = std::string(t) + "\n"; ENTRA->onWrite(&W); }
void tique() { static uint32_t k = 0; if (VIVO && AGORA - k > 1500) { k = AGORA; manda("K"); } if (EM && AGORA >= EM) { EM = 0; if (CAI) { CAI = false; LIGA->onDisconnect(nullptr); } else manda(DEPOIS); } }
std::string pede(const char* t) { SAIDA = ""; manda(t); for (int i = 0; i < 3 && SAIDA.empty(); i++) loop(); return SAIDA; }
void quer(const char* t, const char* r) { std::string s = pede(t); printf("%-14s -> %s", t, s.c_str()); assert(s == std::string(r) + "\n"); }
bool soltos() { for (int p : {26, 27, 32, 33}) if (PWM[p]) return false; return true; }
int ws(int fd, const char* t) { httpd_req_t q{}; q.fd = fd; q.dados = t; return ROTAS[0].handler(&q); }
std::string pedeWs(int fd, const char* t) { WS[fd] = ""; ws(fd, (std::string(t) + "\n").c_str()); for (int i = 0; i < 3 && WS[fd].empty(); i++) loop(); return WS[fd]; }
void tiqueWs() { static uint32_t k = 0; if (VIVO && AGORA - k > 1500) { k = AGORA; ws(5, "K\n"); } if (EM && AGORA >= EM) { EM = 0; if (CAI) { CAI = false; CFG.close_fn(nullptr, 5); ws(9, "K\n"); VIVO = false; } else ws(5, DEPOIS); } }
void testaWifi() {
  // pelo Bluetooth: consulta, senha nova e troca de modo
  std::string s = pede("W"); int modo, a, b; char n[16]; assert(sscanf(s.c_str(), "W %d %15s %d", &modo, n, &a) == 3 && !modo && !strcmp(n, "Sapi-12AB") && a >= 10000000 && a <= 99999999);
  s = pede("W 2"); sscanf(s.c_str(), "W %d %15s %d", &modo, n, &b); assert(a != b); quer("W 3", "ERR VALOR"); quer("W 0", "OK"); assert(!REINICIOS); quer("W 1", "OK"); assert(REINICIOS == 1 && soltos() && mem.getInt("w", 0) == 1);
  // religa no Wi-Fi
  TIQUE = nullptr; conectado = false; setup(); assert(wifi && WiFi.rede == "Sapi-12AB" && WiFi.senha == std::to_string(b) && (WiFi.canal == 1 || WiFi.canal == 6 || WiFi.canal == 11) && ROTAS.size() == 2);
  auto pg = [](const char* u) { httpd_req_t q{}; q.method = HTTP_GET; strcpy(q.uri, u); ROTAS[1].handler(&q); return q; };
  auto q = pg("/"); assert(q.gzip && (uint8_t)q.corpo[0] == 0x1f && q.tipo.find("text/html") == 0); assert(pg("/js/app.js?x=1").corpo.size() > 1000); assert(!pg("/fontes/fredoka.woff2").gzip); assert(pg("/nada").status == "404 Not Found"); assert(pg(std::string(400, 'a').insert(0, "/").c_str()).status == "404 Not Found");
  httpd_req_t aperto{}; aperto.method = HTTP_GET; assert(ROTAS[0].handler(&aperto) == ESP_OK && !conectado);
  assert(pedeWs(5, "K") == "N Sapi-12AB\n" && conectado); TIQUE = tiqueWs; delay(61000);
  assert(pedeWs(5, "A 1") == "OK\n"); assert(pedeWs(9, "A 1") == "ERR OCUPADO\n"); for (int i = 0; i < 80; i++) loop(); assert(soltos()); puts("Wi-Fi: anda, e só um aparelho comanda");
  assert(ws(9, std::string(300, 'x').c_str()) == ESP_FAIL);
  EM = AGORA + 1500; DEPOIS = "P\n"; uint32_t t = AGORA; assert(pedeWs(5, "A 3") == "ERR PARADO\n" && AGORA - t < 3500); puts("Wi-Fi: parar funciona no meio do passo");
  VIVO = false; t = AGORA; pedeWs(5, "A 3"); assert(AGORA - t < 8000); for (int i = 0; i < 80; i++) loop(); assert(soltos() && dono == -1 && !conectado); puts("Wi-Fi: aparelho sumiu, parou e liberou o comando");
  assert(pedeWs(9, "K") == "N Sapi-12AB\n"); CFG.close_fn(nullptr, 9); assert(dono == -1);
  VIVO = true; pedeWs(5, "K"); EM = AGORA + 1500; CAI = true; t = AGORA; pedeWs(5, "A 3"); assert(AGORA - t < 3500 && dono == 9); puts("Wi-Fi: conexão caiu, parou, mesmo com outro aparelho entrando na hora"); CFG.close_fn(nullptr, 9);
  // mão no sensor ao ligar: volta para o Bluetooth sem app
  TIQUE = nullptr; ECO = 58 * 5; setup(); assert(!wifi && mem.getInt("w", 1) == 0); ECO = 58 * 40; setup(); assert(!wifi); ECO = 0; puts("mão no sensor troca o modo");
}
int main(int c, char** v) {
  if (c > 1) { for (int i = 0; i < N_MOVS; i++) for (float t = 0; t < MOVS[i].t * 3; t += 37) { float a[4]; angulos(MOVS[i], t, 3, 1, a); printf("%s %.0f %.3f %.3f %.3f %.3f\n", MOVS[i].nome, t, a[0], a[1], a[2], a[3]); } return 0; }
  setup(); TIQUE = tique; assert(soltos()); LIGA->onConnect(nullptr);
  uint32_t t = AGORA; quer("A 1", "OK"); assert(AGORA - t > 11000 && AGORA - t < 14000);
  for (int i = 0; i < 80; i++) loop(); assert(soltos()); puts("servos soltos depois de parar");
  quer("D lua 2 100", "OK"); quer("D jamal 1 150", "OK"); quer("D nada 2 100", "ERR MOVIMENTO"); quer("D lua 99 100", "ERR VALOR"); quer("X", "ERR COMANDO");
  quer("S", "S 200"); ECO = 58 * 5; quer("S", "S 5"); quer("A 1", "ERR OBSTACULO"); quer("R 1", "OK"); ECO = 0;
  quer("C z0 3", "OK"); quer("C v1 0", "OK"); quer("C c 20", "OK"); quer("C q 3", "ERR VALOR"); quer("C z9 1", "ERR VALOR"); quer("I", "I 3 0 0 0 1 -1 1 1 20 5 5"); quer("C c 11", "OK");
  EM = AGORA + 2000; DEPOIS = "P"; t = AGORA; quer("A 3", "ERR PARADO"); assert(AGORA - t < 3500);
  VIVO = false; t = AGORA; quer("A 3", "ERR PARADO"); assert(AGORA - t < 8000); puts("parou sem sinal do app"); VIVO = true;
  EM = AGORA + 1500; CAI = true; t = AGORA; pede("A 3"); assert(AGORA - t < 3500); puts("parou quando a conexão caiu"); LIGA->onConnect(nullptr);
  int n = 0; std::string s; while (t = AGORA, (s = pede("A 4")) == "OK\n" && n < 20) n++; assert(AGORA - t < 500); printf("descanso depois de %d vezes: %s", n, s.c_str()); assert(s == "ERR DESCANSO\n" && n < 6);
  quer("A 1", "ERR DESCANSO"); delay(61000); quer("A 1", "OK"); testaWifi(); puts("firmware: tudo certo");
}

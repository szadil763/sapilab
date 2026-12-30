#include "../firmware/sapi_firmware/sapi_firmware.ino"
#include <cassert>
#include <functional>
uint32_t AGORA = 1000; int ECO = 0; std::map<int, uint32_t> PWM; void (*TIQUE)() = nullptr; S_ Serial; E_ ESP; std::string SAIDA; BLECharacteristicCallbacks* ENTRA; BLEServerCallbacks* LIGA;
BLECharacteristic W; uint32_t EM = 0; const char* DEPOIS = nullptr; bool VIVO = true, CAI = false;
void manda(const char* t) { W.v = std::string(t) + "\n"; ENTRA->onWrite(&W); }
void tique() { static uint32_t k = 0; if (VIVO && AGORA - k > 1500) { k = AGORA; manda("K"); } if (EM && AGORA >= EM) { EM = 0; if (CAI) { CAI = false; LIGA->onDisconnect(nullptr); } else manda(DEPOIS); } }
std::string pede(const char* t) { SAIDA = ""; manda(t); for (int i = 0; i < 3 && SAIDA.empty(); i++) loop(); return SAIDA; }
void quer(const char* t, const char* r) { std::string s = pede(t); printf("%-14s -> %s", t, s.c_str()); assert(s == std::string(r) + "\n"); }
bool soltos() { for (int p : {26, 27, 32, 33}) if (PWM[p]) return false; return true; }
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
  quer("A 1", "ERR DESCANSO"); delay(61000); quer("A 1", "OK"); puts("firmware: tudo certo");
}

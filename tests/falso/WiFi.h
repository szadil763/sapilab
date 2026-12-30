#pragma once
#include "Arduino.h"
#define WIFI_AP 2
#define WIFI_POWER_11dBm 44
struct WiFi_ { std::string rede, senha; int canal = 0; void persistent(bool) {} void mode(int) {} void setTxPower(int) {}
  bool softAP(const char* r, const char* s, int c, int, int) { rede = r; senha = s; canal = c; return senha.size() >= 8; } }; extern WiFi_ WiFi;

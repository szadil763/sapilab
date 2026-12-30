// Arduino de mentira, só para conferir o programa no computador.
#pragma once
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <cstdlib>
#include <string>
#include <map>
#include <deque>
#define ESP_ARDUINO_VERSION_MAJOR 3
#define HIGH 1
#define LOW 0
#define OUTPUT 1
#define INPUT 0
#define pdMS_TO_TICKS(x) (x)
extern uint32_t AGORA; extern int ECO; extern std::map<int, uint32_t> PWM; extern void (*TIQUE)();
inline uint32_t millis() { return AGORA; }
inline void delay(uint32_t m) { while (m--) { AGORA++; if (TIQUE) TIQUE(); } }
inline void delayMicroseconds(int) {} inline void pinMode(int, int) {} inline void digitalWrite(int, int) {}
inline uint32_t pulseIn(int, int, int) { return ECO; }
inline void ledcAttachChannel(int, int, int, int) {} inline void ledcWrite(int p, uint32_t v) { PWM[p] = v; } inline void ledcWriteTone(int, int) {}
struct String { std::string s; String(const char* c) : s(c) {} String(std::string c) : s(c) {} unsigned length() const { return s.size(); } const char* c_str() const { return s.c_str(); } String substring(unsigned a, unsigned b) const { return String(s.substr(a, b - a)); } };
inline String operator+(const String& a, const char* b) { return String(a.s + b); }
struct Fila { std::deque<std::string> d; size_t n; }; typedef Fila* QueueHandle_t;
inline Fila* xQueueCreate(int, size_t n) { auto f = new Fila; f->n = n; return f; }
inline int xQueueSend(Fila* f, const void* p, int) { f->d.emplace_back((const char*)p, f->n); return 1; }
inline int xQueueReceive(Fila* f, void* p, int t) { if (f->d.empty()) { delay(t); return 0; } memcpy(p, f->d.front().data(), f->n); f->d.pop_front(); return 1; }
inline void xQueueReset(Fila* f) { f->d.clear(); }
struct S_ { void begin(int) {} void println(const char*) {} }; extern S_ Serial;
extern int REINICIOS; inline uint32_t esp_random() { static uint32_t n = 7; return n = n * 1103515245u + 12345u; }
struct E_ { void restart() { REINICIOS++; } uint64_t getEfuseMac() { return 0x12AB00000000ull; } }; extern E_ ESP;

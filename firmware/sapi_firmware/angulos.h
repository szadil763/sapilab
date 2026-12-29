// Mesma conta de js/motor.js. Mantenha as duas iguais; tests/firmware.test.sh compara.
#pragma once
#include <math.h>
#include "movimentos.h"
inline float entre(float v, float a, float b) { return v < a ? a : (v > b ? b : v); }
inline void angulos(const Mov& m, float ms, int vezes, float vel, float s[4]) {
  float T = m.t * vel, total = T * vezes, tp = T / m.partes;
  if (ms < 0 || ms >= total) { s[0] = s[1] = s[2] = s[3] = 0; return; }
  int i = (int)(ms / tp) % m.partes;
  float x = fmodf(ms, tp), e = fminf(1, fminf(ms / SUAVE_MS, (total - ms) / SUAVE_MS));
  if (m.partes > 1) e = fminf(e, fminf(x / SUAVE_MS, (tp - x) / SUAVE_MS));
  if (e < 0) e = 0;
  for (int k = 0; k < 4; k++) {
    const Onda& j = m.o[i][k];
    float w = sinf(6.2831853f * j.harm * x / tp + j.fase * 0.0174532925f);
    float lim = k < 2 ? LIM_QUADRIL : LIM_TORNOZELO;
    s[k] = entre(e * (j.centro + w * (w > 0 ? j.mais : j.menos)), -lim, lim);
  }
}

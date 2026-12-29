/* Movimentos do Sapi: a mesma tabela serve ao simulador e ao firmware.
   Cada junta: [centro, amplitude quando a onda é positiva, quando é negativa, fase em graus, harmônico].
   Ordem das juntas: quadril direito, quadril esquerdo, tornozelo direito, tornozelo esquerdo.
   Depois de mudar aqui, rode: node tools/gerar-movimentos.js */
(function (raiz) {
  const LIMITE = { quadril: 12, tornozelo: 17 };
  const P = [0, 0, 0, 0, 1];
  const MOV = {
    frente:   { t: 1050, partes: [[[0, 12, 12, 90, 1], [0, 12, 12, 90, 1], [0, -12, -17, 0, 1], [0, -17, -12, 0, 1]]] },
    tras:     { t: 1050, partes: [[[0, -12, -12, 90, 1], [0, -12, -12, 90, 1], [0, -12, -17, 0, 1], [0, -17, -12, 0, 1]]] },
    giroA:    { t: 1050, partes: [[[1.5, -8.5, -8.5, 90, 1], [-1.5, 8.5, 8.5, 90, 1], [0, -12, -17, 0, 1], [0, -17, -12, 0, 1]]] },
    giroB:    { t: 1050, partes: [[[1.5, 8.5, 8.5, 90, 1], [-1.5, -8.5, -8.5, 90, 1], [0, -12, -17, 0, 1], [0, -17, -12, 0, 1]]] },
    gingar:   { t: 1000, partes: [[P, P, [0, 17, 12, 0, 1], [0, 12, 17, 0, 1]]] },
    torcer:   { t: 1000, partes: [[[0, 12, 12, 0, 1], [0, 12, 12, 0, 1], P, P]] },
    pontinha: { t: 1000, partes: [[P, P, [-8.5, 8.5, 8.5, 90, 1], [8.5, -8.5, -8.5, 90, 1]]] },
    lua:      { t: 1050, partes: [[[0, -12, -12, 90, 1], [0, -12, -12, 90, 1], [0, -6.3, -9, 0, 1], [0, -9, -6.3, 0, 1]]] },
    deslizeE: { t: 1000, partes: [[P, P, [-8, 9, 9, 0, 1], [8, 9, 9, -60, 1]]] },
    deslizeD: { t: 1000, partes: [[P, P, [-8, 9, 9, 0, 1], [8, 9, 9, 60, 1]]] },
    jamal:    { t: 2400, partes: [
      [[0, 10, 10, 0, 1], [0, 10, 10, 0, 1], [9, 7, 7, 0, 3], [10, 2, 2, 0, 3]],
      [[0, -10, -10, 0, 1], [0, -10, -10, 0, 1], [-10, 2, 2, 0, 3], [-9, 7, 7, 0, 3]]] },
    onda:     { t: 1200, partes: [[[0, 8, 8, 0, 1], [0, -8, -8, 0, 1], [0, 12, 12, 90, 1], [0, 12, 12, 0, 1]]] },
    tremer:   { t: 300,  partes: [[[0, 4, 4, 0, 1], [0, -4, -4, 0, 1], [0, 5, 5, 90, 1], [0, 5, 5, 90, 1]]] },
  };
  const SUAVE = 250;
  // Ângulos no instante ms de um movimento repetido "vezes" vezes. vel: 1 normal, acima de 1 mais lento.
  function angulos(nome, ms, vezes, vel) {
    const m = MOV[nome], T = m.t * (vel || 1), total = T * vezes, n = m.partes.length, tp = T / n;
    if (ms < 0 || ms >= total) return [0, 0, 0, 0];
    const i = Math.floor(ms / tp) % n, x = (ms % tp);
    let e = Math.min(1, ms / SUAVE, (total - ms) / SUAVE);
    if (n > 1) e = Math.min(e, x / SUAVE, (tp - x) / SUAVE);
    e = Math.max(0, e);
    return m.partes[i].map((j, k) => {
      const w = Math.sin(2 * Math.PI * j[4] * x / tp + j[3] * Math.PI / 180);
      const lim = k < 2 ? LIMITE.quadril : LIMITE.tornozelo;
      return Math.max(-lim, Math.min(lim, e * (j[0] + w * (w > 0 ? j[1] : j[2]))));
    });
  }
  // Medidos na simulação física do modelo. O robô real precisa ser calibrado.
  const PADRAO = { ciclosCasa: 11, ciclosGiroE: 5, ciclosGiroD: 5 };
  const api = { PADRAO, LIMITE, MOV, SUAVE, angulos };
  if (typeof module !== 'undefined') module.exports = api; else raiz.SapiMotor = api;
})(this);

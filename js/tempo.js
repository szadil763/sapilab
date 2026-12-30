/* Quanto tempo o programa leva no robô, contando os descansos. Os motores andam no máximo 3 minutos e param 1. */
(function (raiz) {
  const node = typeof module !== 'undefined', B = node ? require('./blocos.js') : raiz.SapiBlocos, M = node ? require('./motor.js') : raiz.SapiMotor;
  const LIMITE = 175000, DESCANSO = 61000; // um pouco dentro dos 180 s e 60 s do programa do robô
  // Tempo de motor ligado em um passo, em ms. Zero para som, luz e espera.
  function movendo(t, d) {
    if (t === 'andar') return M.PADRAO.ciclosCasa * M.MOV[d.tras ? 'tras' : 'frente'].t;
    if (t === 'girar') return d.lado === 'E' ? M.PADRAO.ciclosGiroE * M.MOV.giroA.t : M.PADRAO.ciclosGiroD * M.MOV.giroB.t;
    if (t === 'dancar') return M.MOV[d.m].t * d.vel * d.vezes;
    return 0;
  }
  const PES = 400; // o robô volta os pés ao chão depois de cada movimento
  /* Conta o tempo de motor. cabe(): dá para fazer o passo sem descansar? Parado por 1 minuto, zera. */
  function relogio() {
    let gasto = 0, parado = 0;
    return { cabe: (ms) => !ms || gasto + ms <= LIMITE, soma: (ms) => { if (ms) { gasto += ms; parado = 0; } }, espera: (ms) => { parado += ms; if (parado > DESCANSO) gasto = 0; }, zera: () => { gasto = 0; parado = 0; } };
  }
  // Roda o programa sem mexer na tela. Devolve { ms, descansos }, ou null se ele tem erro ou está vazio.
  async function estima(prog, m) {
    let ms = 0, descansos = 0; const r = relogio();
    const conta = (q) => { ms += q; r.espera(q); };
    try {
      await B.executar(prog, m, { ativo: async () => { conta(120); }, sensor: async () => { conta(100); return B.distancia(m); },
        passo: async (t, d) => { const v = movendo(t, d); if (!r.cabe(v)) { descansos++; ms += DESCANSO; r.zera(); } if (v) { ms += v + PES; r.soma(v); } else conta(t === 'nota' || t === 'esperar' ? d.ms : 150); } }, () => false);
    } catch { return null; }
    return ms ? { ms, descansos } : null;
  }
  function escreve(e) {
    if (!e) return '';
    const s = Math.max(5, Math.round(e.ms / 5000) * 5), min = Math.floor(s / 60), seg = s % 60;
    return `No robô: cerca de ${[min ? min + ' min' : '', seg ? seg + ' s' : ''].filter(Boolean).join(' ')}` + (e.descansos ? `, com ${e.descansos} descanso${e.descansos > 1 ? 's' : ''} de 1 min` : '');
  }
  const api = { LIMITE, DESCANSO, movendo, relogio, estima, escreve };
  if (node) module.exports = api; else raiz.SapiTempo = api;
})(this);

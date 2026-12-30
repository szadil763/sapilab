// Tempo previsto e descansos. O limite de 3 minutos nunca pode ser passado.
const B = require('../js/blocos.js'), H = require('../js/tempo.js'), assert = require('assert'), N = B.novo;
const casas = (n) => [N('repetir', { n: '' + n }, [N('andar', { n: '1' }), N('andar', { n: '1', d: 'tras' })])];
(async () => {
  assert.equal(await H.estima([], B.mundo()), null); assert.equal(await H.estima([N('andar', { n: '6' })], B.mundo()), null, 'o tabuleiro vai até 5');
  let e = await H.estima([N('andar', { n: '5' })], B.mundo()); assert.equal(e.descansos, 0); assert(Math.abs(e.ms - 5 * 11950) < 500); console.log(H.escreve(e));
  e = await H.estima(casas(7), B.mundo()); assert.equal(e.descansos, 0); e = await H.estima(casas(8), B.mundo()); assert.equal(e.descansos, 1); console.log(H.escreve(e));
  e = await H.estima([...casas(7), N('esperar', { s: '30' }), N('esperar', { s: '30' }), N('esperar', { s: '5' }), ...casas(7)], B.mundo()); assert.equal(e.descansos, 0, 'espera longa já é descanso');
  assert(await H.estima([N('irn', { x: 'n', y: '1' })], B.mundo()) === null);
  console.log('tempo: tudo certo');
})().catch((e) => { console.error(e); process.exit(1); });

const B = require('../js/blocos.js'), M = require('../js/motor.js'), assert = require('assert'), N = B.novo;
const corpo = (m) => ({ ativo: async () => {}, passo: async () => {}, sensor: async () => B.distancia(m) });
const roda = async (id, p) => { const d = B.DESAFIOS.find((x) => x.id === id), m = B.mundo({ ...d.m, obst: d.m.obst || [] }); await B.executar(p, m, corpo(m), () => false); return !!d.ok(m, p); };
const vai = (x, y) => [N('ir', { x: '' + x, y: '' + y }), N('marcar')];
(async () => {
  assert.equal(B.conta('2n+1', 3), 7); assert.equal(B.conta('-(n-4)*2', 1), 6);
  for (const ruim of ['', '2+', 'n', 'alert(1)', '(2', '2)']) assert.throws(() => B.conta(ruim, null), B.Aviso, ruim);
  assert(await roda('escola', [N('andar', { n: '3' }), N('girar'), N('andar', { n: '4' })]) === false, 'há obstáculo em (2,3)?') ;
})().catch(async (e) => { assert(/obstáculo/.test(e.message)); }).then(async () => {
  assert(await roda('escola', [N('olhar', { d: 'norte' }), N('andar', { n: '3' })]) === false);
  assert(await roda('quadrado', [...vai(1, 1), ...vai(4, 1), ...vai(4, 4), ...vai(1, 4)]));
  assert(await roda('espelho', [...vai(-1, 1), ...vai(-3, 2), ...vai(-2, 3)]));
  assert(await roda('reta', [N('repetir', { n: '4' }, [N('irn'), N('marcar')])]));
  assert(await roda('desvio', [N('andar', { n: '2' }), N('seObst', {}, [N('ir', { x: '1', y: '2' }), N('ir', { x: '1', y: '5' })]), N('ir', { x: '0', y: '5' })]));
  assert(await roda('show', [N('repetir', { n: '2' }, ['jamal', 'lua', 'onda'].map((m) => N('dancar', { m, v: '1' })))]));
  assert(await roda('escola', [N('andar', { n: '1' }), N('olhar', { d: 'leste' }), N('andar', { n: '4' }), N('olhar', { d: 'norte' }), N('andar', { n: '2' })]));
  for (const n in M.MOV) for (let t = 0; t < 4 * M.MOV[n].t; t += 5) { const a = M.angulos(n, t, 4); a.forEach((v, k) => assert(Math.abs(v) <= (k < 2 ? 12 : 17) + 1e-9, n)); }
  assert.equal(B.limpar([{ t: 'constructor' }, { t: 'andar', p: { n: '<b>', d: 'x' } }]).length, 1);
  console.log('app: tudo certo');
}).catch((e) => { console.error(e); process.exit(1); });

// Confere no simulador os programas usados nos planos de aula.
const B = require('../js/blocos.js'), assert = require('assert'), N = B.novo;
const des = (id) => B.DESAFIOS.find((d) => d.id === id), and = (n, d = 'frente') => N('andar', { n: '' + n, d }), gira = (l = 'D') => N('girar', { l }), olha = (d) => N('olhar', { d }), ir = (x, y) => N('ir', { x: '' + x, y: '' + y }), mar = () => N('marcar'), rep = (n, ...c) => N('repetir', { n: '' + n }, c), irn = (x, y) => N('irn', { x, y });
async function roda(p, mundo = {}) { const m = B.mundo({ ...mundo, obst: mundo.obst || [] }); await B.executar(p, m, { ativo: async () => {}, passo: async () => {}, sensor: async () => B.distancia(m) }, () => false); return m; }
const marcas = (m) => m.marcas.map((q) => q.slice(0, 2).join()).join(' ');
(async () => {
  let m, p;
  p = [and(1), olha('leste'), and(4), olha('norte'), and(2)]; m = await roda(p, des('escola').m); assert(des('escola').ok(m, p)); console.log('1 escola ok');
  m = await roda([ir(1, 1), mar(), ir(5, 1), mar(), ir(5, 4), mar(), ir(1, 4), mar(), ir(1, 1)]); console.log('2 retângulo', marcas(m), 'fim', m.x, m.y);
  p = [rep(4, and(3), gira())]; m = await roda(p); console.log('3 quadrado fim', m.x, m.y, 'blocos', B.contar(p)); assert(!m.x && !m.y);
  m = await roda([rep(3, and(1), gira(), and(1), gira('E'), mar())]); console.log('3 escada', marcas(m));
  p = [ir(-1, 1), mar(), ir(-3, 2), mar(), ir(-2, 3), mar()]; m = await roda(p, des('espelho').m); assert(des('espelho').ok(m, p)); console.log('4 espelho ok');
  p = [rep(4, irn('n', 'n+1'), mar())]; m = await roda(p, des('reta').m); assert(des('reta').ok(m, p)); console.log('5 reta ok');
  m = await roda([rep(3, irn('n', '2n-1'), mar())]); console.log('5 2n-1', marcas(m)); m = await roda([rep(5, irn('n', '6-n'), mar())]); console.log('5 6-n', marcas(m));
  console.log('6', JSON.stringify(des('desvio').m), des('desvio').oque, des('desvio').prof);
  for (const obst of [[], [[0, 3]]]) { p = [and(2), N('seObst', { cm: '15' }, [gira(), and(1), gira('E'), and(3), gira('E'), and(1)], [and(3)])]; m = await roda(p, { obst }); console.log('6 obst', JSON.stringify(obst), m.x, m.y); assert(m.x === 0 && m.y === 5); }
  m = await roda([rep(2, irn('n', 'n'))]); m = await roda([ir(1, 1), mar(), ir(2, 1), mar(), ir(1, 2), mar()]); console.log('7 triângulo', marcas(m)); m = await roda([ir(2, 2), mar(), ir(4, 2), mar(), ir(2, 4), mar()]); console.log('7 dobro', marcas(m));
  p = [rep(2, N('dancar', { m: 'jamal', v: '2' }), N('dancar', { m: 'lua', v: '2' }), N('dancar', { m: 'onda', v: '2' })), N('musica')]; m = await roda(p); assert(des('show').ok(m, p)); console.log('8 show ok', des('show').oque);
  console.log('aulas: tudo certo');
})().catch((e) => { console.error(e); process.exit(1); });

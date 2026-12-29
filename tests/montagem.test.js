// A montagem usa os mesmos pinos do programa, e cada fio liga pontos da mesma rede elétrica.
const D = require('../montagem/dados.js'), assert = require('assert'), fs = require('fs'), ino = fs.readFileSync(__dirname + '/../firmware/sapi_firmware/sapi_firmware.ino', 'utf8');
const [qd, qe, td, te] = /PINO_SERVO\[4\] = \{(.*?)\}/.exec(ino)[1].split(',').map(Number), S = Object.fromEntries(D.SERVOS.map((s) => [s.id, s.pino])); assert.deepEqual([S.QD, S.QE, S.TD, S.TE], [qd, qe, td, te]);
const pino = (n) => +new RegExp(n + ' = (\\d+)').exec(ino)[1], tem = (a, b) => D.F.some((f) => f.a === a && f.b === b);
assert(tem('UTrig', 'D' + pino('PINO_TRIG')) && tem('UEcho', 'D' + pino('PINO_ECHO')) && tem('D' + pino('PINO_LUZ'), 'R1a') && tem('E' + pino('PINO_SOM'), 'R2a'));
for (const f of D.F) assert.equal(D.T[f.a].r, D.T[f.b].r, f.a + ' ' + f.b);
const usados = D.F.flatMap((f) => [f.a, f.b]); assert.equal(new Set(usados).size, usados.length, 'ponto usado duas vezes');
console.log('montagem: ' + D.F.length + ' fios certos');

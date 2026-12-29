// Gera firmware/sapi_firmware/movimentos.h a partir de js/motor.js, para o robô e o simulador usarem os mesmos ângulos.
const M = require('../js/motor.js'), fs = require('fs'), path = require('path');
const nomes = Object.keys(M.MOV), f = (v) => Number(v).toFixed(2) + 'f';
let h = '// Arquivo gerado por tools/gerar-movimentos.js. Não edite aqui: mude js/motor.js.\n#pragma once\n';
h += `const float LIM_QUADRIL = ${f(M.LIMITE.quadril)}, LIM_TORNOZELO = ${f(M.LIMITE.tornozelo)};\nconst float SUAVE_MS = ${f(M.SUAVE)};\n`;
h += 'struct Onda { float centro, mais, menos, fase, harm; };\nstruct Mov { const char* nome; float t; int partes; Onda o[2][4]; };\nconst Mov MOVS[] = {\n';
for (const n of nomes) { const m = M.MOV[n]; h += `  {"${n}", ${f(m.t)}, ${m.partes.length}, {${m.partes.map((p) => `{${p.map((j) => `{${j.map(f).join(', ')}}`).join(', ')}}`).join(',\n    ')}}},\n`; }
h += `};\nconst int N_MOVS = ${nomes.length};\n`;
fs.writeFileSync(path.join(__dirname, '../firmware/sapi_firmware/movimentos.h'), h);
console.log(nomes.length + ' movimentos gravados.');

// Gera montagem/esquema.svg: esquema elétrico do Sapi com símbolos padrão.
const D = require('../montagem/dados.js'), fs = require('fs'), path = require('path');
let s = ''; const L = (d, w = 2) => { s += `<path d="${d}" fill="none" stroke="#13233f" stroke-width="${w}"/>`; };
const t = (x, y, v, o = '') => { s += `<text x="${x}" y="${y}" ${o}>${v}</text>`; }, M = 'text-anchor="middle"', E = 'text-anchor="end"', P = 'class="p"';
const no = (x, y) => { s += `<circle cx="${x}" cy="${y}" r="4" fill="#13233f"/>`; };
const gnd = (x, y) => L(`M${x} ${y}v10M${x - 12} ${y + 10}h24M${x - 8} ${y + 15}h16M${x - 4} ${y + 20}h8`);
const cx = (x, y, w, h, n) => { s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#fff" stroke="#13233f" stroke-width="2"/>`; if (n) t(x + w / 2, y + 20, n, M + ' font-weight="700"'); };
const rede = (x, y, n, lado = 'e') => { const w = n.length * 9 + 14; s += `<path d="${lado === 'e' ? `M${x} ${y}l-7 -10h-${w}v20h${w}z` : `M${x} ${y}l7 -10h${w}v20h-${w}z`}" fill="#e9eef8" stroke="#1f4fa3" stroke-width="1.500"/>`; t(lado === 'e' ? x - 9 - w / 2 : x + 9 + w / 2, y + 5, n, M + ' fill="#1f4fa3" font-weight="700" font-size="14"'); };
const res = (x, y, n) => { L(`M${x} ${y}h8`); s += `<rect x="${x + 8}" y="${y - 8}" width="44" height="16" fill="#fff" stroke="#13233f" stroke-width="2"/>`; L(`M${x + 52} ${y}h8`); t(x + 30, y - 14, n, M); };
// energia
const Y = 110;
L(`M60 ${Y + 26}V${Y}H120`); for (let i = 0; i < 4; i++) { const y = Y + 26 + i * 18; L(`M42 ${y}h36`); L(`M51 ${y + 9}h18`, 5); if (i < 3) L(`M60 ${y + 9}v9`); } L(`M60 ${Y + 89}v12`); gnd(60, Y + 101);
t(88, Y + 58, 'BT1'); t(88, Y + 76, '4 pilhas AA', P); t(36, Y + 24, '+', E);
const fus = (x, y, v, n, val) => { if (v) { L(`M${x} ${y}v10M${x} ${y + 50}v10`); s += `<rect x="${x - 8}" y="${y + 10}" width="16" height="40" fill="#fff" stroke="#13233f" stroke-width="2"/>`; L(`M${x - 16} ${y + 46}h6L${x + 14} ${y + 14}`); t(x + 18, y + 30, n); t(x + 18, y + 46, val, P); } else { L(`M${x} ${y}h10M${x + 50} ${y}h10`); s += `<rect x="${x + 10}" y="${y - 8}" width="40" height="16" fill="#fff" stroke="#13233f" stroke-width="2"/>`; L(`M${x + 8} ${y + 16}v-6L${x + 48} ${y - 14}`); t(x + 30, y - 38, n, M); t(x + 30, y - 22, val, M + ' ' + P); } };
fus(120, Y, false, 'F0', '2,5 A'); L(`M180 ${Y}h26`); s += `<circle cx="211" cy="${Y}" r="5" fill="#fff" stroke="#13233f" stroke-width="2"/>`; L(`M216 ${Y}h44`); t(211, Y - 38, 'J1', M); t(211, Y - 22, 'plugue', M + ' ' + P);
s += `<circle cx="264" cy="${Y}" r="4" fill="#fff" stroke="#13233f" stroke-width="2"/><circle cx="306" cy="${Y}" r="4" fill="#fff" stroke="#13233f" stroke-width="2"/>`; L(`M267 ${Y - 3}L302 ${Y - 20}M310 ${Y}h30`); t(285, Y - 38, 'S1', M); t(285, Y + 22, 'chave', M + ' ' + P);
s += `<path d="M340 ${Y - 13}v26l24 -13z" fill="#13233f"/>`; L(`M371 ${Y - 8}h-7v-5M364 ${Y - 13}v26M364 ${Y + 13}h-7v-5M364 ${Y}H1080`); t(353, Y - 38, 'D1', M); t(353, Y - 22, 'SB560', M + ' ' + P);
no(420, Y); t(440, Y - 12, 'linha V: 5 a 6,2 V', 'font-weight="700" fill="#b3261e"');
L(`M420 ${Y}v44M404 ${Y + 44}h32M404 ${Y + 60}q16 -10 32 0M420 ${Y + 55}v26`); gnd(420, Y + 81); t(398, Y + 38, '+', E); t(446, Y + 50, 'C1'); t(446, Y + 68, '1000 µF 10 V', P);
D.SERVOS.forEach((v, i) => { const x = 620 + 145 * i; no(x, Y); fus(x, Y, true, 'F' + (i + 1), '0,4 A'); L(`M${x} ${Y + 60}v30`); cx(x - 45, Y + 90, 110, 74); t(x + 10, Y + 118, 'Servo M' + (i + 1), M + ' font-weight="700"'); t(x + 10, Y + 138, v.nome.split(' ')[0], M + ' ' + P); t(x + 10, Y + 154, v.nome.split(' ')[1], M + ' ' + P); L(`M${x - 25} ${Y + 164}v26`); rede(x - 25 + 7, Y + 200, 'IO' + v.pino, 'e'); L(`M${x + 40} ${Y + 164}v16`); gnd(x + 40, Y + 180); t(x - 20, Y + 180, 'S', P); t(x + 46, Y + 178, 'G', P); t(x + 6, Y + 86, '+', P); });
// ESP32
const X = 330, Z = 420; cx(X, Z, 240, 250, 'ESP32 DevKit (30 pinos)'); t(X + 120, Z + 232, 'encaixado na base de expansão', M + ' ' + P);
const pe = (i, n, r) => { const y = Z + 55 + i * 28; L(`M${X} ${y}h-30`); t(X + 10, y + 5, n); if (r === 'G') { L(`M${X - 30} ${y}h-100`); gnd(X - 130, y); } else rede(X - 30, y, r, 'e'); return y; };
pe(0, 'VIN', 'linha V'); pe(1, 'GND', 'G'); D.SERVOS.forEach((v, i) => pe(i + 2 + (i ? 0 : 0), String(v.pino), 'IO' + v.pino));
const pd = (i, n) => { const y = Z + 55 + i * 34; t(X + 230, y + 5, n, E); return y; };
cx(840, Z + 5, 200, 130, 'Sensor HC-SR04P');
[['3V3', 'VCC'], ['18', 'Trig'], ['19', 'Echo']].forEach(([a, b], i) => { const y = pd(i, a), yy = Z + 45 + i * 24; L(`M${X + 240} ${y}H${720 + i * 20}V${yy}H840`); t(850, yy + 5, b); });
t(850, Z + 122, 'GND'); L(`M840 ${Z + 117}h-22`); gnd(818, Z + 117);
let y = pd(3, '4'); L(`M${X + 240} ${y}H690V${Z + 178}H720`); res(720, Z + 178, 'R1 220 Ω'); L(`M780 ${Z + 178}h40`); s += `<path d="M820 ${Z + 165}v26l22 -13z" fill="#f5b81f" stroke="#13233f" stroke-width="2"/>`; L(`M842 ${Z + 165}v26M842 ${Z + 178}h50M838 ${Z + 160}l9 -10M847 ${Z + 164}l9 -10`); gnd(892, Z + 178); t(830, Z + 212, 'LED1 amarelo', M);
y = pd(4, '25'); L(`M${X + 240} ${y}H670V${Z + 252}H720`); res(720, Z + 252, 'R2 220 Ω'); L(`M780 ${Z + 252}h44`); s += `<path d="M824 ${Z + 236}h14a22 22 0 0 1 0 44h-14z" fill="#fff" stroke="#13233f" stroke-width="2"/>`; L(`M824 ${Z + 266}h-14v6`); gnd(810, Z + 270); t(872, Z + 263, 'BZ1 buzzer passivo');
t(40, 40, 'Sapi: esquema elétrico', 'font-size="24" font-weight="700"'); t(40, 740, 'Etiquetas iguais estão ligadas entre si. Todos os símbolos de terra são o mesmo ponto: a linha G.', P);
const logo = fs.readFileSync(path.join(__dirname, '../img/sapienza-claro.svg'), 'utf8').replace(/<svg[^>]*>/, '<svg x="960" y="705" width="190" height="46" viewBox="0 0 2434 594">');
fs.writeFileSync(path.join(__dirname, '../montagem/esquema.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1180 770" font-family="Arial, sans-serif" font-size="15" fill="#13233f" role="img" aria-label="Esquema elétrico do Sapi"><style>.p{font-size:13px;fill:#47556f}</style><rect width="1180" height="770" fill="#fff"/>${s}${logo}</svg>`);

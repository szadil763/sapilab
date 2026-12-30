// Gera firmware/sapi_firmware/pagina.h: o SapiLab compactado, para o robô entregar pelo Wi-Fi dele, sem internet.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), raiz = path.join(__dirname, '..');
const TIPO = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', woff2: 'font/woff2' };
// A lista é a mesma que o app guarda para funcionar sem internet (sw.js).
const lista = eval(fs.readFileSync(path.join(raiz, 'sw.js'), 'utf8').match(/ARQ = (\[[^\]]*\])/)[1]).filter((a) => /\.(html|css|js|svg|woff2)$/.test(a));
const paginas = lista.map((a) => {
  let d = fs.readFileSync(path.join(raiz, a));
  if (a === 'index.html') d = Buffer.from(String(d).replace(/<link rel="manifest"[^>]*>\n/, '').replace(/<meta name="claude:[^>]*>\n/, '').replace('<script src=', '<script>window.SAPI_NO_ROBO = true;</script>\n<script src='));
  const ext = a.split('.').pop(), gzip = ext !== 'woff2';
  return { uri: '/' + a.replace(/index\.html$/, ''), tipo: TIPO[ext], gzip, original: d, dados: gzip ? zlib.gzipSync(d, { level: 9 }) : d };
});
module.exports = paginas;
if (require.main === module) {
  let h = '// Arquivo gerado por tools/gerar-pagina.js. Não edite aqui: mude o app e gere de novo.\n#pragma once\n#include <stdint.h>\n#include <stddef.h>\n';
  paginas.forEach((p, i) => { h += `const uint8_t P${i}[] = {${[...p.dados].join(',').replace(/(.{200}\d*,)/g, '$1\n')}};\n`; });
  h += 'struct Pagina { const char* uri; const char* tipo; bool gzip; const uint8_t* dados; size_t n; };\nconst Pagina PAGINAS[] = {\n';
  h += paginas.map((p, i) => `  {"${p.uri}", "${p.tipo}", ${p.gzip}, P${i}, sizeof P${i}},\n`).join('') + `};\nconst int N_PAGINAS = ${paginas.length};\n`;
  fs.writeFileSync(path.join(raiz, 'firmware/sapi_firmware/pagina.h'), h);
  console.log(paginas.length + ' arquivos, ' + Math.round(paginas.reduce((s, p) => s + p.dados.length, 0) / 1024) + ' KB dentro do robô.');
}

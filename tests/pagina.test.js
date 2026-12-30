// Confere se o app gravado dentro do robô (pagina.h) é igual ao app deste repositório e se não depende da internet.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), assert = require('assert'), paginas = require('../tools/gerar-pagina.js');
const h = fs.readFileSync(path.join(__dirname, '../firmware/sapi_firmware/pagina.h'), 'utf8');
paginas.forEach((p, i) => {
  const m = h.match(new RegExp(`P${i}\\[\\] = \\{([^}]*)\\}`)); assert(m, 'rode: node tools/gerar-pagina.js');
  const d = Buffer.from(m[1].split(',').map(Number)); assert((p.gzip ? zlib.gunzipSync(d) : d).equals(p.original), p.uri + ' está velho. Rode: node tools/gerar-pagina.js');
  if (/html|css/.test(p.tipo)) assert(!/(src|href)="https?:|url\(["']?https?:/.test(p.original), p.uri + ' busca algo na internet');
});
assert(/SAPI_NO_ROBO = true/.test(paginas.find((p) => p.uri === '/').original));
console.log('página do robô: ' + paginas.length + ' arquivos iguais ao app');

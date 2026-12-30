// Com internet, busca sempre a versão mais nova. Sem internet, abre a cópia guardada. Mude o número ao publicar uma versão nova.
const V = 'sapilab-7', ARQ = ['./', 'index.html', 'app.css', 'fontes/fredoka.woff2', 'js/motor.js', 'js/blocos.js', 'js/tempo.js', 'js/robo.js', 'js/app.js', 'img/sapienza-simbolo.svg', 'img/sapienza-escuro.svg', 'montagem/', 'montagem/index.html', 'montagem/montagem.css', 'montagem/dados.js', 'montagem/montagem.js', 'montagem/esquema.svg', 'icone.svg', 'manifest.webmanifest'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(ARQ.map((a) => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('sapilab-') && n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
const guardado = (r) => caches.match(r, { ignoreSearch: true });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const corta = new AbortController(), t = setTimeout(() => corta.abort(), 4000); // rede lenta: usa a cópia
    try {
      const r = await fetch(e.request.url, { cache: 'no-cache', signal: corta.signal });
      if (!r.ok) return (await guardado(e.request)) || r;
      const copia = r.clone(); e.waitUntil(caches.open(V).then((c) => c.put(e.request.url, copia)).catch(() => {}));
      return r;
    } catch { return (await guardado(e.request)) || Response.error(); } finally { clearTimeout(t); }
  })());
});

// Guarda o app para abrir sem internet. Mude o número ao publicar uma versão nova.
const V = 'sapilab-4', ARQ = ['./', 'index.html', 'app.css', 'js/motor.js', 'js/blocos.js', 'js/tempo.js', 'js/robo.js', 'js/app.js', 'img/sapienza-simbolo.svg', 'img/sapienza-escuro.svg', 'montagem/', 'montagem/index.html', 'montagem/montagem.css', 'montagem/dados.js', 'montagem/montagem.js', 'montagem/esquema.svg', 'icone.svg', 'manifest.webmanifest'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(ARQ)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('sapilab-') && n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request))); });

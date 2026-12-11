// Service worker: permite abrir o app sem internet depois da primeira visita.
// Estratégia: tenta a rede primeiro (para sempre pegar a versão mais nova)
// e, se não houver internet, usa a cópia guardada.
// Arquivos de áudio usam a cópia guardada primeiro (não mudam).

const CACHE = 'mandarim-v4';

const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/app.js',
  './js/storage.js',
  './js/audio.js',
  './js/ui.js',
  './js/pandi.js',
  './js/content.js',
  './js/screens/profiles.js',
  './js/screens/map.js',
  './js/screens/adult.js',
  './js/screens/island.js',
  './js/screens/missions.js',
  './js/lesson.js',
  './js/voice.js',
  './content/ciclo0-tons.json',
  './content/ciclo1-cumprimentos.json',
  './content/ciclo2-numeros.json',
  './content/ciclos.json',
  './content/instrucoes-pt.json',
  './img/icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.allSettled(SHELL.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.includes('/audio/')) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }))
    );
    return;
  }

  // cache: 'no-cache' faz o navegador sempre conferir com o servidor se há versão nova
  // (o GitHub Pages manda guardar os arquivos por 10 minutos, o que atrasava as atualizações).
  event.respondWith(
    fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true })
        .then((hit) => hit || caches.match('./index.html')))
  );
});

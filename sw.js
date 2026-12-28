/* MC103 · Service Worker offline-first.
   IMPORTANTE: subir VERSION en cada publicación; así el teléfono descarga
   el conjunto completo de archivos nuevos y nunca mezcla versiones. */
const VERSION = '1.0.0';
const PREFIJO = 'mc103-';
const CACHE = PREFIJO + VERSION;
const ARCHIVOS = [
  './', 'index.html', 'styles.css', 'app.js', 'data-workouts.js', 'data-foods.js',
  'manifest.json', 'icon-192.svg', 'icon-512.svg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) =>
    c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'reload' })))));
});

// Solo borra cachés propias: en github.io el origen se comparte con otros repos.
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIJO) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => {
  if (e.data === 'ACTIVAR') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const guardado = await cache.match(request, { ignoreSearch: true });
    if (guardado) return guardado;
    try {
      return await fetch(request);
    } catch (err) {
      if (request.mode === 'navigate') return cache.match('index.html');
      throw err;
    }
  })());
});

/* MC103 · Service Worker offline-first.
   IMPORTANTE: subir el número de CACHE en cada publicación; así el teléfono
   descarga el conjunto completo de archivos nuevos y nunca mezcla versiones. */
const PREFIJO = 'mc103-';
const CACHE = 'mc103-v13';
const IMAGENES = 'mc103-img-1';                        // ilustraciones: no cambian en cada versión
const ARCHIVOS = [
  './', 'index.html', 'styles.css', 'app.js', 'motor.js', 'esquemas.js', 'extras.js', 'asistente.js', 'recordatorios.js', 'data-workouts.js', 'data-foods.js',
  'manifest.json', 'icon-192.svg', 'icon-512.svg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) =>
    c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

// Solo borra cachés propias: en github.io el origen se comparte con otros repos.
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIJO) && k !== CACHE && k !== IMAGENES).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function imagen(request) {
  const c = await caches.open(IMAGENES), g = await c.match(request);
  if (g) return g;
  const r = await fetch(request);
  if (r.ok) await c.put(request, r.clone());
  return r;
}
// La página avisa qué ilustraciones existen y se bajan de a poco, sin frenar la instalación.
self.addEventListener('message', (e) => {
  if (e.data?.activar) { e.waitUntil(self.skipWaiting()); return; }
  if (e.data?.version) { e.source.postMessage({ version: CACHE }); return; }
  const l = e.data?.imagenes;
  if (!Array.isArray(l)) return;
  e.waitUntil((async () => {
    for (let i = 0; i < l.length; i += 6) await Promise.all(l.slice(i, i + 6).map((a) => imagen(new Request(a)).catch(() => {})));
  })());
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    if (new URL(request.url).pathname.includes('/ejercicios/')) return imagen(request);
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

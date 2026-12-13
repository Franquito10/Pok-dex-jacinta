// Solo las rutas públicas de esta Pokédex. Las fotos siguen en IndexedDB.
const root = self.registration.scope;
const prefix = 'jacinta:' + root + '|';
const shellCache = prefix + 'app-__SHELL_REV__';
const mediaCache = prefix + 'media-__MEDIA_REV__';
const url = (path) => new URL(path, root).href;
const shell = new Set(
  [
    '',
    'manifest.webmanifest',
    'data.json',
    'src/app.js',
    'src/install.js',
    'src/games.js',
    'src/figures.js',
    'src/viewer.js',
    'src/base.css',
    'src/adventure.css',
    'src/games.css',
    'vendor/three.core.min.js',
    'vendor/three.module.min.js',
    'assets/bola.svg',
    'assets/valle.webp',
    'assets/fredoka.woff2',
    'assets/nunito.woff2',
    ...[152, 167, 180, 192, 512].map((size) => 'assets/app-' + size + '.png'),
  ].map(url),
);
const media = new Set(
  [
    ...Array.from({ length: 17 }, (_, i) => 'sp/s' + i + '.webp'),
    ...Array.from({ length: 33 }, (_, i) => 'hd/n' + i + '.webp'),
    ...Array.from({ length: 9 }, (_, i) => 'cry/g' + (i + 1) + '.json'),
    ...Array.from({ length: 33 }, (_, i) => 'hd/s' + i + '.webp'),
  ].map(url),
);

// Dejar que la partida actual termine antes de activar una versión nueva.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(shellCache)
      .then((cache) => cache.addAll([...shell].map((href) => new Request(href, { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const old = (await caches.keys()).filter(
        (key) => key.startsWith(prefix) && key !== shellCache && key !== mediaCache,
      );
      await Promise.all(old.map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

async function serve(key, request) {
  const cache = await caches.open(shell.has(key) ? shellCache : mediaCache);
  const hit = await cache.match(key, { ignoreVary: true });
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok && response.status === 200 && !response.redirected) {
    // Si se agota el espacio aún podemos mostrar la respuesta de la red.
    await cache.put(key, response.clone()).catch(() => {});
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(root) || request.headers.has('range')) return;
  const target = new URL(request.url);
  target.search = target.hash = '';
  const key = target.href === url('index.html') ? root : target.href;
  if (shell.has(key) || media.has(key)) event.respondWith(serve(key, request));
});

// En el navegador se guardan solo los recursos consultados. Al abrir la app
// instalada se completa el catálogo, con cuatro descargas como máximo.
const clientsWaiting = new Map();
let job;
function report(state, count) {
  for (const client of clientsWaiting.values()) {
    client.postMessage({ type: 'catalog', state, count, total: media.size });
  }
}
async function prepare() {
  const cache = await caches.open(mediaCache);
  const saved = new Set((await cache.keys()).map((req) => req.url));
  const queue = [...media].filter((path) => !saved.has(path));
  let count = media.size - queue.length;
  if (!queue.length) return report('ready', count);
  report('saving', count);
  let failed = false;
  async function download() {
    while (!failed && queue.length) {
      const path = queue.shift();
      try {
        const response = await fetch(path);
        if (response.status !== 200 || response.redirected) throw Error('Recurso no disponible');
        await cache.put(path, response);
        report('saving', ++count);
      } catch {
        failed = true;
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, download));
  report(failed ? 'partial' : 'ready', count);
}
self.addEventListener('message', (event) => {
  if (event.data !== 'prepare-catalog' || !event.source) return;
  clientsWaiting.set(event.source.id, event.source);
  if (!job) {
    job = prepare()
      .catch(() => report('partial', 0))
      .finally(() => {
        clientsWaiting.clear();
        job = null;
      });
  }
  event.waitUntil(job);
});

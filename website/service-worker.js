// Muscle OS Website — Service Worker (v7)
const CACHE_NAME = 'mos-site-v8.0.0';
const CORE_ASSETS = [
  './index.html',
  './app.html',
  './order.html',
  './manifest.json',
  './assets/css/fonts.css',
  './assets/css/site.css',
  './assets/css/tokens.css',
  './assets/css/mos-consent.css',
  './assets/fonts/archivo.woff2',
  './assets/js/shell.js',
  './assets/js/mos-consent.js',
  './tools/index.html',
  './tools/manifest.json',
  './tools/icons/icon-192.png',
  './tools/icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Ask the network first, so a swapped photo or edited page shows at once. The saved copy is for offline.
  const isPage = req.mode === 'navigate';
  event.respondWith(
    fetch(req).then((res) => {
      if (res.ok && res.status === 200) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
      }
      return res;
    }).catch(() => caches.match(req).then((cached) => cached || (isPage ? caches.match('./index.html') : Response.error())))
  );
});

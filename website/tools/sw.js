// Muscle OS free tools: service worker (v8.0.0)
const CACHE_NAME = 'mos-science-lab-v8.2.0';
const ASSETS = [
  './index.html',
  './tdee_macro_calculator.html',
  './volume_set_calculator.html',
  './rpe_load_calculator.html',
  './split_selector_quiz.html',
  './training_tool.html',
  './tdee_adaptive_engine.html',
  './muscle_os_app.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  '../assets/fonts/archivo.woff2',
  '../assets/css/fonts.css',
  '../assets/css/site.css',
  '../assets/css/mos-consent.css',
  '../assets/js/shell.js',
  '../assets/js/mos-consent.js',
  './css/app-screen.css',
  './js/app-screen.js',
  '../assets/app/icons.svg',
  './css/rpe-calc.css',
  '../assets/js/mos_charts.js',
  './js/controllers/rpe-calc-ui.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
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

  if (req.headers.get('accept')?.includes('text/html') || url.pathname.endsWith('.json')) {
    event.respondWith(
      fetch(req).then((res) => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      }).catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      });
    })
  );
});

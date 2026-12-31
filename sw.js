/* Lightweight cache-first Service Worker for offline Optina Rule reading. */
const CACHE_NAME = 'optina-reader-v5';
const CORE_ASSETS = [
  './',
  './index.html',
  './notes.html',
  './styles.css?v=5',
  './theme.js?v=5',
  './reader.js?v=5',
  './share.js?v=5',
  './data/plan-meta.js?v=5',
  './favicon.svg',
  './manifest.webmanifest',
  './days/index.html',
  './kathismata/index.html',
  './fonts/cormorant-garamond-normal-600.woff2',
  './fonts/newsreader-normal-400-600.woff2',
  './fonts/newsreader-italic-400-600.woff2',
  './fonts/inter-normal-400-600.woff2'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const cacheReq = url.pathname.endsWith('.html') ? new Request(url.origin + url.pathname) : req;

  event.respondWith(
    caches.match(cacheReq).then((cached) => {
      const networkFetch = fetch(req).then((resp) => {
        if (resp && resp.ok) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(cacheReq, clone));
        }
        return resp;
      }).catch(() => cached);
      return cached || networkFetch;
    })
  );
});

/* ============================================================================
   Daily_Websites — Frontend Art Museum Static Service Worker (sw.js)
   Pure static offline-first Stale-While-Revalidate cache (Netlify compatible)
   ============================================================================ */

const CACHE_NAME = 'daily-websites-museum-v5.2';
const STATIC_ASSETS = [
  './',
  './index.html',
  './game-2048.html',
  './credits.html',
  './exhibition.css',
  './exhibition.js',
  './game-2048.js',
  './security-guard.js',
  './manifest.json',
  './assets/aug-logo.jpg',
  './Day%20Night%20Website/index.html',
  './Happy%20Birthday%20Website/index.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/.netlify/') ||
    url.pathname.includes('/api/') ||
    url.pathname.startsWith('/tests/')
  ) {
    return;
  }

  // Network-First for HTML documents so updates deploy immediately
  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname === '/') {
    event.respondWith(
      fetch(req)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return networkResponse;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cachedResponse) => {
      const fetchPromise = fetch(req)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});

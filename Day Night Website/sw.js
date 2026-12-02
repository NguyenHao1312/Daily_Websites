/* ============================================================================
   ClockTime33 (Day Night Website) — Offline-First Service Worker (sw.js)
   Pure static Netlify caching + Open-Meteo weather fallback
   ============================================================================ */

const CACHE_NAME = 'clocktime33-offline-v4.4';
const STATIC_ASSETS = [
    './',
    './index.html',
    './style.css',
    './css/widgets.css',
    './script.js',
    './js/holidays.js',
    './js/landscape.js',
    './js/focus.js',
    './js/draggable.js',
    './js/pomodoro.js',
    './js/todo.js',
    './js/lofi.js',
    './manifest.json'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(STATIC_ASSETS).catch(() => {});
        })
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

    // Handle Open-Meteo weather requests with Network-First + Offline Fallback
    if (url.hostname === 'api.open-meteo.com' || url.hostname === 'geocoding-api.open-meteo.com') {
        event.respondWith(
            fetch(req)
                .then(async (res) => {
                    if (res && res.status === 200) {
                        const clone = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
                        return res;
                    }
                    const cached = await caches.match(req);
                    return cached || res;
                })
                .catch(async () => {
                    const cached = await caches.match(req);
                    if (cached) return cached;
                    return new Response(
                        JSON.stringify({
                            current: { temperature_2m: 26, weather_code: 0, is_day: 0 },
                            offline_fallback: true
                        }),
                        { headers: { 'Content-Type': 'application/json' } }
                    );
                })
        );
        return;
    }

    if (url.origin !== self.location.origin) return;
    if (
        url.pathname.startsWith('/api/') ||
        url.pathname.startsWith('/.netlify/') ||
        url.pathname.includes('/api/') ||
        url.pathname.startsWith('/tests/')
    ) {
        return;
    }

    // HTML, CSS, and JS: Network-First with cache fallback (prevents HTML-vs-CSS/JS version skew)
    const isDocOrCode =
        req.mode === 'navigate' ||
        url.pathname === '/' ||
        url.pathname.endsWith('/') ||
        url.pathname.endsWith('.html') ||
        url.pathname.endsWith('.css') ||
        url.pathname.endsWith('.js');

    if (isDocOrCode) {
        event.respondWith(
            fetch(req)
                .then((networkResponse) => {
                    if (networkResponse && networkResponse.status === 200) {
                        const clone = networkResponse.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
                    }
                    return networkResponse;
                })
                .catch(async () => {
                    const cached = await caches.match(req);
                    if (cached) return cached;
                    if (req.mode === 'navigate') {
                        return caches.match('./index.html');
                    }
                    return undefined;
                })
        );
        return;
    }

    // Remaining static assets (manifest, audio, icons): Cache-First with background update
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

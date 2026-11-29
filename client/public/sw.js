const CACHE_NAME = 'bunker-uz-v11';
const SHELL_ASSETS = [
  '/',
  '/manifest.json',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/images/bunker-vault.jpg',
  '/images/bunker-corridor-bg.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {})),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
    ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== 'GET' ||
    event.request.headers.has('range') ||
    url.pathname.startsWith('/api') ||
    url.pathname.startsWith('/socket.io') ||
    url.pathname.startsWith('/videos') ||
    url.pathname.startsWith('/audio')
  ) {
    return;
  }

  // Always network-first so new JS/TTS updates apply immediately on desktop & mobile
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res.status === 200 && url.origin === self.location.origin) {
          const clone = res.clone();
          const cacheKey = event.request.mode === 'navigate' ? '/' : event.request;
          caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, clone));
        }
        return res;
      })
      .catch(() =>
        caches.match(event.request.mode === 'navigate' ? '/' : event.request),
      ),
  );
});

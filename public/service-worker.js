// public/service-worker.js
// Caches the static app shell (HTML/CSS/JS) so pages load instantly.
// Deliberately does NOT cache anything under /api/ — inventory and
// utang data must always come from the network, never a stale cache.

const CACHE_NAME = 'fbh-shell-v1';
const SHELL_ASSETS = [
  '/login/',
  '/login/login.css',
  '/login/login.js',
  '/shell/',
  '/shell/shell.css',
  '/shell/shell.js',
  '/manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Never intercept API calls — always go to network for real data.
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});

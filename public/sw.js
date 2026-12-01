/* Zanburak Messenger Service Worker — enables native PWA installability without stale API caching */
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Pass-through network handler so Chrome Android recognizes full PWA installability
  // while never serving stale authenticated API or SSR responses.
  if (event.request.method !== 'GET') return;
  event.respondWith(fetch(event.request));
});

/* Zanburak Messenger Service Worker — enables native PWA installability & push notifications */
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

self.addEventListener('push', (event) => {
  if (!event.data) return;
  let payload = {};
  try {
    payload = event.data.json();
  } catch (e) {
    payload = { body: event.data.text() };
  }
  const title = payload.title || 'پیام‌رسان زنبورک';
  const cid = payload.conversation_id ?? payload.conversationId ?? null;
  const targetUrl = payload.url || (cid != null ? `/messenger/${cid}` : '/messenger');
  event.waitUntil(
    self.registration.showNotification(title, {
      body: payload.body || 'پیام جدید',
      icon: payload.icon || '/icons/messenger-192.png',
      badge: '/icons/messenger-badge-96.png',
      tag: cid != null ? `zb-msg-${cid}` : 'zb-msg-general',
      renotify: true,
      data: { url: targetUrl, conversationId: cid },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification?.data || {};
  const targetUrl = data.url || '/messenger';
  event.waitUntil((async () => {
    const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of allClients) {
      try {
        if ('focus' in client) await client.focus();
        if (typeof client.postMessage === 'function') {
          client.postMessage({
            type: 'zb-open-chat',
            conversationId: data.conversationId ?? null,
            url: targetUrl,
          });
        }
        return;
      } catch (e) { /* try next client */ }
    }
    if (self.clients.openWindow) {
      await self.clients.openWindow(targetUrl);
    }
  })());
});

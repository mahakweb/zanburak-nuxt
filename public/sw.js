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

  if (payload.type === 'call.ended' && payload.call_uuid) {
    event.waitUntil((async () => {
      try {
        const list = await self.registration.getNotifications({ tag: `zb-call-${payload.call_uuid}` });
        list.forEach((n) => n.close());
      } catch (e) { /* noop */ }
    })());
    return;
  }

  if (payload.type === 'call.incoming' && payload.call_uuid) {
    const callUuid = payload.call_uuid;
    const targetUrl = payload.url || (cid != null ? `/messenger/${cid}?call_uuid=${callUuid}&call_action=show` : `/messenger?call_uuid=${callUuid}&call_action=show`);
    const answerUrl = payload.answer_url || (cid != null ? `/messenger/${cid}?call_uuid=${callUuid}&call_action=answer` : `/messenger?call_uuid=${callUuid}&call_action=answer`);
    event.waitUntil((async () => {
      try {
        const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        const activeMessengerFocused = windowClients.some(
          (c) => c && c.focused && c.visibilityState === 'visible' && String(c.url || '').includes('/messenger')
        );
        if (activeMessengerFocused) return;
      } catch (e) { /* proceed */ }

      await self.registration.showNotification(title, {
        body: payload.body || '📞 تماس ورودی',
        icon: payload.icon || '/icons/messenger-192.png',
        badge: '/icons/messenger-badge-96.png?v=2',
        tag: `zb-call-${callUuid}`,
        renotify: true,
        requireInteraction: true,
        vibrate: [300, 150, 300, 150, 300],
        actions: [
          { action: 'answer', title: 'پاسخ' },
          { action: 'reject', title: 'رد کردن' },
        ],
        data: {
          type: 'call.incoming',
          callUuid,
          conversationId: cid,
          url: targetUrl,
          answerUrl,
          rejectUrl: payload.reject_url || null,
        },
      });
    })());
    return;
  }

  const targetUrl = payload.url || (cid != null ? `/messenger/${cid}` : '/messenger');
  const tag = cid != null ? `zb-msg-${cid}` : 'zb-msg-general';
  event.waitUntil((async () => {
    try {
      const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const activeMessengerFocused = windowClients.some(
        (c) => c && c.focused && c.visibilityState === 'visible' && String(c.url || '').includes('/messenger')
      );
      if (activeMessengerFocused) return;
    } catch (e) { /* proceed to showNotification */ }

    let nextCount = 1;
    try {
      const existing = await self.registration.getNotifications({ tag });
      if (existing && existing.length > 0) {
        const prevCount = Number(existing[existing.length - 1]?.data?.count) || 1;
        nextCount = prevCount + 1;
      }
    } catch (e) { /* noop */ }

    const bodyText = nextCount > 1
      ? `${nextCount} پیام جدید`
      : (payload.body || 'پیام جدید');

    await self.registration.showNotification(title, {
      body: bodyText,
      icon: payload.icon || '/icons/messenger-192.png',
      badge: '/icons/messenger-badge-96.png?v=2',
      tag,
      renotify: true,
      data: { url: targetUrl, conversationId: cid, count: nextCount },
    });
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification?.data || {};

  if (data.type === 'call.incoming') {
    if (event.action === 'reject') {
      event.waitUntil((async () => {
        if (data.rejectUrl) {
          try { await fetch(data.rejectUrl, { method: 'POST' }); } catch (e) { /* noop */ }
        }
        const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const client of allClients) {
          try {
            client.postMessage({ type: 'zb-call-action', action: 'reject', callUuid: data.callUuid });
          } catch (e) { /* noop */ }
        }
      })());
      return;
    }

    const callAction = event.action === 'answer' ? 'answer' : 'show';
    const openUrl = event.action === 'answer'
      ? (data.answerUrl || data.url || '/messenger')
      : (data.url || '/messenger');

    event.waitUntil((async () => {
      const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of allClients) {
        try {
          if ('focus' in client) await client.focus();
          if (typeof client.postMessage === 'function') {
            client.postMessage({
              type: 'zb-open-call',
              conversationId: data.conversationId ?? null,
              callUuid: data.callUuid,
              action: callAction,
              url: openUrl,
            });
          }
          return;
        } catch (e) { /* try next client */ }
      }
      if (self.clients.openWindow) {
        await self.clients.openWindow(openUrl);
      }
    })());
    return;
  }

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

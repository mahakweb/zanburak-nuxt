/* Zanburak Messenger Service Worker — enables native PWA installability & push notifications */
const ENDED_CALL_UUIDS = new Map();
const ENDED_CALLS_CACHE = 'zb-ended-calls-v1';

function endedCallCacheKey(callUuid) {
  return `https://zb-ended.local/${encodeURIComponent(String(callUuid))}`;
}

async function markCallEnded(callUuid) {
  if (!callUuid) return;
  const key = String(callUuid);
  const now = Date.now();
  ENDED_CALL_UUIDS.set(key, now);
  for (const [k, ts] of ENDED_CALL_UUIDS.entries()) {
    if (now - ts > 15 * 60 * 1000) ENDED_CALL_UUIDS.delete(k);
  }
  try {
    if (typeof caches !== 'undefined') {
      const cache = await caches.open(ENDED_CALLS_CACHE);
      await cache.put(
        endedCallCacheKey(key),
        new Response(String(now), { headers: { 'Content-Type': 'text/plain' } })
      );
    }
  } catch (e) { /* noop */ }
}

async function isCallEnded(callUuid) {
  if (!callUuid) return false;
  const key = String(callUuid);
  const memTs = ENDED_CALL_UUIDS.get(key);
  if (memTs && Date.now() - memTs <= 15 * 60 * 1000) return true;
  try {
    if (typeof caches !== 'undefined') {
      const cache = await caches.open(ENDED_CALLS_CACHE);
      const hit = await cache.match(endedCallCacheKey(key));
      if (hit) {
        const ts = Number(await hit.text()) || 0;
        if (ts > 0 && Date.now() - ts <= 15 * 60 * 1000) {
          ENDED_CALL_UUIDS.set(key, ts);
          return true;
        }
        await cache.delete(endedCallCacheKey(key));
      }
    }
  } catch (e) { /* noop */ }
  return false;
}

async function closeCallNotification(callUuid) {
  if (!callUuid) return;
  try {
    const list = await self.registration.getNotifications({ tag: `zb-call-${callUuid}` });
    list.forEach((n) => n.close());
  } catch (e) { /* noop */ }
}

async function fetchStatusOnce(url) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 3500) : null;
  try {
    const res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined,
    });
    if (res.ok) {
      const json = await res.json().catch(() => null);
      return Boolean(json && json.alive === true);
    }
    if (res.status >= 400 && res.status < 500) {
      return false;
    }
    return null;
  } catch (e) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function verifyIncomingCallAlive(payload) {
  const statusUrl = payload?.status_url;
  if (!statusUrl) return true;
  const first = await fetchStatusOnce(statusUrl);
  if (first !== null) return first;
  await new Promise((r) => setTimeout(r, 250));
  const second = await fetchStatusOnce(statusUrl);
  return second === true;
}

async function verifyMessageStillUnread(payload) {
  const statusUrl = payload?.read_status_url;
  if (!statusUrl) return true;
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 3000) : null;
  try {
    const res = await fetch(statusUrl, {
      method: 'GET',
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined,
    });
    if (res.ok) {
      const json = await res.json().catch(() => null);
      if (json && json.already_read === true) return false;
    }
    // Fail-open on HTTP/network errors so real unread notifications are never
    // replaced by Chrome's "This site has been updated in the background."
    return true;
  } catch (e) {
    return true;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function closeMsgNotifications(cid) {
  if (cid == null) return;
  try {
    const list = await self.registration.getNotifications({ tag: `zb-msg-${cid}` });
    for (const n of list) {
      try { n.close(); } catch (e) { /* noop */ }
    }
  } catch (e) { /* noop */ }
}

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
  try {
    const u = new URL(event.request.url);
    if (u.pathname.startsWith('/_nuxt/') || u.pathname.startsWith('/__')) return;
  } catch (e) { /* noop */ }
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
      await markCallEnded(payload.call_uuid);
      await closeCallNotification(payload.call_uuid);
    })());
    return;
  }

  if (payload.type === 'call.incoming' && payload.call_uuid) {
    const callUuid = payload.call_uuid;
    const expiresAt = Number(payload.expires_at || 0);
    const targetUrl = payload.url || (cid != null ? `/messenger/${cid}?call_uuid=${callUuid}&call_action=show` : `/messenger?call_uuid=${callUuid}&call_action=show`);
    const answerUrl = payload.answer_url || (cid != null ? `/messenger/${cid}?call_uuid=${callUuid}&call_action=answer` : `/messenger?call_uuid=${callUuid}&call_action=answer`);
    event.waitUntil((async () => {
      if ((await isCallEnded(callUuid)) || (expiresAt > 0 && Date.now() > expiresAt)) {
        await markCallEnded(callUuid);
        await closeCallNotification(callUuid);
        return;
      }

      try {
        const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        const activeMessengerFocused = windowClients.some(
          (c) => c && c.focused && c.visibilityState === 'visible' && String(c.url || '').includes('/messenger')
        );
        if (activeMessengerFocused) return;
      } catch (e) { /* proceed */ }

      // Authoritative check against backend before ringing: prevents showing
      // Answer/Decline for calls that ended while the callee was offline.
      const alive = await verifyIncomingCallAlive(payload);
      if (!alive || (await isCallEnded(callUuid))) {
        await markCallEnded(callUuid);
        await closeCallNotification(callUuid);
        return;
      }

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

    // Verify with backend before displaying: suppresses pushes already read on
    // another device (both live multi-device and offline-queued catch-up bursts).
    const stillUnread = await verifyMessageStillUnread(payload);
    if (!stillUnread) {
      // Satisfy Chrome's userVisibleOnly requirement silently then immediately close
      // so "This site has been updated in the background." never appears.
      try {
        await self.registration.showNotification(title, {
          body: '',
          tag,
          silent: true,
          renotify: false,
          data: { url: targetUrl, conversationId: cid, silentDismiss: true },
        });
      } catch (e) { /* noop */ }
      await closeMsgNotifications(cid);
      return;
    }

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

    let singleBody = String(payload.body || 'پیام جدید');
    if (title && singleBody.endsWith(` از ${title}`)) {
      singleBody = singleBody.slice(0, singleBody.length - (` از ${title}`).length).trim() || 'پیام جدید';
    }
    const bodyText = nextCount > 1
      ? `${nextCount} پیام نخوانده`
      : singleBody;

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
        await markCallEnded(data.callUuid);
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

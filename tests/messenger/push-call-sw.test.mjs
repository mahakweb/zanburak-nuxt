/**
 * Service Worker incoming-call vs missed-call push deduplication verification:
 * - Offline callee reconnects after call already ended -> stale `call.incoming`
 *   (with Answer/Reject actions) must NEVER be shown; only missed call message shows.
 * - Live active ringing call -> `call.incoming` WITH Answer/Reject actions IS shown.
 * - `call.ended` persists across SW restarts via Cache API and cancels concurrent
 *   in-flight `call.incoming` pushes.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const swPath = path.resolve(__dirname, '../../public/sw.js');
const swSource = fs.readFileSync(swPath, 'utf8');

function createSwHarness({ sharedCacheStore = new Map(), fetchImpl = null, windowClients = [] } = {}) {
  const listeners = new Map();
  const activeNotifications = [];

  const mockCaches = {
    async open(name) {
      if (!sharedCacheStore.has(name)) sharedCacheStore.set(name, new Map());
      const bucket = sharedCacheStore.get(name);
      return {
        async put(key, res) {
          const text = await res.text();
          bucket.set(String(key), text);
        },
        async match(key) {
          const hit = bucket.get(String(key));
          if (hit === undefined) return undefined;
          return { async text() { return hit; } };
        },
        async delete(key) {
          return bucket.delete(String(key));
        },
      };
    },
  };

  const selfObj = {
    location: { origin: 'https://zanburak.test' },
    skipWaiting() {},
    clients: {
      claim() { return Promise.resolve(); },
      async matchAll() { return windowClients; },
      async openWindow() { return null; },
    },
    registration: {
      async showNotification(title, options) {
        if (options?.tag) {
          const existingIdx = activeNotifications.findIndex((n) => n.tag === options.tag);
          if (existingIdx >= 0) activeNotifications.splice(existingIdx, 1);
        }
        activeNotifications.push({ title, ...options, close() {
          const idx = activeNotifications.findIndex((n) => n.tag === options.tag);
          if (idx >= 0) activeNotifications.splice(idx, 1);
        } });
      },
      async getNotifications({ tag } = {}) {
        return tag
          ? activeNotifications.filter((n) => n.tag === tag)
          : [...activeNotifications];
      },
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
  };

  const context = {
    self: selfObj,
    caches: mockCaches,
    Response: class MockResponse {
      constructor(body) { this._body = String(body ?? ''); }
      async text() { return this._body; }
    },
    AbortController,
    URL,
    Promise,
    Map,
    Set,
    Date,
    Number,
    String,
    Boolean,
    setTimeout,
    clearTimeout,
    encodeURIComponent,
    fetch: fetchImpl || (async () => ({ ok: true, status: 200, async json() { return { alive: true }; } })),
  };

  vm.createContext(context);
  vm.runInContext(swSource, context, { filename: 'sw.js' });

  async function dispatchPush(payload) {
    const fns = listeners.get('push') || [];
    const waits = [];
    for (const fn of fns) {
      fn({
        data: {
          json() { return payload; },
          text() { return JSON.stringify(payload); },
        },
        waitUntil(p) { waits.push(Promise.resolve(p)); },
      });
    }
    await Promise.all(waits);
  }

  return { dispatchPush, activeNotifications, listeners, sharedCacheStore };
}

test('Offline user coming online after call ended only sees missed call, never Answer/Reject ringing push', async () => {
  const sw = createSwHarness({
    fetchImpl: async (url) => {
      assert.match(String(url), /\/api\/messenger\/calls\/uuid-ended-1\/push-status/);
      return {
        ok: true,
        status: 200,
        async json() { return { alive: false, status: 'missed' }; },
      };
    },
  });

  // Push #1: Stale call.incoming arrives first (within 45s TTL)
  await sw.dispatchPush({
    type: 'call.incoming',
    title: 'علی رضایی',
    body: '📞 تماس صوتی ورودی',
    conversation_id: 42,
    call_uuid: 'uuid-ended-1',
    status_url: '/api/messenger/calls/uuid-ended-1/push-status?uid=2&expires=9999999999&sig=abc',
    expires_at: Date.now() + 30000,
  });

  // Push #2: Missed call system message arrives
  await sw.dispatchPush({
    title: 'علی رضایی',
    body: '📞 تماس صوتی از دست‌رفته',
    conversation_id: 42,
  });

  assert.equal(sw.activeNotifications.length, 1);
  assert.equal(sw.activeNotifications[0].body, '📞 تماس صوتی از دست‌رفته');
  assert.equal(sw.activeNotifications[0].actions, undefined);
});

test('Online user receiving live ringing call gets incoming Answer/Reject notification', async () => {
  const sw = createSwHarness({
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async json() { return { alive: true, status: 'ringing' }; },
    }),
  });

  await sw.dispatchPush({
    type: 'call.incoming',
    title: 'سارا محمدی',
    body: '📹 تماس تصویری ورودی',
    conversation_id: 77,
    call_uuid: 'uuid-live-1',
    status_url: '/api/messenger/calls/uuid-live-1/push-status?uid=2&expires=9999999999&sig=abc',
    expires_at: Date.now() + 40000,
  });

  assert.equal(sw.activeNotifications.length, 1);
  assert.equal(sw.activeNotifications[0].tag, 'zb-call-uuid-live-1');
  assert.deepEqual(
    Array.from(sw.activeNotifications[0].actions, (a) => a.action),
    ['answer', 'reject']
  );
});

test('call.ended persists across Service Worker restart and blocks late call.incoming', async () => {
  const sharedCacheStore = new Map();

  // Boot 1: receives call.ended and terminates
  const sw1 = createSwHarness({ sharedCacheStore });
  await sw1.dispatchPush({
    type: 'call.ended',
    call_uuid: 'uuid-restart-1',
    conversation_id: 10,
  });

  // Boot 2: fresh SW memory map, same CacheStorage, late call.incoming arrives
  const sw2 = createSwHarness({
    sharedCacheStore,
    fetchImpl: async () => {
      throw new Error('should not even fetch when already marked ended in CacheStorage');
    },
  });
  await sw2.dispatchPush({
    type: 'call.incoming',
    title: 'تست',
    body: '📞 تماس صوتی ورودی',
    conversation_id: 10,
    call_uuid: 'uuid-restart-1',
    status_url: '/api/messenger/calls/uuid-restart-1/push-status?uid=2&expires=9999999999&sig=abc',
    expires_at: Date.now() + 40000,
  });

  assert.equal(sw2.activeNotifications.length, 0);
});

test('Unreachable push-status fails closed (no phantom ringing notification when network unreachable)', async () => {
  const sw = createSwHarness({
    fetchImpl: async () => {
      throw new Error('network error');
    },
  });

  await sw.dispatchPush({
    type: 'call.incoming',
    title: 'تست',
    body: '📞 تماس صوتی ورودی',
    conversation_id: 10,
    call_uuid: 'uuid-netfail-1',
    status_url: '/api/messenger/calls/uuid-netfail-1/push-status?uid=2&expires=9999999999&sig=abc',
    expires_at: Date.now() + 40000,
  });

  assert.equal(sw.activeNotifications.length, 0);
});

test('Message push shows sender name once in title and unread count cleanly in body', async () => {
  const sw = createSwHarness();

  await sw.dispatchPush({
    title: 'علی رضایی',
    body: 'پیام جدید از علی رضایی',
    conversation_id: 55,
  });
  assert.equal(sw.activeNotifications.length, 1);
  assert.equal(sw.activeNotifications[0].title, 'علی رضایی');
  assert.equal(sw.activeNotifications[0].body, 'پیام جدید');

  await sw.dispatchPush({
    title: 'علی رضایی',
    body: 'پیام جدید',
    conversation_id: 55,
  });
  await sw.dispatchPush({
    title: 'علی رضایی',
    body: 'پیام جدید',
    conversation_id: 55,
  });
  assert.equal(sw.activeNotifications.length, 1);
  assert.equal(sw.activeNotifications[0].title, 'علی رضایی');
  assert.equal(sw.activeNotifications[0].body, '3 پیام نخوانده');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeOutboxConversationId,
  outboxBackoffMs,
  outboxIsDue,
  isServerId,
  outboxPut,
  outboxUpdate,
  outboxRemove,
  outboxGetBlob,
  outboxListAll,
} from './outbox.js';

test('normalizeOutboxConversationId keeps draft ids as strings', () => {
  assert.equal(normalizeOutboxConversationId('draft'), 'draft');
  assert.equal(normalizeOutboxConversationId('draft:12'), 'draft:12');
  assert.equal(normalizeOutboxConversationId(42), 42);
  assert.equal(normalizeOutboxConversationId('99'), 99);
  assert.equal(normalizeOutboxConversationId(null), null);
});

test('normalizeOutboxConversationId never yields NaN for draft', () => {
  const id = normalizeOutboxConversationId('draft');
  assert.equal(Number.isNaN(Number(id)) || id === 'draft', true);
  assert.notEqual(id, Number('draft'));
});

test('isServerId accepts numeric strings', () => {
  assert.equal(isServerId(12), true);
  assert.equal(isServerId('12'), true);
  assert.equal(isServerId('c_123'), false);
  assert.equal(isServerId(null), false);
});

test('outboxBackoffMs grows with attempts and stays bounded', () => {
  const a0 = outboxBackoffMs(0);
  const a5 = outboxBackoffMs(5);
  assert.ok(a0 >= 400);
  assert.ok(a5 > a0);
  assert.ok(outboxBackoffMs(99) <= 30_000 + 400);
});

test('outboxIsDue respects next_attempt_at and failed status', () => {
  const now = Date.now();
  assert.equal(outboxIsDue({ status: 'failed' }, now), false);
  assert.equal(outboxIsDue({ status: 'queued', next_attempt_at: null }, now), true);
  assert.equal(
    outboxIsDue({
      status: 'queued',
      next_attempt_at: new Date(now + 60_000).toISOString(),
    }, now),
    false,
  );
});

test('outboxPut serializes immediate outboxUpdate, outboxGetBlob, and outboxRemove before openDb settles', async () => {
  const stores = {
    items: new Map(),
    blobs: new Map(),
  };
  const makeRequest = (executor) => {
    const req = { result: null, error: null, onsuccess: null, onerror: null };
    setTimeout(() => {
      try {
        req.result = executor();
        req.onsuccess?.();
      } catch (e) {
        req.error = e;
        req.onerror?.();
      }
    }, 5);
    return req;
  };
  const mockDb = {
    objectStoreNames: { contains: () => true },
    transaction(names) {
      const tx = {
        oncomplete: null,
        onerror: null,
        onabort: null,
        objectStore(name) {
          const map = stores[name];
          return {
            put(val) {
              map.set(val.client_id, val);
              return makeRequest(() => val.client_id);
            },
            get(key) {
              return makeRequest(() => map.get(key));
            },
            getAll() {
              return makeRequest(() => [...map.values()]);
            },
            delete(key) {
              map.delete(key);
              return makeRequest(() => undefined);
            },
          };
        },
      };
      setTimeout(() => tx.oncomplete?.(), 15);
      return tx;
    },
  };
  globalThis.indexedDB = {
    open() {
      const req = { result: mockDb, onupgradeneeded: null, onsuccess: null, onerror: null };
      setTimeout(() => req.onsuccess?.(), 25);
      return req;
    },
  };

  try {
    const cid = 'c_race_1';
    const blob = new Blob(['hello-media'], { type: 'image/png' });
    const putP = outboxPut(
      { client_id: cid, conversation_id: 7, kind: 'media', type: 'photo', status: 'queued' },
      { blob },
    );
    const updateP = outboxUpdate(cid, { status: 'sending' });
    const blobP = outboxGetBlob(cid);

    const [putOk, updateOk, fetchedBlob] = await Promise.all([putP, updateP, blobP]);
    assert.equal(putOk, true);
    assert.equal(updateOk, true);
    assert.equal(fetchedBlob?.blob instanceof Blob, true);

    const rowsAfterUpdate = await outboxListAll();
    assert.equal(rowsAfterUpdate.find((r) => r.client_id === cid)?.status, 'sending');

    const put2P = outboxPut(
      { client_id: 'c_race_2', conversation_id: 7, kind: 'media', type: 'photo', status: 'queued' },
      { blob },
    );
    const remove2P = outboxRemove('c_race_2');
    await Promise.all([put2P, remove2P]);
    const rowsAfterRemove = await outboxListAll();
    assert.equal(rowsAfterRemove.some((r) => r.client_id === 'c_race_2'), false);
  } finally {
    delete globalThis.indexedDB;
  }
});

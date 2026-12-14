import test from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeMediaCategory,
  formatStorageBytes,
  readDataUsageCounters,
  recordDataUsage,
  resetDataUsageCounters,
} from '../../app/views/components/messenger/storageUsage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
    clear() { map.clear(); },
  };
}

test('normalizeMediaCategory maps media types accurately', () => {
  assert.equal(normalizeMediaCategory('video'), 'video');
  assert.equal(normalizeMediaCategory('gif'), 'video');
  assert.equal(normalizeMediaCategory('animation'), 'video');
  assert.equal(normalizeMediaCategory('image'), 'photo');
  assert.equal(normalizeMediaCategory('photo'), 'photo');
  assert.equal(normalizeMediaCategory('sticker'), 'photo');
  assert.equal(normalizeMediaCategory('voice'), 'voice');
  assert.equal(normalizeMediaCategory('audio'), 'audio');
  assert.equal(normalizeMediaCategory('music'), 'audio');
  assert.equal(normalizeMediaCategory('file'), 'file');
  assert.equal(normalizeMediaCategory('document'), 'file');
  assert.equal(normalizeMediaCategory('unknown'), 'other');
});

test('formatStorageBytes formats B, KB, MB, GB in en and fa locales', () => {
  assert.equal(formatStorageBytes(0, 'en'), '0 B');
  assert.equal(formatStorageBytes(0, 'fa'), '0 بایت');
  assert.equal(formatStorageBytes(512, 'en'), '512 B');
  assert.equal(formatStorageBytes(1536, 'en'), '1.5 KB');
  assert.equal(formatStorageBytes(5 * 1024 * 1024, 'en'), '5.0 MB');
  assert.equal(formatStorageBytes(2.5 * 1024 * 1024 * 1024, 'en'), '2.5 GB');
});

test('recordDataUsage and resetDataUsageCounters persist sent/received counters', () => {
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = createMemoryStorage();
  try {
    resetDataUsageCounters();
    let c = readDataUsageCounters();
    assert.equal(c.sent.voice, 0);
    assert.equal(c.received.photo, 0);

    recordDataUsage({ direction: 'received', category: 'image', bytes: 2048 });
    recordDataUsage({ direction: 'sent', category: 'voice', bytes: 4096 });
    recordDataUsage({ direction: 'received', category: 'video', bytes: 1024 });

    c = readDataUsageCounters();
    assert.equal(c.received.photo, 2048);
    assert.equal(c.sent.voice, 4096);
    assert.equal(c.received.video, 1024);

    resetDataUsageCounters();
    c = readDataUsageCounters();
    assert.equal(c.received.photo, 0);
    assert.equal(c.sent.voice, 0);
    assert.equal(c.received.video, 0);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

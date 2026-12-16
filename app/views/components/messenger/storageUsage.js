/**
 * Browser Storage & Data Usage analyzer + cache cleaner for Messenger.
 * Inspects IndexedDB (`zanburak_messenger_media`), CacheStorage (`zanburak-messenger-media-v1`),
 * and localStorage usage counters, cross-referenced with Pinia conversations & messages.
 */

const MEDIA_DB_NAME = 'zanburak_messenger_media';
const MEDIA_STORE = 'media';
const PARTIAL_STORE = 'partials';
const CACHE_NAME = 'zanburak-messenger-media-v1';
const FLAG_PREFIX = 'zb_msg_media_dl:';
const POSTER_PREFIX = 'zb_poster:';
const DATA_USAGE_KEY = 'zb_msg_data_usage_v1';

export const MEDIA_CATEGORIES = [
  { key: 'video', color: '#3b82f6', icon: 'video' },
  { key: 'photo', color: '#10b981', icon: 'photo' },
  { key: 'file', color: '#f59e0b', icon: 'doc' },
  { key: 'audio', color: '#8b5cf6', icon: 'audio' },
  { key: 'voice', color: '#ec4899', icon: 'voice' },
  { key: 'other', color: '#64748b', icon: 'file' },
];

export function normalizeMediaCategory(type) {
  const t = String(type || '').toLowerCase();
  if (t === 'video' || t === 'gif' || t === 'animation') return 'video';
  if (t === 'photo' || t === 'image' || t === 'sticker') return 'photo';
  if (t === 'audio' || t === 'music') return 'audio';
  if (t === 'voice') return 'voice';
  if (t === 'file' || t === 'document') return 'file';
  return 'other';
}

export function formatStorageBytes(bytes, locale = 'fa') {
  const n = Math.max(0, Number(bytes) || 0);
  const isFa = String(locale || '').startsWith('fa');
  const units = isFa
    ? ['بایت', 'کیلوبایت', 'مگابایت', 'گیگابایت']
    : ['B', 'KB', 'MB', 'GB'];
  let val = n;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  const formatted = idx === 0 ? String(Math.round(val)) : val.toFixed(val >= 100 ? 0 : 1);
  return `${formatted} ${units[idx]}`;
}

function emptyCategoryMap() {
  return { video: 0, photo: 0, file: 0, audio: 0, voice: 0, other: 0 };
}

function openMediaDbReadonly() {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(MEDIA_DB_NAME);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readAllMediaStoreRows(db, storeName) {
  return new Promise((resolve) => {
    if (!db || !db.objectStoreNames.contains(storeName)) {
      resolve([]);
      return;
    }
    try {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = Array.isArray(req.result) ? req.result : [];
        resolve(list.map((row) => ({
          key: String(row?.key || ''),
          size: Number(row?.size ?? row?.blob?.size) || 0,
          mime: row?.blob?.type || '',
          storeName,
        })));
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

async function readAllCacheStorageRows() {
  if (typeof caches === 'undefined') return [];
  try {
    const cache = await caches.open(CACHE_NAME);
    const keys = await cache.keys();
    const out = [];
    for (const req of keys) {
      const res = await cache.match(req);
      if (!res) continue;
      const lenHeader = Number(res.headers?.get?.('Content-Length'));
      let size = Number.isFinite(lenHeader) && lenHeader > 0 ? lenHeader : 0;
      if (!size) {
        try {
          const buf = await res.clone().arrayBuffer();
          size = buf.byteLength || 0;
        } catch {
          size = 0;
        }
      }
      out.push({
        key: String(req.url || ''),
        size,
        mime: res.headers?.get?.('Content-Type') || '',
        storeName: 'cache',
      });
    }
    return out;
  } catch {
    return [];
  }
}

function inferCategoryFromKeyOrMime(key, mime = '') {
  const m = String(mime || '').toLowerCase();
  if (m.startsWith('video/')) return 'video';
  if (m.startsWith('image/')) return 'photo';
  if (m.startsWith('audio/')) return 'audio';
  if (key.startsWith(POSTER_PREFIX)) return 'video';
  if (/\.(mp4|webm|mov|mkv)(\?|$)/i.test(key)) return 'video';
  if (/\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(key)) return 'photo';
  if (/\.(mp3|m4a|flac|wav)(\?|$)/i.test(key)) return 'audio';
  if (/\.(ogg|opus)(\?|$)/i.test(key)) return 'voice';
  return 'other';
}

function buildMessageLookup(messengerStore) {
  const byKey = new Map();
  const byConversation = new Map();
  const conversations = Array.isArray(messengerStore?.conversations) ? messengerStore.conversations : [];
  for (const c of conversations) {
    if (c?.id != null) byConversation.set(String(c.id), c);
  }
  const messagesByConv = messengerStore?.messages || {};
  for (const [cid, list] of Object.entries(messagesByConv)) {
    if (!Array.isArray(list)) continue;
    for (const msg of list) {
      if (!msg || typeof msg !== 'object') continue;
      const entry = { msg, conversationId: cid, conversation: byConversation.get(String(cid)) || null };
      const uuid = msg.meta?.media_uuid || msg.media_uuid;
      if (uuid) byKey.set(`media_uuid:${uuid}`, entry);
      const mid = Number(msg.media_id ?? msg.meta?.media_id);
      if (Number.isFinite(mid) && mid > 0) byKey.set(`media_id:${mid}`, entry);
      for (const u of [msg.media_url, msg.meta?.url, msg.meta?.thumb_url, msg.meta?.cover_url]) {
        if (typeof u === 'string' && u) {
          byKey.set(u, entry);
          byKey.set(`${POSTER_PREFIX}${u}`, entry);
        }
      }
    }
  }
  return { byKey, byConversation };
}

export async function analyzeStorageUsage(messengerStore = null) {
  const db = await openMediaDbReadonly();
  const [mediaRows, partialRows, cacheRows] = await Promise.all([
    readAllMediaStoreRows(db, MEDIA_STORE),
    readAllMediaStoreRows(db, PARTIAL_STORE),
    readAllCacheStorageRows(),
  ]);
  try { db?.close?.(); } catch { /* noop */ }

  let quotaBytes = 0;
  let browserEstimateBytes = 0;
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      quotaBytes = Number(est?.quota) || 0;
      browserEstimateBytes = Number(est?.usage) || 0;
    } catch { /* noop */ }
  }

  const { byKey } = buildMessageLookup(messengerStore);
  const byCategory = emptyCategoryMap();
  const byChatType = { private: 0, group: 0, channel: 0, saved: 0 };
  const convMap = new Map();
  const seenCanon = new Set();

  const allRows = [...mediaRows, ...partialRows, ...cacheRows];
  let totalBytes = 0;
  let itemCount = 0;

  for (const row of allRows) {
    if (!row.key || row.size <= 0) continue;
    const match = byKey.get(row.key) || null;
    // Avoid double-counting canonical media_uuid and raw url pointing to the same message
    const dedupToken = match?.msg?.id ? `msg:${match.msg.id}:${row.key.startsWith(POSTER_PREFIX) ? 'poster' : 'main'}` : row.key;
    if (match?.msg?.id && row.storeName === MEDIA_STORE) {
      if (seenCanon.has(dedupToken)) continue;
      seenCanon.add(dedupToken);
    }

    const cat = match?.msg?.type
      ? normalizeMediaCategory(match.msg.type)
      : inferCategoryFromKeyOrMime(row.key, row.mime);

    totalBytes += row.size;
    itemCount += 1;
    byCategory[cat] = (byCategory[cat] || 0) + row.size;

    const conv = match?.conversation;
    const convType = conv?.type === 'group' || conv?.type === 'channel' || conv?.type === 'saved'
      ? conv.type
      : 'private';
    byChatType[convType] = (byChatType[convType] || 0) + row.size;

    const convId = match?.conversationId || 'other_cached';
    if (!convMap.has(convId)) {
      convMap.set(convId, {
        id: convId,
        conversation: conv || null,
        type: conv ? convType : 'other',
        totalBytes: 0,
        categories: emptyCategoryMap(),
        keys: new Set(),
      });
    }
    const bucket = convMap.get(convId);
    bucket.totalBytes += row.size;
    bucket.categories[cat] = (bucket.categories[cat] || 0) + row.size;
    bucket.keys.add(row.key);
  }

  const conversations = Array.from(convMap.values())
    .map((item) => ({
      ...item,
      keys: Array.from(item.keys),
      percent: totalBytes > 0 ? (item.totalBytes / totalBytes) * 100 : 0,
    }))
    .sort((a, b) => b.totalBytes - a.totalBytes);

  return {
    totalBytes,
    itemCount,
    quotaBytes,
    browserEstimateBytes,
    quotaPercent: quotaBytes > 0 ? Math.min(100, (totalBytes / quotaBytes) * 100) : 0,
    byCategory,
    byChatType,
    conversations,
  };
}

export async function clearStorageCache({ categories = null, keys = null } = {}) {
  const allowedCats = Array.isArray(categories) && categories.length ? new Set(categories) : null;
  const targetKeys = Array.isArray(keys) && keys.length ? new Set(keys) : null;

  const db = await new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') { resolve(null); return; }
    try {
      const req = indexedDB.open(MEDIA_DB_NAME);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch { resolve(null); }
  });

  if (db) {
    const [mediaRows, partialRows] = await Promise.all([
      readAllMediaStoreRows(db, MEDIA_STORE),
      readAllMediaStoreRows(db, PARTIAL_STORE),
    ]);

    const deleteFromStore = (storeName, rowList) => new Promise((resolve) => {
      if (!db.objectStoreNames.contains(storeName)) { resolve(); return; }
      try {
        const tx = db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        if (!allowedCats && !targetKeys) {
          store.clear();
        } else {
          for (const row of rowList) {
            if (targetKeys && !targetKeys.has(row.key)) continue;
            if (allowedCats && !allowedCats.has(inferCategoryFromKeyOrMime(row.key, row.mime))) continue;
            store.delete(row.key);
          }
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch { resolve(); }
    });

    await Promise.all([
      deleteFromStore(MEDIA_STORE, mediaRows),
      deleteFromStore(PARTIAL_STORE, partialRows),
    ]);
    try { db.close(); } catch { /* noop */ }
  }

  if (typeof caches !== 'undefined') {
    try {
      if (!allowedCats && !targetKeys) {
        await caches.delete(CACHE_NAME);
      } else {
        const cache = await caches.open(CACHE_NAME);
        const reqs = await cache.keys();
        for (const req of reqs) {
          if (targetKeys && !targetKeys.has(req.url)) continue;
          await cache.delete(req);
        }
      }
    } catch { /* noop */ }
  }

  // Clear localStorage download flags matching cleared keys or all flags
  if (typeof localStorage !== 'undefined') {
    try {
      if (!allowedCats && !targetKeys) {
        const toRemove = [];
        for (let i = 0; i < localStorage.length; i += 1) {
          const k = localStorage.key(i);
          if (k && k.startsWith(FLAG_PREFIX)) toRemove.push(k);
        }
        toRemove.forEach((k) => localStorage.removeItem(k));
      } else if (targetKeys) {
        for (const k of targetKeys) {
          localStorage.removeItem(`${FLAG_PREFIX}${k}`);
        }
      }
    } catch { /* noop */ }
  }

  return true;
}

function defaultDataUsageState() {
  return {
    sent: { video: 0, photo: 0, file: 0, audio: 0, voice: 0, messages: 0 },
    received: { video: 0, photo: 0, file: 0, audio: 0, voice: 0, messages: 0 },
    updatedAt: Date.now(),
  };
}

export function readDataUsageCounters() {
  if (typeof localStorage === 'undefined') return defaultDataUsageState();
  try {
    const raw = localStorage.getItem(DATA_USAGE_KEY);
    if (!raw) return defaultDataUsageState();
    const parsed = JSON.parse(raw);
    return {
      sent: { ...defaultDataUsageState().sent, ...(parsed?.sent || {}) },
      received: { ...defaultDataUsageState().received, ...(parsed?.received || {}) },
      updatedAt: Number(parsed?.updatedAt) || Date.now(),
    };
  } catch {
    return defaultDataUsageState();
  }
}

export function recordDataUsage({ direction = 'received', category = 'file', bytes = 0 } = {}) {
  const n = Math.max(0, Number(bytes) || 0);
  if (!n || typeof localStorage === 'undefined') return;
  const dir = direction === 'sent' ? 'sent' : 'received';
  const cat = category === 'messages' ? 'messages' : normalizeMediaCategory(category);
  const state = readDataUsageCounters();
  const key = cat === 'other' ? 'file' : cat;
  state[dir][key] = (Number(state[dir][key]) || 0) + n;
  state.updatedAt = Date.now();
  try {
    localStorage.setItem(DATA_USAGE_KEY, JSON.stringify(state));
  } catch { /* quota */ }
}

export function resetDataUsageCounters() {
  const empty = defaultDataUsageState();
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(DATA_USAGE_KEY, JSON.stringify(empty));
    } catch { /* noop */ }
  }
  return empty;
}

export async function analyzeDataUsage(messengerStore = null, meId = null) {
  const counters = readDataUsageCounters();
  const storage = await analyzeStorageUsage(messengerStore);

  // Combine tracked counters with known messages/cached media floor so first-time view
  // accurately reflects already downloaded/sent messages too.
  const sent = { ...counters.sent };
  const received = { ...counters.received };

  const messagesByConv = messengerStore?.messages || {};
  let estSentText = 0;
  let estRecvText = 0;
  const estSentMedia = emptyCategoryMap();
  const estRecvMedia = emptyCategoryMap();
  for (const list of Object.values(messagesByConv)) {
    if (!Array.isArray(list)) continue;
    for (const m of list) {
      if (!m || typeof m !== 'object') continue;
      const mine = meId != null && Number(m.sender_id ?? m.user_id) === Number(meId);
      const bodyLen = typeof m.body === 'string' ? m.body.length * 2 : 64;
      if (mine) estSentText += Math.max(48, bodyLen);
      else estRecvText += Math.max(48, bodyLen);

      const mediaBytes = Number(m.meta?.size ?? m.file_size ?? m.size ?? 0) || 0;
      if (mediaBytes > 0) {
        const cat = normalizeMediaCategory(m.meta?.animation ? 'video' : m.type);
        const key = cat === 'other' ? 'file' : cat;
        if (mine) estSentMedia[key] = (estSentMedia[key] || 0) + mediaBytes;
        else estRecvMedia[key] = (estRecvMedia[key] || 0) + mediaBytes;
      }
    }
  }
  sent.messages = Math.max(sent.messages, estSentText);
  received.messages = Math.max(received.messages, estRecvText);

  for (const cat of ['video', 'photo', 'file', 'audio', 'voice']) {
    sent[cat] = Math.max(Number(sent[cat]) || 0, Number(estSentMedia[cat]) || 0);
    received[cat] = Math.max(Number(received[cat]) || 0, Number(estRecvMedia[cat]) || 0);
    const cached = Number(storage.byCategory[cat]) || 0;
    const combined = sent[cat] + received[cat];
    if (combined < cached) {
      const gap = cached - combined;
      if (sent[cat] > 0 && received[cat] === 0) {
        sent[cat] += gap;
      } else {
        received[cat] += gap;
      }
    }
  }

  const totalByCategory = {};
  let totalSent = 0;
  let totalReceived = 0;
  for (const cat of ['video', 'photo', 'file', 'audio', 'voice', 'messages']) {
    const s = Number(sent[cat]) || 0;
    const r = Number(received[cat]) || 0;
    totalSent += s;
    totalReceived += r;
    totalByCategory[cat] = { sent: s, received: r, total: s + r };
  }

  return {
    totalBytes: totalSent + totalReceived,
    totalSent,
    totalReceived,
    byCategory: totalByCategory,
    updatedAt: counters.updatedAt,
  };
}

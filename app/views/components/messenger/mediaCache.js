/**
 * Local media cache with partial-download resume support.
 * Stores plaintext blobs (never E2E ciphertext) in IndexedDB.
 */

import { recordDataUsage } from './storageUsage';

const DB_NAME = 'zanburak_messenger_media';
const DB_VERSION = 2;
const STORE = 'media';
const PARTIAL_STORE = 'partials';
const FLAG_PREFIX = 'zb_msg_media_dl:';
const POSTER_PREFIX = 'zb_poster:';

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(PARTIAL_STORE)) {
        db.createObjectStore(PARTIAL_STORE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
  return dbPromise;
}

function canonicalMediaKey(message = null) {
  if (!message || typeof message !== 'object') return null;
  const uuid = message.meta?.media_uuid || message.media_uuid;
  if (uuid && typeof uuid === 'string') return `media_uuid:${uuid}`;
  const mid = Number(message.media_id ?? message.meta?.media_id);
  if (Number.isFinite(mid) && mid > 0) return `media_id:${mid}`;
  return null;
}

function flagKey(url) {
  return FLAG_PREFIX + String(url || '');
}

export function isEncryptedMediaMessage(message) {
  if (!message) return false;
  if (message.meta?.encrypted === false) return false;
  return !!(message.is_encrypted || message.meta?.encrypted);
}

export function isAuthMediaUrl(url) {
  return typeof url === 'string' && url.includes('/messenger/media/');
}

/** True when this URL must never be used raw as <img>/<video> src. */
export function requiresBlobPlayback(url, message = null) {
  return isAuthMediaUrl(url) || isEncryptedMediaMessage(message);
}

function isThumbRequest(url, message = null, isThumb = false) {
  if (isThumb) return true;
  if (!url) return false;
  const s = String(url);
  if (message?.meta?.thumb_url && s === String(message.meta.thumb_url)) return true;
  if (message?.meta?.cover_url && s === String(message.meta.cover_url)) return true;
  return /[?&](thumb|poster|cover)=1\b/i.test(s);
}

function isPoisonedThumbBlob(blob, message = null, thumb = false) {
  if (thumb || !(blob instanceof Blob) || !message) return false;
  if (message.type !== 'photo') return false;
  const expected = Number(message.meta?.size);
  if (!Number.isFinite(expected) || expected < 40000) return false;
  return blob.size > 0 && blob.size < Math.min(25000, expected * 0.25);
}

export function isMediaDownloaded(url, message = null, isThumb = false) {
  const thumb = isThumbRequest(url, message, isThumb);
  const canon = thumb ? null : canonicalMediaKey(message);
  try {
    if (canon && localStorage.getItem(flagKey(canon)) === '1') return true;
    if (!url) return false;
    return localStorage.getItem(flagKey(url)) === '1';
  } catch (e) {
    return false;
  }
}

export function markMediaDownloaded(url, message = null, isThumb = false) {
  const thumb = isThumbRequest(url, message, isThumb);
  const canon = thumb ? null : canonicalMediaKey(message);
  if (!url && !canon) return;
  try {
    if (canon) localStorage.setItem(flagKey(canon), '1');
    if (url) localStorage.setItem(flagKey(url), '1');
  } catch (e) { /* quota */ }
}

function readCachedByKey(db, key) {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(key);
      req.onsuccess = () => {
        const row = req.result;
        resolve(row?.blob instanceof Blob ? row.blob : null);
      };
      req.onerror = () => resolve(null);
    } catch (e) {
      resolve(null);
    }
  });
}

export async function getCachedBlob(url, message = null, isThumb = false) {
  const thumb = isThumbRequest(url, message, isThumb);
  const canon = thumb ? null : canonicalMediaKey(message);
  if (!url && !canon) return null;
  const db = await openDb();
  if (!db) return null;
  let blob = null;
  if (canon) {
    blob = await readCachedByKey(db, canon);
  }
  if (!blob && url) {
    blob = await readCachedByKey(db, url);
  }
  if (blob && isPoisonedThumbBlob(blob, message, thumb)) {
    try {
      if (canon) localStorage.removeItem(flagKey(canon));
      if (url) localStorage.removeItem(flagKey(url));
    } catch (e) { /* noop */ }
    return null;
  }
  return blob;
}

export async function getCachedBlobUrl(url, message = null, isThumb = false) {
  const blob = await getCachedBlob(url, message, isThumb);
  return blob ? URL.createObjectURL(blob) : null;
}

export async function putCachedBlob(url, blob, message = null, isThumb = false) {
  const thumb = isThumbRequest(url, message, isThumb);
  const canon = thumb ? null : canonicalMediaKey(message);
  const db = await openDb();
  if (!db || !(blob instanceof Blob) || (!url && !canon)) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction([STORE, PARTIAL_STORE], 'readwrite');
      const now = Date.now();
      if (canon) {
        tx.objectStore(STORE).put({ key: canon, blob, savedAt: now, size: blob.size });
      }
      if (url) {
        tx.objectStore(STORE).put({ key: url, blob, savedAt: now, size: blob.size });
        try { tx.objectStore(PARTIAL_STORE).delete(url); } catch (e) { /* noop */ }
      }
      tx.oncomplete = () => {
        if (!thumb && blob?.size > 0) {
          recordDataUsage({
            direction: 'received',
            category: message?.type || 'file',
            bytes: blob.size,
          });
        }
        resolve(true);
      };
      tx.onerror = () => resolve(false);
    } catch (e) {
      resolve(false);
    }
  });
}

function posterKey(url) {
  return POSTER_PREFIX + String(url || '');
}

/** Cache a generated video-frame poster (JPEG/WebP blob) keyed by media URL. */
export async function putCachedPoster(url, blob) {
  if (!url || !(blob instanceof Blob)) return false;
  return putCachedBlob(posterKey(url), blob);
}

export async function getCachedPoster(url) {
  if (!url) return null;
  return getCachedBlob(posterKey(url));
}

export async function getCachedPosterUrl(url) {
  const blob = await getCachedPoster(url);
  return blob ? URL.createObjectURL(blob) : null;
}

/**
 * Persist incomplete download for resume (Range: bytes=received-).
 * @param {{ chunks: Blob[], received: number, total: number, mime: string }} partial
 */
export async function putPartialDownload(url, partial) {
  const db = await openDb();
  if (!db || !url || !partial) return false;
  const blob = partial.chunks instanceof Blob
    ? partial.chunks
    : new Blob(partial.chunks || [], { type: partial.mime || 'application/octet-stream' });
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(PARTIAL_STORE, 'readwrite');
      tx.objectStore(PARTIAL_STORE).put({
        key: url,
        blob,
        received: partial.received || blob.size,
        total: partial.total || 0,
        mime: partial.mime || blob.type,
        savedAt: Date.now(),
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (e) {
      resolve(false);
    }
  });
}

export async function getPartialDownload(url) {
  if (!url) return null;
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(PARTIAL_STORE, 'readonly');
      const req = tx.objectStore(PARTIAL_STORE).get(url);
      req.onsuccess = () => {
        const row = req.result;
        if (row?.blob instanceof Blob && row.received > 0) {
          resolve({
            blob: row.blob,
            received: row.received,
            total: row.total || 0,
            mime: row.mime || row.blob.type,
          });
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch (e) {
      resolve(null);
    }
  });
}

export async function clearPartialDownload(url) {
  const db = await openDb();
  if (!db || !url) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(PARTIAL_STORE, 'readwrite');
      tx.objectStore(PARTIAL_STORE).delete(url);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch (e) {
      resolve();
    }
  });
}

/**
 * Download media for in-place viewing.
 * Routes through mediaManager so AbortController cancel/pause/resume stay in sync.
 * Prefer progressive streaming when `progressive: true` (audio/video).
 */
export async function downloadMedia(url, {
  onProgress,
  onBuffering,
  message = null,
  progressive = false,
  background = false,
  signal = null,
  preferHls = false,
  preferSigned = true,
  waitForComplete = false,
} = {}) {
  if (!url) throw new Error('Missing media url');

  const existing = await getCachedBlobUrl(url, message);
  if (existing) {
    markMediaDownloaded(url, message);
    return { blobUrl: existing, remoteUrl: url, streaming: false, mode: 'cache', complete: true };
  }

  const { startMediaDownload } = await import('./mediaManager');
  try {
    return await startMediaDownload(url, {
      message,
      progressive: progressive && !isEncryptedMediaMessage(message),
      preferHls,
      preferSigned,
      backgroundCache: background !== false,
      waitForComplete,
      onProgress,
      onBuffering,
      signal,
    });
  } catch (e) {
    if (e?.name === 'AbortError') throw e;
    const status = Number(/HTTP (\d+)/.exec(String(e?.message || ''))?.[1]);
    const missing = status === 404 || status === 410;
    const needsAuth = requiresBlobPlayback(url, message);
    if (needsAuth || missing) throw e;
    // Public CDN soft-fallback (legacy): mark and return remote.
    markMediaDownloaded(url, message);
    return { blobUrl: null, remoteUrl: url, streaming: false };
  }
}

/** Sender already has the file locally — mark downloaded + optionally cache. */
export async function seedLocalMedia(url, blobOrFile, message = null) {
  if (!url && !canonicalMediaKey(message)) return;
  markMediaDownloaded(url, message);
  if (blobOrFile instanceof Blob) {
    await putCachedBlob(url, blobOrFile, message);
  }
}

function collectMessageMediaRefs(messages, urlSet, canonSet) {
  (messages || []).forEach((m) => {
    if (!m || typeof m !== 'object') return;
    const canon = canonicalMediaKey(m);
    if (canon) canonSet.add(canon);
    const meta = m.meta || {};
    [meta.url, meta.local_url, meta.thumb_url, meta.cover_url, meta.hls_url].forEach((u) => {
      if (u && typeof u === 'string' && !u.startsWith('blob:')) urlSet.add(u);
    });
  });
}

/**
 * Purge cached media blobs, Cache API entries, and download flags for a list
 * of cleared/deleted messages unless still referenced by remaining messages.
 */
export async function purgeMediaCacheForMessages(messagesToPurge = [], remainingMessages = []) {
  if (!Array.isArray(messagesToPurge) || !messagesToPurge.length) return;
  const keepUrls = new Set();
  const keepCanons = new Set();
  collectMessageMediaRefs(remainingMessages, keepUrls, keepCanons);

  const dropUrls = new Set();
  const dropCanons = new Set();
  collectMessageMediaRefs(messagesToPurge, dropUrls, dropCanons);

  const keysToDelete = [];
  dropUrls.forEach((u) => {
    if (keepUrls.has(u)) return;
    try { localStorage.removeItem(flagKey(u)); } catch (e) { /* noop */ }
    try { localStorage.removeItem(flagKey(posterKey(u))); } catch (e) { /* noop */ }
    keysToDelete.push(u, posterKey(u));
  });
  dropCanons.forEach((c) => {
    if (keepCanons.has(c)) return;
    try { localStorage.removeItem(flagKey(c)); } catch (e) { /* noop */ }
    keysToDelete.push(c);
  });

  if (keysToDelete.length) {
    const db = await openDb();
    if (db) {
      await new Promise((resolve) => {
        try {
          const tx = db.transaction([STORE, PARTIAL_STORE], 'readwrite');
          const storeObj = tx.objectStore(STORE);
          const partialObj = tx.objectStore(PARTIAL_STORE);
          keysToDelete.forEach((k) => {
            try { storeObj.delete(k); } catch (e) { /* noop */ }
            try { partialObj.delete(k); } catch (e) { /* noop */ }
          });
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (e) {
          resolve();
        }
      });
    }
    try {
      const { deleteMediaCache } = await import('./mediaSegmentCache');
      await Promise.all(
        Array.from(dropUrls)
          .filter((u) => !keepUrls.has(u))
          .map((u) => deleteMediaCache(u)),
      );
    } catch (e) { /* noop */ }
  }
}

export async function saveMediaToDevice(url, fileName = 'media', message = null, { onProgress = null, signal = null } = {}) {
  if (!url) return false;
  const { blobUrl, remoteUrl } = await downloadMedia(url, { message, onProgress, signal });
  const href = blobUrl || (requiresBlobPlayback(url, message) ? null : remoteUrl);
  if (!href) return false;
  const a = document.createElement('a');
  a.href = href;
  a.download = fileName || 'media';
  a.rel = 'noopener';
  if (!blobUrl) a.target = '_blank';
  document.body.appendChild(a);
  a.click();
  a.remove();
  return true;
}

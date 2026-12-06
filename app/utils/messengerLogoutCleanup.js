/**
 * Wipe all messenger-specific local caches, IndexedDB databases, E2E keys,
 * drafts, media blobs, and in-memory caches on logout so a subsequent user
 * on the same browser never sees the previous user's data.
 */
import { stopMediaPlayer } from '@/views/components/messenger/mediaPlayer';
import { clearSharedMediaCache } from '@/views/components/messenger/sharedMediaCache';

const MESSENGER_DB_NAMES = [
  'zanburak_messenger_media',
  'zanburak_messenger_gifs',
  'zanburak_messenger_e2e',
  'zanburak_messenger_outbox',
];

const KEY_PREFIXES = [
  'messenger',
  'zb_messenger',
  'zanburak_messenger',
  'e2e_',
  'chat_draft_',
];

function clearStorageByPrefixes(storage) {
  if (!storage) return;
  try {
    const toRemove = [];
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (k && KEY_PREFIXES.some((prefix) => k.startsWith(prefix))) {
        toRemove.push(k);
      }
    }
    toRemove.forEach((k) => storage.removeItem(k));
  } catch {
    /* ignore storage errors */
  }
}

function deleteIndexedDb(name) {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve();
      return;
    }
    try {
      const req = indexedDB.deleteDatabase(name);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      req.onblocked = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function clearAllMessengerLocalData() {
  try {
    stopMediaPlayer();
  } catch {
    /* noop */
  }
  try {
    clearSharedMediaCache();
  } catch {
    /* noop */
  }
  if (typeof window !== 'undefined') {
    clearStorageByPrefixes(window.localStorage);
    clearStorageByPrefixes(window.sessionStorage);
    await Promise.all(MESSENGER_DB_NAMES.map(deleteIndexedDb));
  }
}

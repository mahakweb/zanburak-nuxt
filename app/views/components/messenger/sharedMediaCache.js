/**
 * Module-level cache for SharedMediaSection tabs (per conversation + tab).
 * Kept in a dependency-free leaf module so logout cleanup can clear it without
 * circular imports with the Pinia store.
 */
export const sharedMediaCache = new Map();

export function sharedMediaCacheKey(cid, tab) {
  return `${cid}:${tab}`;
}

export function clearSharedMediaCache() {
  sharedMediaCache.clear();
}

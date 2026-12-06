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

/**
 * Drop all cached SharedMediaSection tabs for one conversation and return the
 * removed message/item records so downloaded media blobs can also be purged.
 */
export function clearConversationSharedMediaCache(cid) {
  const removedItems = [];
  if (cid == null) return removedItems;
  const prefix = `${cid}:`;
  const numPrefix = Number.isFinite(Number(cid)) ? `${Number(cid)}:` : prefix;
  for (const [k, entry] of Array.from(sharedMediaCache.entries())) {
    if (String(k).startsWith(prefix) || String(k).startsWith(numPrefix)) {
      if (Array.isArray(entry?.items)) {
        removedItems.push(...entry.items);
      }
      sharedMediaCache.delete(k);
    }
  }
  return removedItems;
}

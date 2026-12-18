import { getLinkPreview } from '@/services/messenger';
import { extractFirstLink } from './messageLinks';

const MEMORY_CACHE = new Map();
const INFLIGHT = new Map();
const WARMED_IMAGES = new Set();
const STORAGE_KEY = 'zb_msg_link_previews_v2';
const LEGACY_STORAGE_KEY = 'zb_msg_link_previews_v1';
const MAX_STORED = 250;
const TTL_MS = 7 * 24 * 3600_000;

let storageMapCache = null;

function getStorage() {
  if (typeof localStorage !== 'undefined') return localStorage;
  if (typeof sessionStorage !== 'undefined') return sessionStorage;
  return null;
}

function loadStored() {
  if (storageMapCache) return storageMapCache;
  const store = getStorage();
  if (!store) {
    storageMapCache = {};
    return storageMapCache;
  }
  try {
    let raw = store.getItem(STORAGE_KEY);
    if (!raw && typeof sessionStorage !== 'undefined') {
      raw = sessionStorage.getItem(LEGACY_STORAGE_KEY);
    }
    const parsed = raw ? JSON.parse(raw) : {};
    const now = Date.now();
    const clean = {};
    if (parsed && typeof parsed === 'object') {
      for (const [k, v] of Object.entries(parsed)) {
        if (v && v.preview && (now - Number(v.at || 0)) < TTL_MS) {
          clean[k] = v;
          MEMORY_CACHE.set(k, v.preview);
        }
      }
    }
    storageMapCache = clean;
    return storageMapCache;
  } catch (e) {
    storageMapCache = {};
    return storageMapCache;
  }
}

function saveStored(url, preview) {
  const store = getStorage();
  if (!store) return;
  try {
    const map = loadStored();
    if (Object.prototype.hasOwnProperty.call(map, url)) {
      delete map[url];
    }
    const keys = Object.keys(map);
    while (keys.length >= MAX_STORED) {
      const oldest = keys.shift();
      if (oldest) delete map[oldest];
    }
    map[url] = { preview, at: Date.now() };
    store.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch (e) { /* quota */ }
}

function warmPreviewImages(preview) {
  if (typeof Image === 'undefined' || !preview) return;
  const urls = [preview.image, preview.favicon].filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u));
  for (const u of urls) {
    if (WARMED_IMAGES.has(u)) continue;
    WARMED_IMAGES.add(u);
    if (WARMED_IMAGES.size > 300) {
      const first = WARMED_IMAGES.values().next().value;
      if (first) WARMED_IMAGES.delete(first);
    }
    try {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.decoding = 'async';
      img.src = u;
    } catch (e) { /* noop */ }
  }
}

/**
 * Synchronous cache lookup so MessageBubble renders cached previews on frame 1 with zero height jump.
 */
export function getCachedLinkPreview(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!/^https?:\/\//i.test(url)) return null;
  if (MEMORY_CACHE.has(url)) {
    return MEMORY_CACHE.get(url) || null;
  }
  const stored = loadStored()[url];
  if (stored && (Date.now() - Number(stored.at || 0)) < TTL_MS) {
    const preview = stored.preview || null;
    MEMORY_CACHE.set(url, preview);
    return preview;
  }
  return null;
}

/**
 * Fetch & cache Telegram-style OpenGraph link preview (favicon, site_name, title, description, image).
 */
export async function fetchLinkPreview(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!/^https?:\/\//i.test(url)) return null;

  const cached = getCachedLinkPreview(url);
  if (cached) return cached;

  if (INFLIGHT.has(url)) {
    return INFLIGHT.get(url);
  }

  const promise = getLinkPreview(url)
    .then((res) => {
      const preview = res?.preview || null;
      if (preview) {
        MEMORY_CACHE.set(url, preview);
        saveStored(url, preview);
        warmPreviewImages(preview);
      }
      return preview;
    })
    .catch(() => null)
    .finally(() => {
      INFLIGHT.delete(url);
    });

  INFLIGHT.set(url, promise);
  return promise;
}

const PRELOAD_QUEUE = [];
const PRELOAD_QUEUED_SET = new Set();
let preloadWorkersRunning = 0;
const PRELOAD_CONCURRENCY = 3;

function pumpPreloadQueue() {
  while (preloadWorkersRunning < PRELOAD_CONCURRENCY && PRELOAD_QUEUE.length > 0) {
    preloadWorkersRunning += 1;
    (async () => {
      try {
        while (PRELOAD_QUEUE.length > 0) {
          const url = PRELOAD_QUEUE.shift();
          if (!url) continue;
          PRELOAD_QUEUED_SET.delete(url);
          if (getCachedLinkPreview(url)) continue;
          await fetchLinkPreview(url);
        }
      } finally {
        preloadWorkersRunning = Math.max(0, preloadWorkersRunning - 1);
        if (PRELOAD_QUEUE.length > 0 && preloadWorkersRunning < PRELOAD_CONCURRENCY) {
          pumpPreloadQueue();
        }
      }
    })();
  }
}

/**
 * Queue URLs for bounded background link-preview preloading.
 */
export function preloadLinkPreviews(urls, { priority = false, max = 30 } = {}) {
  if (typeof window === 'undefined' || !Array.isArray(urls) || !urls.length) return;
  let added = 0;
  for (let i = 0; i < urls.length && added < max; i += 1) {
    const url = String(urls[i] || '').trim();
    if (!/^https?:\/\//i.test(url)) continue;
    const cached = getCachedLinkPreview(url);
    if (cached) {
      warmPreviewImages(cached);
      continue;
    }
    if (INFLIGHT.has(url) || PRELOAD_QUEUED_SET.has(url)) continue;
    PRELOAD_QUEUED_SET.add(url);
    if (priority) {
      PRELOAD_QUEUE.unshift(url);
    } else {
      PRELOAD_QUEUE.push(url);
    }
    added += 1;
  }
  if (PRELOAD_QUEUE.length > 0) {
    pumpPreloadQueue();
  }
}

/**
 * Extract link URLs from a message list (newest first) and preload their previews in background.
 */
export function preloadMessageLinkPreviews(messages, { priority = false, max = 25 } = {}) {
  if (typeof window === 'undefined' || !Array.isArray(messages) || !messages.length) return;
  const urls = [];
  const seen = new Set();
  for (let i = messages.length - 1; i >= 0 && urls.length < max; i -= 1) {
    const m = messages[i];
    if (!m || m.meta?.no_link_preview || typeof m.body !== 'string' || !m.body) continue;
    const href = extractFirstLink(m.body);
    if (!href || !/^https?:\/\//i.test(href) || seen.has(href)) continue;
    seen.add(href);
    urls.push(href);
  }
  if (urls.length) {
    preloadLinkPreviews(urls, { priority, max });
  }
}

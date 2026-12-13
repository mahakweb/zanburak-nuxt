import { getLinkPreview } from '@/services/messenger';

const MEMORY_CACHE = new Map();
const INFLIGHT = new Map();
const STORAGE_KEY = 'zb_msg_link_previews_v1';
const MAX_STORED = 80;

function loadStored() {
  if (typeof sessionStorage === 'undefined') return {};
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

function saveStored(url, preview) {
  if (typeof sessionStorage === 'undefined') return;
  try {
    const map = loadStored();
    const keys = Object.keys(map);
    if (keys.length >= MAX_STORED) {
      delete map[keys[0]];
    }
    map[url] = { preview, at: Date.now() };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch (e) { /* quota */ }
}

/**
 * Fetch & cache Telegram-style OpenGraph link preview (favicon, site_name, title, description, image).
 */
export async function fetchLinkPreview(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!/^https?:\/\//i.test(url)) return null;

  if (MEMORY_CACHE.has(url)) {
    return MEMORY_CACHE.get(url);
  }

  const stored = loadStored()[url];
  if (stored && (Date.now() - Number(stored.at || 0)) < 3600_000) {
    MEMORY_CACHE.set(url, stored.preview || null);
    return stored.preview || null;
  }

  if (INFLIGHT.has(url)) {
    return INFLIGHT.get(url);
  }

  const promise = getLinkPreview(url)
    .then((res) => {
      const preview = res?.preview || null;
      if (preview) {
        MEMORY_CACHE.set(url, preview);
        saveStored(url, preview);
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

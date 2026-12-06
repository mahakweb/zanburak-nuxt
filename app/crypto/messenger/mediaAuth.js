/**
 * Authenticated blob fetch for private messenger media.
 */
import config from '@/store/config';
import { getAuthTokenSync } from '@/utils/authToken';

function getAuthToken() {
  return getAuthTokenSync();
}

function getXsrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

function resolveUrl(url) {
  const raw = String(url || '');
  if (/^https?:\/\//i.test(raw) || raw.startsWith('blob:') || raw.startsWith('data:')) return raw;
  const base = String(config.apiBaseUrl || '').replace(/\/$/, '');
  return `${base}/${raw.replace(/^\//, '')}`;
}

function usesApiCredentials(url) {
  try {
    const apiOrigin = new URL(config.apiBaseUrl, window.location.href).origin;
    return new URL(url, window.location.href).origin === apiOrigin;
  } catch {
    return false;
  }
}

export function isMessengerMediaProxyUrl(url) {
  return typeof url === 'string' && url.includes('/messenger/media/');
}

const PROTECTED_ASSET_RE = /\/messenger\/(?:stickers\/[^/]+\/image|wallpapers\/\d+\/(?:image|thumb)|conversations\/\d+\/image\/(?:avatar|cover)\/)/;
const protectedAssetBlobCache = new Map();
const protectedAssetInFlight = new Map();

export function isProtectedMessengerAssetUrl(url) {
  return typeof url === 'string' && PROTECTED_ASSET_RE.test(url);
}

export function getCachedProtectedAssetUrl(url) {
  if (!url) return '';
  return protectedAssetBlobCache.get(String(url)) || '';
}

export async function resolveProtectedAssetUrl(url) {
  const key = String(url || '');
  if (!key) return '';
  if (!isProtectedMessengerAssetUrl(key)) return key;
  if (protectedAssetBlobCache.has(key)) return protectedAssetBlobCache.get(key);
  if (protectedAssetInFlight.has(key)) return protectedAssetInFlight.get(key);

  const pending = fetchAuthenticatedBlob(key)
    .then((blob) => {
      if (!(blob instanceof Blob) || blob.size === 0) return '';
      const objectUrl = URL.createObjectURL(blob);
      protectedAssetBlobCache.set(key, objectUrl);
      return objectUrl;
    })
    .catch(() => '')
    .finally(() => {
      protectedAssetInFlight.delete(key);
    });

  protectedAssetInFlight.set(key, pending);
  return pending;
}

/**
 * Synchronously returns a renderable src (or cached blob: URL for protected assets).
 * If a protected asset is not yet cached, kicks off an authenticated fetch once
 * and invokes `onReady(url, blobUrl)` when available.
 */
export function resolveRenderableAssetUrl(url, onReady = null) {
  const raw = String(url || '');
  if (!raw) return '';
  if (!isProtectedMessengerAssetUrl(raw)) return raw;
  const cached = protectedAssetBlobCache.get(raw);
  if (cached) return cached;
  resolveProtectedAssetUrl(raw).then((blobUrl) => {
    if (blobUrl && typeof onReady === 'function') onReady(raw, blobUrl);
  });
  return '';
}

async function readResponseBlob(res, onProgress, signal = null, fallbackTotal = 0) {
  const total = Number(res.headers.get('content-length')) || Number(fallbackTotal) || 0;
  if (!res.body || !onProgress) {
    if (signal?.aborted) throw new DOMException('Download cancelled', 'AbortError');
    return res.blob();
  }
  const reader = res.body.getReader();
  const chunks = [];
  let received = 0;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    if (signal?.aborted) {
      try { await reader.cancel(); } catch (e) { /* noop */ }
      throw new DOMException('Download cancelled', 'AbortError');
    }
    // eslint-disable-next-line no-await-in-loop
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    if (total > 0) onProgress(Math.min(0.92, received / total));
    else onProgress(Math.min(0.85, received / (received + 256000)));
  }
  return new Blob(chunks);
}

/** Fetch a URL with the Authorization header attached, returning a raw Blob. */
export async function fetchAuthenticatedBlob(url, onProgress = null, options = {}) {
  const signal = options?.signal || (onProgress && typeof onProgress === 'object' ? onProgress.signal : null);
  const progressCb = typeof onProgress === 'function' ? onProgress : (options?.onProgress || null);
  const token = getAuthToken();
  const resolved = resolveUrl(url);
  if (resolved.startsWith('blob:')) {
    const res = await fetch(resolved, { signal });
    return res.blob();
  }
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const xsrfToken = getXsrfToken();
  if (xsrfToken) headers['X-XSRF-TOKEN'] = xsrfToken;
  const res = await fetch(resolved, {
    headers,
    credentials: usesApiCredentials(resolved) ? 'include' : 'omit',
    signal,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return readResponseBlob(res, progressCb, signal, options?.fallbackTotal || 0);
}

/**
 * Fetch media (optionally decrypt E2E) and return an object URL string.
 * Also attaches `.blob` / `.objectUrl` for callers that expect an object.
 * @param {object} [options]
 * @param {AbortSignal} [options.signal]
 */
export async function fetchAuthenticatedMedia(url, message = null, onProgress = null, options = {}) {
  const signal = options?.signal || null;
  if (signal?.aborted) throw new DOMException('Download cancelled', 'AbortError');
  if (onProgress) onProgress(0.02);
  let blob = await fetchAuthenticatedBlob(url, onProgress
    ? (r) => onProgress(Math.min(0.9, r))
    : null, { signal, fallbackTotal: Number(message?.meta?.size) || 0 });

  if (signal?.aborted) throw new DOMException('Download cancelled', 'AbortError');

  const mediaKey = message?._mediaKey || message?.meta?.media_key || null;
  const mediaIv = message?._mediaIv || message?.meta?.media_iv || null;
  if (message && (message.is_encrypted || message.meta?.encrypted) && message.meta?.encrypted !== false && mediaKey && mediaIv) {
    if (onProgress) onProgress(0.92);
    const { decryptFile } = await import('./e2e');
    blob = await decryptFile(
      blob,
      mediaKey,
      mediaIv,
      message.meta?.mime || 'application/octet-stream',
    );
  }

  if (signal?.aborted) throw new DOMException('Download cancelled', 'AbortError');
  if (onProgress) onProgress(1);
  const objectUrl = URL.createObjectURL(blob);
  // String primitive with extras — works as <img src> and as { objectUrl }.
  const result = Object.assign(String(objectUrl), { blob, objectUrl });
  return result;
}

export function mediaMessageUrl(messageId) {
  const base = String(config.apiBaseUrl || '').replace(/\/$/, '');
  return `${base}/messenger/media/${messageId}`;
}

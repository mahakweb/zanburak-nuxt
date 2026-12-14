import { defineEventHandler, getQuery, createError, setResponseHeader } from 'h3';

const ALLOWED_HOST_SUFFIXES = ['zanburak.ir', 'localhost', '127.0.0.1'];

function isAllowedAvatarUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    return ALLOWED_HOST_SUFFIXES.some((s) => host === s || host.endsWith(`.${s}`));
  } catch {
    return false;
  }
}

export default defineEventHandler(async (event) => {
  const q = getQuery(event);
  const rawUrl = String(q?.url || '').trim();
  if (!rawUrl || !isAllowedAvatarUrl(rawUrl)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid avatar URL' });
  }

  const res = await fetch(rawUrl);
  if (!res.ok) {
    throw createError({ statusCode: res.status, statusMessage: 'Failed to fetch avatar' });
  }

  const contentType = res.headers.get('content-type') || 'image/jpeg';
  if (!contentType.toLowerCase().startsWith('image/')) {
    throw createError({ statusCode: 415, statusMessage: 'Unsupported media type' });
  }

  const buf = Buffer.from(await res.arrayBuffer());
  setResponseHeader(event, 'Content-Type', contentType);
  setResponseHeader(event, 'Cache-Control', 'private, max-age=300');
  return buf;
});

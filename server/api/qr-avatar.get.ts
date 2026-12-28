import { defineEventHandler, getQuery, getHeader, createError, setResponseHeader } from 'h3';

const ALLOWED_HOST_SUFFIXES = ['zanburak.ir', 'localhost', '127.0.0.1'];

function isAllowedAvatarUrl(raw: string, reqHost?: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    if (reqHost && host === reqHost.split(':')[0].toLowerCase()) return true;
    return ALLOWED_HOST_SUFFIXES.some((s) => host === s || host.endsWith(`.${s}`));
  } catch {
    return false;
  }
}

export default defineEventHandler(async (event) => {
  const q = getQuery(event);
  const rawUrl = String(q?.url || '').trim();
  const reqHost = getHeader(event, 'host') || '';
  if (!rawUrl || !isAllowedAvatarUrl(rawUrl, reqHost)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid avatar URL' });
  }

  const forwardHeaders: Record<string, string> = {};
  const auth = getHeader(event, 'authorization');
  const cookie = getHeader(event, 'cookie');
  if (auth) forwardHeaders.authorization = auth;
  if (cookie) forwardHeaders.cookie = cookie;

  const res = await fetch(rawUrl, { headers: forwardHeaders });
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

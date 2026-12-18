/**
 * Detect URLs in message bodies and classify clicks (external / app / invite).
 */
import { messengerOrigin, parseJoinTarget } from './inviteLinks';

/**
 * Match http(s), www., app /messenger/join|@ paths, and bare domains
 * (e.g. example.com/path) when they appear alone or mixed with other text.
 */
const URL_PATTERN = /https?:\/\/[^\s<>"']+|www\.[^\s<>"']+|\/messenger\/(?:join\/[^\s<>"']+|@[^\s<>"']+)|@[a-zA-Z][a-zA-Z0-9_]{2,31}|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,24})(?::\d{2,5})?(?:[\/?#][^\s<>"']*)?/gi;

const TRAILING_PUNCT = /[.,;:!?،؛»"'…]+$/;

const NON_WEB_FILE_EXT = new Set([
  'jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif',
  'mp4', 'mov', 'avi', 'mkv', 'webm', 'mp3', 'ogg', 'wav', 'm4a', 'flac',
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'rtf',
  'zip', 'rar', '7z', 'tar', 'gz', 'apk', 'exe', 'dmg', 'iso',
  'js', 'mjs', 'cjs', 'ts', 'jsx', 'tsx', 'css', 'scss', 'html', 'json', 'xml', 'vue', 'php', 'py',
]);

/** Reject bare "words.with.dots" that are not plausible hosts (no TLD digits-only, etc.). */
const BARE_HOST_OK = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

function trimTrailingPunct(raw) {
  let s = String(raw || '').replace(TRAILING_PUNCT, '');
  // Strip unmatched trailing ')' / ']' unless balanced inside the URL (e.g. Wikipedia).
  while (s.endsWith(')')) {
    const opens = (s.match(/\(/g) || []).length;
    const closes = (s.match(/\)/g) || []).length;
    if (closes > opens) s = s.slice(0, -1).replace(TRAILING_PUNCT, '');
    else break;
  }
  while (s.endsWith(']')) {
    const opens = (s.match(/\[/g) || []).length;
    const closes = (s.match(/\]/g) || []).length;
    if (closes > opens) s = s.slice(0, -1).replace(TRAILING_PUNCT, '');
    else break;
  }
  return s;
}

function isPlausibleBareUrl(token) {
  const t = String(token || '');
  if (/^https?:\/\//i.test(t) || /^www\./i.test(t) || t.startsWith('/')) return true;
  const host = t.split('/')[0].split('?')[0].split('#')[0].split(':')[0];
  if (!BARE_HOST_OK.test(host)) return false;
  // Avoid false positives on bare filenames like photo.jpg or report.pdf when there is no path/query.
  if (!t.includes('/') && !t.includes('?') && !t.includes('#')) {
    const tld = host.split('.').pop()?.toLowerCase() || '';
    if (NON_WEB_FILE_EXT.has(tld)) return false;
  }
  return true;
}

/**
 * Normalize a matched token into an absolute or root-relative href.
 */
export function normalizeHref(token) {
  const t = trimTrailingPunct(String(token || '').trim());
  if (!t) return '';
  if (t.startsWith('/')) return t;
  if (/^www\./i.test(t)) return `https://${t}`;
  if (/^https?:\/\//i.test(t)) return t;
  // Bare domain / path → https
  if (isPlausibleBareUrl(t)) return `https://${t}`;
  return t;
}

/** True when body contains at least one detectable link. */
export function messageBodyHasLink(body) {
  const parts = linkifyMessageBody(body);
  return parts.some((p) => p?.type === 'link' && p.href);
}

/**
 * Persist a plaintext `has_link` flag in message meta so shared-media can find
 * links even when the body is E2E ciphertext on the server.
 */
export function withLinkFlag(meta, body) {
  const base = (meta && typeof meta === 'object' && !Array.isArray(meta))
    ? { ...meta }
    : {};
  if (messageBodyHasLink(body)) {
    base.has_link = true;
  } else if ('has_link' in base) {
    delete base.has_link;
  }
  return Object.keys(base).length ? base : null;
}

/** First detectable normalized href in body (for link previews), or ''. */
export function extractFirstLink(body) {
  const parts = linkifyMessageBody(body);
  const hit = parts.find((p) => p?.type === 'link' && !p.isMention && p.href);
  return hit?.href || '';
}

/**
 * Split message body into [{ type: 'text', text } | { type: 'link', text, href }].
 */
export function linkifyMessageBody(body) {
  const text = body == null ? '' : String(body);
  if (!text) return [{ type: 'text', text: '' }];

  const parts = [];
  let last = 0;
  URL_PATTERN.lastIndex = 0;
  let m = URL_PATTERN.exec(text);
  while (m) {
    const full = m[0];
    const start = m.index;
    const prevChar = start > 0 ? text[start - 1] : '';
    if (full.startsWith('@')) {
      const isValidMentionStart = !prevChar || !/[a-zA-Z0-9_.+-]/.test(prevChar);
      if (start > last) {
        parts.push({ type: 'text', text: text.slice(last, start) });
      }
      if (isValidMentionStart) {
        parts.push({
          type: 'link',
          text: full,
          href: `/messenger/${full}`,
          isMention: true,
          username: full.slice(1),
        });
      } else {
        parts.push({ type: 'text', text: full });
      }
      last = start + full.length;
      m = URL_PATTERN.exec(text);
      continue;
    }
    // Do not linkify the domain part of an email address (e.g. user@example.com).
    const isEmailDomain = prevChar === '@' && !/^https?:\/\//i.test(full);
    const trimmed = trimTrailingPunct(full);
    const end = start + trimmed.length;
    if (start > last) {
      parts.push({ type: 'text', text: text.slice(last, start) });
    }
    if (!isEmailDomain && trimmed && isPlausibleBareUrl(trimmed)) {
      parts.push({ type: 'link', text: trimmed, href: normalizeHref(trimmed) });
    } else if (trimmed) {
      // Keep rejected bare tokens as plain text (false-positive domains).
      parts.push({ type: 'text', text: trimmed });
    }
    // Keep any stripped trailing punct as plain text.
    if (end < start + full.length) {
      parts.push({ type: 'text', text: text.slice(end, start + full.length) });
      last = start + full.length;
    } else {
      last = end;
    }
    m = URL_PATTERN.exec(text);
  }
  if (last < text.length) {
    parts.push({ type: 'text', text: text.slice(last) });
  }
  return parts.length ? parts : [{ type: 'text', text }];
}

/**
 * @returns {{ kind: 'external'|'internal'|'invite'|'community', href: string, value?: string }}
 */
export function classifyMessageHref(href) {
  const raw = String(href || '').trim();
  if (!raw) return { kind: 'external', href: raw };

  const origin = messengerOrigin();
  let url;
  try {
    if (raw.startsWith('/')) {
      url = new URL(raw, origin || 'https://local.invalid');
    } else {
      url = new URL(raw);
    }
  } catch (e) {
    return { kind: 'external', href: raw };
  }

  const sameOrigin = !origin || url.origin === origin
    || (raw.startsWith('/') && !/^https?:/i.test(raw));

  if (sameOrigin) {
    const join = parseJoinTarget(url.href);
    if (join?.kind === 'invite') {
      return { kind: 'invite', href: url.pathname + url.search, value: join.value };
    }
    if (join?.kind === 'username') {
      return { kind: 'community', href: url.pathname + url.search, value: join.value };
    }
    return {
      kind: 'internal',
      href: `${url.pathname}${url.search}${url.hash}` || '/',
    };
  }

  return { kind: 'external', href: url.href };
}

/**
 * Extract unique lowercase @usernames mentioned in a message body.
 */
export function extractMentionUsernames(body) {
  const text = String(body ?? '');
  if (!text || !text.includes('@')) return [];
  const out = [];
  const seen = new Set();
  const re = /@[a-zA-Z][a-zA-Z0-9_]{2,31}/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const prev = m.index > 0 ? text[m.index - 1] : '';
    if (prev && /[a-zA-Z0-9_.+-]/.test(prev)) continue;
    const uname = m[0].slice(1).toLowerCase();
    if (!seen.has(uname)) {
      seen.add(uname);
      out.push(uname);
    }
  }
  return out;
}

/**
 * True when `body` contains a valid @username mention of `username`.
 */
export function bodyMentionsUsername(body, username) {
  const target = String(username || '').trim().replace(/^@/, '').toLowerCase();
  if (!target) return false;
  return extractMentionUsernames(body).includes(target);
}

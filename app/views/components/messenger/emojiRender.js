/**
 * Cross-platform Apple / Telegram-style emoji image helper.
 * Uses local PNG assets served from /messenger/emojis/ (zero external CDN).
 */

const LOCAL_EMOJI_BASE = '/messenger/emojis';

export function emojiToHexCodepoints(emoji, { stripFe0f = false } = {}) {
  if (!emoji) return '';
  const str = String(emoji);
  const cps = [];
  for (const ch of str) {
    const cp = ch.codePointAt(0);
    if (cp == null) continue;
    if (stripFe0f && cp === 0xfe0f) continue;
    cps.push(cp.toString(16));
  }
  return cps.join('-');
}

export function emojiImgUrl(emoji) {
  const hex = emojiToHexCodepoints(emoji);
  if (!hex) return '';
  return `${LOCAL_EMOJI_BASE}/${hex}.png`;
}

export function onEmojiImgError(event, emoji) {
  const img = event?.target;
  if (!img || !img.parentNode) return;
  const raw = String(emoji || img.alt || '');
  const tried = img.dataset.emojiRetry || '';

  if (!tried && raw.includes('\uFE0F')) {
    const stripped = emojiToHexCodepoints(raw, { stripFe0f: true });
    if (stripped) {
      img.dataset.emojiRetry = 'stripped';
      img.src = `${LOCAL_EMOJI_BASE}/${stripped}.png`;
      return;
    }
  }
  if (tried !== 'fe0f' && !raw.includes('\uFE0F')) {
    const firstCp = raw.codePointAt(0) || 0;
    if (firstCp > 0 && firstCp < 0x10000) {
      const withFe0f = emojiToHexCodepoints(`${raw}\uFE0F`);
      if (withFe0f) {
        img.dataset.emojiRetry = 'fe0f';
        img.src = `${LOCAL_EMOJI_BASE}/${withFe0f}.png`;
        return;
      }
    }
  }
  const fallback = document.createTextNode(raw);
  img.replaceWith(fallback);
}

const EMOJI_SEQ_RE = /(?:\p{Regional_Indicator}{2}|\p{Emoji_Presentation}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})(?:\uFE0F|\p{Emoji_Modifier})?)*|\p{Extended_Pictographic}\uFE0F(?:\u200D(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})(?:\uFE0F|\p{Emoji_Modifier})?)*|[0-9#*]\uFE0F?\u20E3)/gu;

export function splitEmojiSegments(text) {
  const str = String(text ?? '');
  if (!str) return [];
  const out = [];
  let last = 0;
  EMOJI_SEQ_RE.lastIndex = 0;
  let m;
  // eslint-disable-next-line no-cond-assign
  while ((m = EMOJI_SEQ_RE.exec(str)) !== null) {
    if (m.index > last) {
      out.push({ emoji: false, text: str.slice(last, m.index) });
    }
    out.push({ emoji: true, text: m[0] });
    last = m.index + m[0].length;
  }
  if (last < str.length) {
    out.push({ emoji: false, text: str.slice(last) });
  }
  return out.length ? out : [{ emoji: false, text: str }];
}

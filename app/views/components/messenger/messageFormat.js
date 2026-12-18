/**
 * Lightweight Telegram-like message formatting.
 *
 * Manual markers (also applied via composer format menu):
 *   ```lang\ncode\n```   `inline code`
 *   **bold**   *italic*   __underline__   ^^superscript^^   ,,subscript,,
 */

import { linkifyMessageBody, normalizeHref } from './messageLinks';

export const FORMAT_KINDS = {
  bold: { open: '**', close: '**' },
  italic: { open: '*', close: '*' },
  underline: { open: '__', close: '__' },
  superscript: { open: '^^', close: '^^' },
  subscript: { open: ',,', close: ',,' },
  mono: { open: '`', close: '`' },
  code: { open: '```\n', close: '\n```' },
  quote: { open: '>>', close: '<<' },
};

/** Longest markers first so ``` wins over ` and ** wins over *. */
const PARSE_RULES = [
  { kind: 'codeblock', open: '```', close: '```', raw: true },
  { kind: 'quote', open: '>>', close: '<<' },
  { kind: 'bold', open: '**', close: '**' },
  { kind: 'underline', open: '__', close: '__' },
  { kind: 'superscript', open: '^^', close: '^^' },
  { kind: 'subscript', open: ',,', close: ',,' },
  { kind: 'mono', open: '`', close: '`', raw: true },
  { kind: 'italic', open: '*', close: '*' },
];

/**
 * Wrap (or unwrap) the selected range with a format marker.
 * Empty selection inserts open+close and places the caret between them.
 */
export function applyFormatMarker(text, start, end, kind) {
  const marker = FORMAT_KINDS[kind];
  if (!marker) {
    return { text, start, end };
  }
  const { open, close } = marker;
  const value = String(text ?? '');
  const s = Math.max(0, Math.min(start, end));
  const e = Math.max(0, Math.max(start, end));
  const selected = value.slice(s, e);

  // Selection already includes markers → unwrap.
  if (
    selected.length >= open.length + close.length
    && selected.startsWith(open)
    && selected.endsWith(close)
  ) {
    const inner = selected.slice(open.length, selected.length - close.length);
    return {
      text: value.slice(0, s) + inner + value.slice(e),
      start: s,
      end: s + inner.length,
    };
  }

  // Markers sit just outside the selection → unwrap.
  const before = value.slice(Math.max(0, s - open.length), s);
  const after = value.slice(e, e + close.length);
  if (before === open && after === close) {
    return {
      text: value.slice(0, s - open.length) + selected + value.slice(e + close.length),
      start: s - open.length,
      end: s - open.length + selected.length,
    };
  }

  const wrapped = `${open}${selected}${close}`;
  const next = value.slice(0, s) + wrapped + value.slice(e);
  if (!selected) {
    const caret = s + open.length;
    return { text: next, start: caret, end: caret };
  }
  return { text: next, start: s, end: s + wrapped.length };
}

/**
 * Strip formatting markers for previews / plain clipboard copies of styled text.
 */
export function stripFormatMarkers(body) {
  return flattenLeaves(parseFormats(String(body ?? '')))
    .map((n) => n.text)
    .join('');
}

function splitCodeBlockLang(raw) {
  const str = String(raw ?? '');
  const nl = str.indexOf('\n');
  if (nl !== -1) {
    const first = str.slice(0, nl).trim();
    if (/^[a-zA-Z0-9_+#.-]{1,18}$/.test(first)) {
      const rest = str.slice(nl + 1).replace(/\n$/, '');
      return { lang: first, code: rest };
    }
  }
  return {
    lang: '',
    code: str.replace(/^\n/, '').replace(/\n$/, ''),
  };
}

/**
 * Parse body into render parts: text / link / code / codeblock with optional style flags.
 * @returns {Array<{ type: 'text'|'link'|'code'|'codeblock', text: string, href?: string, lang?: string, styles: string[] }>}
 */
export function formatMessageBody(body) {
  const leaves = flattenLeaves(parseFormats(String(body ?? '')));
  const parts = [];
  let quoteAcc = null;

  const flushQuote = () => {
    if (!quoteAcc) return;
    const text = quoteAcc.parts.map((p) => p.text).join('');
    parts.push({ type: 'quote', text, parts: quoteAcc.parts, styles: [] });
    quoteAcc = null;
  };

  for (const leaf of leaves) {
    if (leaf.rawKind === 'codeblock') {
      flushQuote();
      const { lang, code } = splitCodeBlockLang(leaf.text);
      parts.push({
        type: 'codeblock',
        text: code,
        lang,
        styles: [],
      });
      continue;
    }
    if (leaf.rawKind === 'mono') {
      const target = (leaf.styles || []).includes('quote')
        ? (quoteAcc || (quoteAcc = { parts: [] })).parts
        : (flushQuote(), parts);
      target.push({
        type: 'code',
        text: leaf.text,
        styles: [],
      });
      continue;
    }

    const isQuote = Array.isArray(leaf.styles) && leaf.styles.includes('quote');
    const cleanStyles = isQuote ? leaf.styles.filter((s) => s !== 'quote') : leaf.styles.slice();
    const target = isQuote
      ? (quoteAcc || (quoteAcc = { parts: [] })).parts
      : (flushQuote(), parts);

    const linked = linkifyMessageBody(leaf.text);
    for (const chunk of linked) {
      if (!chunk.text && chunk.type === 'text') continue;
      if (chunk.type === 'link') {
        target.push({
          type: 'link',
          text: chunk.text,
          href: chunk.href || normalizeHref(chunk.text),
          isMention: !!chunk.isMention,
          username: chunk.username || '',
          styles: cleanStyles.slice(),
        });
      } else {
        target.push({
          type: 'text',
          text: chunk.text,
          styles: cleanStyles.slice(),
        });
      }
    }
  }
  flushQuote();

  return parts.length ? parts : [{ type: 'text', text: '', styles: [] }];
}

function parseFormats(text, depth = 0) {
  if (!text) return [{ type: 'text', text: '', styles: [] }];
  if (depth > 12) return [{ type: 'text', text, styles: [] }];

  let earliest = null;
  for (const rule of PARSE_RULES) {
    const idx = text.indexOf(rule.open);
    if (idx === -1) continue;
    if (!earliest || idx < earliest.idx || (idx === earliest.idx && rule.open.length > earliest.rule.open.length)) {
      earliest = { idx, rule };
    }
  }

  if (!earliest) {
    return [{ type: 'text', text, styles: [] }];
  }

  const { idx, rule } = earliest;
  const closeIdx = text.indexOf(rule.close, idx + rule.open.length);
  if (closeIdx === -1) {
    // Unmatched opener — treat opener char(s) as literal and continue after.
    const before = text.slice(0, idx + rule.open.length);
    const rest = parseFormats(text.slice(idx + rule.open.length), depth + 1);
    return [{ type: 'text', text: before, styles: [] }, ...rest];
  }

  const before = text.slice(0, idx);
  const inner = text.slice(idx + rule.open.length, closeIdx);
  const after = text.slice(closeIdx + rule.close.length);

  const nodes = [];
  if (before) nodes.push({ type: 'text', text: before, styles: [] });

  if (rule.raw) {
    nodes.push({
      type: 'text',
      text: inner,
      styles: [],
      rawKind: rule.kind,
    });
  } else {
    const innerNodes = parseFormats(inner, depth + 1).map((n) => ({
      ...n,
      styles: n.styles.includes(rule.kind) ? n.styles : [...n.styles, rule.kind],
    }));
    nodes.push(...innerNodes);
  }

  if (after) nodes.push(...parseFormats(after, depth + 1));
  return nodes;
}

function flattenLeaves(nodes) {
  const out = [];
  for (const n of nodes) {
    if (!n) continue;
    if (n.type === 'text') {
      out.push({ text: n.text, styles: n.styles || [], rawKind: n.rawKind || null });
    }
  }
  return out.length ? out : [{ text: '', styles: [], rawKind: null }];
}

const CODE_TOKEN_RE = /\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|\/\/[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|<\/?[a-zA-Z][\w:-]*|\b(?:const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|import|export|from|default|async|await|try|catch|finally|throw|new|class|extends|super|this|typeof|instanceof|in|of|def|elif|lambda|yield|pass|with|as|public|private|protected|static|final|void|int|string|bool|boolean|float|echo|use|namespace|true|false|null|undefined|None|True|False)\b|\b\d+(?:\.\d+)?\b|[@:][\w.-]+(?==)|[a-zA-Z_][\w-]*(?==)|[{}()[\]<>]+/g;

/**
 * Ultra-lightweight single-pass syntax tokenizer for chat code blocks (zero deps, <0.1ms).
 * @returns {Array<{ kind: 'plain'|'comment'|'string'|'keyword'|'tag'|'attr'|'number'|'punct', text: string }>}
 */
export function tokenizeCodeSnippet(code) {
  const src = String(code ?? '');
  if (!src) return [];
  const tokens = [];
  let last = 0;
  CODE_TOKEN_RE.lastIndex = 0;
  let m;
  while ((m = CODE_TOKEN_RE.exec(src)) !== null) {
    if (m.index > last) {
      tokens.push({ kind: 'plain', text: src.slice(last, m.index) });
    }
    const val = m[0];
    let kind = 'plain';
    if (val.startsWith('//') || val.startsWith('/*') || val.startsWith('<!--') || val.startsWith('#')) {
      kind = 'comment';
    } else if (val.startsWith('"') || val.startsWith("'") || val.startsWith('`')) {
      kind = 'string';
    } else if (val.startsWith('<')) {
      kind = 'tag';
    } else if (/^\d/.test(val)) {
      kind = 'number';
    } else if (/^[{}()[\]<>]+$/.test(val)) {
      kind = 'punct';
    } else if (src[m.index + val.length] === '=') {
      kind = 'attr';
    } else {
      kind = 'keyword';
    }
    tokens.push({ kind, text: val });
    last = m.index + val.length;
  }
  if (last < src.length) {
    tokens.push({ kind: 'plain', text: src.slice(last) });
  }
  return tokens;
}

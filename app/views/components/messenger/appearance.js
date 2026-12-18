// Messenger UI fonts: per-slot preferences applied via CSS variables on the shell.
import { THEME_WALLPAPER_PRESETS } from './wallpaper';

/**
 * Text-only stacks — never include color-emoji faces (Apple/Segoe/Noto Color Emoji).
 * Real emoji still render via the OS; picker / big-emoji nodes set emoji fonts locally.
 * The user's face comes first. MsgUiDigits only fills digits that face does not have.
 */
const DIGIT_FACE = "'MsgUiDigits'";
/** Chosen face first so its own digits win; MsgUiDigits only fills missing ASCII. */
const TEXT_TAIL = `${DIGIT_FACE}, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`;

const SYSTEM_FAMILY = `system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, ${DIGIT_FACE}, sans-serif`;

export const FONTS = [
  { id: 'system', label: 'System', family: SYSTEM_FAMILY, faNum: false },
  { id: 'YekanBakh', label: 'یکان بخ', family: `'YekanBakh', ${TEXT_TAIL}`, faNum: true },
  { id: 'Anjoman', label: 'انجمن', family: `'Anjoman', ${TEXT_TAIL}`, faNum: true },
];

const FONT_BY_ID = Object.fromEntries(FONTS.map((f) => [f.id, f]));
const FANUM_IDS = new Set(FONTS.filter((f) => f.faNum).map((f) => f.id));
const FA_DIGIT_MAP = '۰۱۲۳۴۵۶۷۸۹';

/** Legacy single-font key — still honored as the message-body default. */
const LS_KEY = 'messenger_font';
const LS_SLOTS_KEY = 'messenger_font_slots';
const LS_CUSTOM_KEY = 'messenger_font_custom';
const LS_SLOTS_REV_KEY = 'messenger_font_slots_rev';
const SLOTS_REV = 5;

/**
 * Slots the user can set independently.
 * `group` drives section headers in the Fonts settings screen.
 */
export const FONT_SLOTS = [
  // Chat content
  { id: 'message', labelKey: 'messenger.fontSlotMessage', group: 'chat' },
  { id: 'composer', labelKey: 'messenger.fontSlotComposer', group: 'chat' },
  { id: 'meta', labelKey: 'messenger.fontSlotMeta', group: 'chat' },
  { id: 'date', labelKey: 'messenger.fontSlotDate', group: 'chat' },
  { id: 'header', labelKey: 'messenger.fontSlotHeader', group: 'chat' },
  // Menus & overlays
  { id: 'menu', labelKey: 'messenger.fontSlotMenu', group: 'menus' },
  { id: 'settings', labelKey: 'messenger.fontSlotSettings', group: 'menus' },
  // Lists & chrome
  { id: 'sidebar', labelKey: 'messenger.fontSlotSidebar', group: 'chrome' },
  { id: 'search', labelKey: 'messenger.fontSlotSearch', group: 'chrome' },
  { id: 'profile', labelKey: 'messenger.fontSlotProfile', group: 'chrome' },
  { id: 'ui', labelKey: 'messenger.fontSlotUi', group: 'chrome' },
];

export const FONT_SLOT_GROUPS = [
  { id: 'chat', labelKey: 'messenger.fontGroupChat' },
  { id: 'menus', labelKey: 'messenger.fontGroupMenus' },
  { id: 'chrome', labelKey: 'messenger.fontGroupChrome' },
];

export function isRtlDirection(dir) {
  const v = dir != null && dir !== ''
    ? String(dir)
    : (() => {
      try {
        if (typeof document !== 'undefined' && document.documentElement?.dir) {
          return document.documentElement.dir;
        }
        return localStorage.getItem('direction') || 'rtl';
      } catch (e) {
        return 'rtl';
      }
    })();
  return v.toLowerCase() === 'rtl';
}

/** RTL → YekanBakh, LTR → system UI. */
export function defaultFontId(dir) {
  return isRtlDirection(dir) ? 'YekanBakh' : 'system';
}

export function defaultSlots(dir) {
  const id = defaultFontId(dir);
  return Object.fromEntries(FONT_SLOTS.map((s) => [s.id, id]));
}

export const DEFAULT_FONT = 'YekanBakh';

export function fontFamily(id) {
  return (FONT_BY_ID[id] || FONT_BY_ID[defaultFontId()]).family;
}

export function isFaNumFont(id) {
  return FANUM_IDS.has(id);
}

export function getFontSlot(slotId) {
  return FONT_SLOTS.find((s) => s.id === slotId) || null;
}

export function isFontCustom() {
  try {
    return localStorage.getItem(LS_CUSTOM_KEY) === '1';
  } catch (e) {
    return false;
  }
}

function setCustomFlag(on) {
  try {
    localStorage.setItem(LS_CUSTOM_KEY, on ? '1' : '0');
  } catch (e) { /* noop */ }
}

function allSlotsEqual(slots, fontId) {
  return FONT_SLOTS.every((s) => slots[s.id] === fontId);
}

/** Legacy all-YekanBakh (old hardcoded default) is not a manual choice. */
function inferCustomFromSlots(slots) {
  if (allSlotsEqual(slots, 'YekanBakh')) return false;
  if (allSlotsEqual(slots, defaultFontId())) return false;
  return FONT_SLOTS.some((s) => slots[s.id] && slots[s.id] !== defaultFontId());
}

function normalizeSlotMap(raw, dir) {
  const out = defaultSlots(dir);
  if (!raw || typeof raw !== 'object') return out;
  FONT_SLOTS.forEach((s) => {
    const v = raw[s.id];
    if (v && FONT_BY_ID[v]) out[s.id] = v;
  });
  return out;
}

function persistSlots(slots, { custom } = {}) {
  try {
    localStorage.setItem(LS_SLOTS_KEY, JSON.stringify(slots));
    localStorage.setItem(LS_KEY, slots.message);
    localStorage.setItem(LS_SLOTS_REV_KEY, String(SLOTS_REV));
    if (custom != null) setCustomFlag(custom);
  } catch (e) { /* noop */ }
  return slots;
}

/** @returns {string} legacy single id (message slot) */
export function loadFont() {
  try {
    const slots = loadFontSlots();
    if (slots.message && FONT_BY_ID[slots.message]) return slots.message;
    const v = localStorage.getItem(LS_KEY);
    if (v && FONT_BY_ID[v]) return v;
  } catch (e) { /* noop */ }
  return defaultFontId();
}

export function saveFont(id) {
  if (!FONT_BY_ID[id]) return;
  try {
    localStorage.setItem(LS_KEY, id);
  } catch (e) { /* noop */ }
  const slots = {};
  FONT_SLOTS.forEach((s) => { slots[s.id] = id; });
  persistSlots(normalizeSlotMap(slots), { custom: true });
}

export function loadFontSlots() {
  try {
    const custom = localStorage.getItem(LS_CUSTOM_KEY);
    const raw = localStorage.getItem(LS_SLOTS_KEY);

    if (custom === '1' && raw) {
      return normalizeSlotMap(JSON.parse(raw));
    }

    if (custom === '0') {
      const defs = defaultSlots();
      persistSlots(defs, { custom: false });
      return defs;
    }

    // First run after this revision: decide whether stored slots were a manual pick.
    if (raw) {
      const parsed = normalizeSlotMap(JSON.parse(raw));
      if (inferCustomFromSlots(parsed)) {
        persistSlots(parsed, { custom: true });
        return parsed;
      }
    } else {
      const legacy = localStorage.getItem(LS_KEY);
      if (legacy && FONT_BY_ID[legacy] && legacy !== 'YekanBakh' && legacy !== defaultFontId()) {
        const mapped = {};
        FONT_SLOTS.forEach((s) => { mapped[s.id] = legacy; });
        const next = normalizeSlotMap(mapped);
        persistSlots(next, { custom: true });
        return next;
      }
    }
  } catch (e) { /* noop */ }
  const defs = defaultSlots();
  persistSlots(defs, { custom: false });
  return defs;
}

export function saveFontSlots(slots, { custom = true } = {}) {
  return persistSlots(normalizeSlotMap(slots), { custom });
}

export function saveFontSlot(slotId, fontId) {
  const slots = loadFontSlots();
  if (!FONT_SLOTS.some((s) => s.id === slotId) || !FONT_BY_ID[fontId]) return slots;
  slots[slotId] = fontId;
  return saveFontSlots(slots, { custom: true });
}

/** Clear manual picks and restore RTL=YekanBakh / LTR=system for every slot. */
export function resetFontSlots(dir) {
  return persistSlots(defaultSlots(dir), { custom: false });
}

/** If the user has not picked fonts, re-apply direction defaults. */
export function applyDirectionFontDefaults(dir) {
  if (isFontCustom()) return loadFontSlots();
  return resetFontSlots(dir);
}

/**
 * Strip keycap / emoji-digit sequences back to plain ASCII digits,
 * then map to Persian digits for FaNum UI (or always in RTL).
 */
export function sanitizePlainDigits(text) {
  return String(text ?? '')
    // 1️⃣ → 1  (digit + optional VS16 + combining keycap)
    .replace(/([0-9])\uFE0F?\u20E3/g, '$1')
    // orphan variation selectors on digits
    .replace(/([0-9\u06F0-\u06F9])[\uFE0E\uFE0F]/g, '$1');
}

/**
 * Map ASCII 0-9 onto Persian digits so FaNum faces (YekanBakh / Anjoman)
 * own the glyphs as normal text — never color-emoji keycaps.
 * @param {string|number|null|undefined} text
 * @param {string|null} fontIdOrSlot font id, or a FONT_SLOTS id (message/meta/…)
 */
export function shapeUiDigits(text, fontIdOrSlot = null) {
  let s = sanitizePlainDigits(text);
  let id = fontIdOrSlot;
  if (id && !FONT_BY_ID[id] && FONT_SLOTS.some((slot) => slot.id === id)) {
    id = loadFontSlots()[id];
  }
  if (!id || !FONT_BY_ID[id]) {
    id = loadFontSlots().meta || defaultFontId();
  }
  // Always reshape in RTL messenger UI so digits never stay as emoji-prone ASCII.
  const useFa = FANUM_IDS.has(id) || isRtlDirection();
  if (!useFa) return s;
  return s.replace(/[0-9]/g, (ch) => FA_DIGIT_MAP[ch.charCodeAt(0) - 48] || ch);
}

/** CSS custom properties for the messenger shell. */
export const ACCENT_PRESETS = [
  { id: 'blue', color: '#3390ec' },
  { id: 'sky', color: '#0ea5e9' },
  { id: 'cyan', color: '#38bdf8' },
  { id: 'teal', color: '#14b8a6' },
  { id: 'emerald', color: '#10b981' },
  { id: 'green', color: '#4fae4e' },
  { id: 'indigo', color: '#6366f1' },
  { id: 'purple', color: '#8b6fe8' },
  { id: 'violet', color: '#a855f7' },
  { id: 'pink', color: '#e05a9a' },
  { id: 'rose', color: '#f43f5e' },
  { id: 'red', color: '#d9534f' },
  { id: 'coral', color: '#ff6b6b' },
  { id: 'orange', color: '#e68a3e' },
  { id: 'amber', color: '#f59e0b' },
  { id: 'gold', color: '#eab308' },
  { id: 'slate', color: '#607d8b' },
];

export const DEFAULT_ACCENT_COLOR = '#3390ec';
export const DEFAULT_BUBBLE_RADIUS = 16;
export const DEFAULT_MESSAGE_FONT_SIZE = 15;
export const DEFAULT_BUBBLE_OUT = '#eeffde';
export const DEFAULT_BUBBLE_OUT_DARK = '#3e6b41';
export const DEFAULT_BUBBLE_IN = '#ffffff';
export const DEFAULT_BUBBLE_IN_DARK = '#1e2c3a';
const LS_APPEARANCE_KEY = 'messenger_chat_appearance';

export function loadChatAppearance() {
  try {
    const raw = localStorage.getItem(LS_APPEARANCE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      const r = Number(p?.bubbleRadius);
      const fs = Number(p?.messageFontSize);
      return {
        accentColor: typeof p?.accentColor === 'string' && p.accentColor ? p.accentColor : DEFAULT_ACCENT_COLOR,
        bubbleOut: typeof p?.bubbleOut === 'string' && p.bubbleOut ? p.bubbleOut : DEFAULT_BUBBLE_OUT,
        bubbleOutDark: typeof p?.bubbleOutDark === 'string' && p.bubbleOutDark ? p.bubbleOutDark : DEFAULT_BUBBLE_OUT_DARK,
        bubbleIn: typeof p?.bubbleIn === 'string' && p.bubbleIn ? p.bubbleIn : DEFAULT_BUBBLE_IN,
        bubbleInDark: typeof p?.bubbleInDark === 'string' && p.bubbleInDark ? p.bubbleInDark : DEFAULT_BUBBLE_IN_DARK,
        bubbleRadius: Number.isFinite(r) ? Math.max(4, Math.min(22, r)) : DEFAULT_BUBBLE_RADIUS,
        messageFontSize: Number.isFinite(fs) ? Math.max(12, Math.min(20, fs)) : DEFAULT_MESSAGE_FONT_SIZE,
        largeEmoji: p?.largeEmoji !== undefined ? !!p.largeEmoji : true,
      };
    }
  } catch (e) { /* noop */ }
  return {
    accentColor: DEFAULT_ACCENT_COLOR,
    bubbleOut: DEFAULT_BUBBLE_OUT,
    bubbleOutDark: DEFAULT_BUBBLE_OUT_DARK,
    bubbleIn: DEFAULT_BUBBLE_IN,
    bubbleInDark: DEFAULT_BUBBLE_IN_DARK,
    bubbleRadius: DEFAULT_BUBBLE_RADIUS,
    messageFontSize: DEFAULT_MESSAGE_FONT_SIZE,
    largeEmoji: true,
  };
}

function parseHexRgb(hex) {
  if (typeof hex !== 'string') return [51, 144, 236];
  let h = hex.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return [51, 144, 236];
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function rgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function mixRgb(a, b, weightB) {
  return [
    a[0] + (b[0] - a[0]) * weightB,
    a[1] + (b[1] - a[1]) * weightB,
    a[2] + (b[2] - a[2]) * weightB,
  ];
}

function relativeLuminance([r, g, b]) {
  const toLin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

export function applyChatAppearanceCss(cfg = null) {
  const cur = cfg || loadChatAppearance();
  if (typeof document !== 'undefined' && document.documentElement?.style) {
    const s = document.documentElement.style;
    const accent = cur.accentColor || DEFAULT_ACCENT_COLOR;
    const rgb = parseHexRgb(accent);
    const hover = rgbToHex(...mixRgb(rgb, [255, 255, 255], 0.16));
    const active = rgbToHex(...mixRgb(rgb, [0, 0, 0], 0.14));
    const darkFg = rgbToHex(...mixRgb(rgb, [255, 255, 255], 0.34));
    const outFg = rgbToHex(...mixRgb(rgb, [0, 0, 0], 0.14));
    const outFgDark = rgbToHex(...mixRgb(rgb, [255, 255, 255], 0.42));
    const onAccent = relativeLuminance(rgb) > 0.6 ? '#0f172a' : '#ffffff';

    s.setProperty('--tg-accent', accent);
    s.setProperty('--tg-blue', accent);
    s.setProperty('--tg-blue-rgb', `${rgb[0]}, ${rgb[1]}, ${rgb[2]}`);
    s.setProperty('--tg-blue-hover', hover);
    s.setProperty('--tg-blue-active', active);
    s.setProperty('--tg-blue-dark', darkFg);
    s.setProperty('--tg-blue-out-fg', outFg);
    s.setProperty('--tg-blue-out-fg-dark', outFgDark);
    s.setProperty('--tg-on-accent', onAccent);
    s.setProperty('--tg-bubble-out', cur.bubbleOut || DEFAULT_BUBBLE_OUT);
    s.setProperty('--tg-bubble-out-dark', cur.bubbleOutDark || DEFAULT_BUBBLE_OUT_DARK);
    s.setProperty('--tg-bubble-in', cur.bubbleIn || DEFAULT_BUBBLE_IN);
    s.setProperty('--tg-bubble-in-dark', cur.bubbleInDark || DEFAULT_BUBBLE_IN_DARK);
    s.setProperty('--msg-bubble-radius', `${cur.bubbleRadius ?? DEFAULT_BUBBLE_RADIUS}px`);
    s.setProperty('--msg-font-size', `${cur.messageFontSize ?? DEFAULT_MESSAGE_FONT_SIZE}px`);
  }
  return cur;
}

export function saveChatAppearance(patch) {
  const next = { ...loadChatAppearance(), ...(patch || {}) };
  next.bubbleRadius = Math.max(4, Math.min(22, Number(next.bubbleRadius) || DEFAULT_BUBBLE_RADIUS));
  next.messageFontSize = Math.max(12, Math.min(20, Number(next.messageFontSize) || DEFAULT_MESSAGE_FONT_SIZE));
  next.largeEmoji = next.largeEmoji !== undefined ? !!next.largeEmoji : true;
  if (!next.accentColor) next.accentColor = DEFAULT_ACCENT_COLOR;
  if (patch?.accentColor && !patch?.bubbleOut) {
    next.bubbleOut = `color-mix(in srgb, ${next.accentColor} 18%, #ffffff)`;
    next.bubbleOutDark = `color-mix(in srgb, ${next.accentColor} 42%, #111827)`;
  }
  if (patch?.accentColor && !patch?.bubbleIn) {
    next.bubbleIn = DEFAULT_BUBBLE_IN;
    next.bubbleInDark = DEFAULT_BUBBLE_IN_DARK;
  }
  try {
    localStorage.setItem(LS_APPEARANCE_KEY, JSON.stringify(next));
  } catch (e) { /* noop */ }
  const applied = applyChatAppearanceCss(next);
  if (typeof window !== 'undefined') {
    try { window.dispatchEvent(new Event('messenger-appearance-change')); } catch (e) { /* noop */ }
  }
  return applied;
}

function buildChatThemeEntry(id, uiSpec) {
  const wp = THEME_WALLPAPER_PRESETS[id];
  const light = wp?.light || {};
  const dark = wp?.dark || {};
  return {
    id,
    label: uiSpec.label,
    accentColor: uiSpec.accentColor,
    bubbleOut: uiSpec.bubbleOut,
    bubbleOutDark: uiSpec.bubbleOutDark,
    bubbleIn: uiSpec.bubbleIn,
    bubbleInDark: uiSpec.bubbleInDark,
    bubbleRadius: uiSpec.bubbleRadius,
    wpTheme: id,
    wpColor: id === 'night' ? (dark.color || '#03050a') : (light.color || '#89c79b'),
    wpGlow: id === 'night' ? (dark.glow || '#356eaa') : (light.glow || '#eaf4c2'),
    wpIntensity: id === 'night' ? (dark.intensity ?? 45) : (light.intensity ?? 42),
    wpLight: (id === 'night' ? dark.light : light.light) || 'blobs',
    wpRotation: id === 'night' ? (dark.rotation ?? 138) : (light.rotation ?? 18),
  };
}

export const TELEGRAM_CHAT_THEMES = [
  buildChatThemeEntry('classic', { label: 'کلاسیک', accentColor: '#4fae4e', bubbleOut: '#eeffde', bubbleOutDark: '#3e6b41', bubbleIn: '#ffffff', bubbleInDark: '#1e2c3a', bubbleRadius: 16 }),
  buildChatThemeEntry('day', { label: 'آبی روز', accentColor: '#3390ec', bubbleOut: '#dbeafe', bubbleOutDark: '#1e3a5f', bubbleIn: '#f8fbff', bubbleInDark: '#182536', bubbleRadius: 16 }),
  buildChatThemeEntry('purple', { label: 'بنفش', accentColor: '#8b6fe8', bubbleOut: '#ede9fe', bubbleOutDark: '#4c1d95', bubbleIn: '#faf8ff', bubbleInDark: '#231b38', bubbleRadius: 18 }),
  buildChatThemeEntry('gold', { label: 'طلایی', accentColor: '#e68a3e', bubbleOut: '#fef3c7', bubbleOutDark: '#78350f', bubbleIn: '#fffdf7', bubbleInDark: '#292018', bubbleRadius: 14 }),
  buildChatThemeEntry('rose', { label: 'صورتی', accentColor: '#e05a9a', bubbleOut: '#fce7f3', bubbleOutDark: '#831843', bubbleIn: '#fff9fc', bubbleInDark: '#2a1824', bubbleRadius: 18 }),
  buildChatThemeEntry('night', { label: 'شب تیره', accentColor: '#3390ec', bubbleOut: '#2b5278', bubbleOutDark: '#2b5278', bubbleIn: '#182533', bubbleInDark: '#182533', bubbleRadius: 16 }),
];

export function fontSlotStyle(slotsArg = null) {
  const slots = normalizeSlotMap(slotsArg || loadFontSlots());
  applyChatAppearanceCss();
  return {
    '--msg-font-ui': fontFamily(slots.ui),
    '--msg-font-message': fontFamily(slots.message),
    '--msg-font-meta': fontFamily(slots.meta),
    '--msg-font-menu': fontFamily(slots.menu),
    '--msg-font-settings': fontFamily(slots.settings),
    '--msg-font-profile': fontFamily(slots.profile),
    '--msg-font-composer': fontFamily(slots.composer),
    '--msg-font-sidebar': fontFamily(slots.sidebar),
    '--msg-font-search': fontFamily(slots.search),
    '--msg-font-header': fontFamily(slots.header),
    '--msg-font-date': fontFamily(slots.date),
    fontFamily: fontFamily(slots.ui),
  };
}

// Telegram-like chat wallpaper.
//   pattern — SVG doodle tiled at a fixed CSS size + CSS color/light (instant)
//   neon    — soft blurry aurora blobs under a solid base color
//   image   — bundled photo/texture
//   custom  — user-uploaded (server gallery), with blur + dim

import { resolveRenderableAssetUrl } from '@/crypto/messenger/mediaAuth';

function patternNumber(path) {
  const m = String(path).match(/pattern-(\d+)\.svg$/i);
  return m ? Number(m[1]) : 0;
}

const SVG_MODULES = import.meta.glob(
  '../../../assets/image/messenger/bg/pattern/svg/pattern-*.svg',
  { eager: true, import: 'default' },
);

const SVG_PATTERNS = Object.entries(SVG_MODULES)
  .map(([key, url]) => {
    const n = patternNumber(key);
    return { id: `pattern-${n}`, n, url };
  })
  .sort((a, b) => a.n - b.n);

export const PATTERNS = [
  { id: 'none', n: 0, url: '' },
  ...SVG_PATTERNS,
];

const PATTERN_BY_ID = Object.fromEntries(PATTERNS.map((p) => [p.id, p]));

function tileSizeFromName(name) {
  const m = String(name).match(/(\d{2,4})x\d{2,4}/);
  if (m) {
    const w = Number(m[1]);
    if (w >= 600) return 320;
    if (w >= 300) return 240;
    return 160;
  }
  return 220;
}

const PNG_MODULES = import.meta.glob(
  '../../../assets/image/messenger/bg/pattern/png/*.png',
  { eager: true, import: 'default' },
);
const PHOTO_MODULES = import.meta.glob(
  '../../../assets/image/messenger/bg/photographs/png/*.{png,jpg,jpeg}',
  { eager: true, import: 'default' },
);

function basename(path) {
  return String(path).split('/').pop() || String(path);
}

/** Tiling PNG textures — Patterns tab only (not Gallery / Images). */
export const PATTERN_IMAGES = Object.entries(PNG_MODULES).map(([key, url]) => {
  const id = basename(key).replace(/\.png$/i, '');
  return { id, url, tile: 96, tiling: true };
});

function widthFromName(name) {
  const m = String(name).match(/(\d{2,4})x\d{2,4}/);
  return m ? Number(m[1]) : 0;
}

const PHOTO_IMAGES = Object.entries(PHOTO_MODULES)
  .filter(([key]) => widthFromName(basename(key)) >= 400)
  .map(([key, url]) => {
    const id = basename(key).replace(/\.(png|jpe?g)$/i, '');
    return { id, url, tile: tileSizeFromName(id) };
  });

/** Gallery / Images tab — photographs only (no tiling pattern PNGs). */
export const IMAGES = [...PHOTO_IMAGES]
  .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));

const ALL_IMAGES = [...PATTERN_IMAGES, ...IMAGES];
const IMAGE_BY_ID = Object.fromEntries(ALL_IMAGES.map((p) => [p.id, p]));

export function isTilingWallpaperImage(imageId) {
  return !!(IMAGE_BY_ID[imageId]?.tiling);
}

export const COLORS = [
  '#e6ddc9', '#f0e2c8', '#f6e7d4', '#ead7c3', '#d9e2ec', '#cfe3d4',
  '#c5daf0', '#ddd0f0', '#efd0dc', '#f3c9c9', '#c8ddd8', '#d4e8f5',
  '#e4d8f5', '#f5d8e4', '#e2e8f0', '#cbd5e1', '#94a3b8', '#64748b',
  '#475569', '#334155', '#1e293b', '#0f172a', '#0e1621',
];

/** Highlight / sun colors (paired with base in the pattern picker). */
export const GLOW_COLORS = [
  '#fff4c8', '#ffe7a8', '#ffd6c4', '#ffc1d6', '#e8c8ff', '#c8d8ff',
  '#b8ecff', '#c4f5d8', '#e4f7b8', '#ffffff', '#fde68a', '#f9a8d4',
  '#c4b5fd', '#7dd3fc', '#6ee7b7', '#3390ec',
];

/** Quick neon base + glow pairs (empty-chat aurora look). */
export const NEON_PRESETS = [
  { id: 'ocean', color: '#0b1219', glow: '#3390ec' },
  { id: 'sky', color: '#0a1628', glow: '#38bdf8' },
  { id: 'violet', color: '#12081c', glow: '#a78bfa' },
  { id: 'mint', color: '#071412', glow: '#2dd4bf' },
  { id: 'rose', color: '#14080e', glow: '#fb7185' },
  { id: 'amber', color: '#120e06', glow: '#fbbf24' },
  { id: 'lime', color: '#0a1208', glow: '#a3e635' },
  { id: 'indigo', color: '#0a0e1c', glow: '#818cf8' },
];

/**
 * Lighting recipes under the doodle (CSS only — paints instantly).
 * Matches Telegram color-wallpaper: sun wash, linear sky, diagonal, corner, blobs.
 */
export const LIGHT_STYLES = [
  { id: 'sun', rotate: true },
  { id: 'vertical', rotate: true },
  { id: 'diagonal', rotate: true },
  { id: 'corner', rotate: true },
  { id: 'blobs', rotate: true },
  { id: 'solid', rotate: false },
];

const LIGHT_IDS = new Set(LIGHT_STYLES.map((s) => s.id));

const FIRST_PATTERN = SVG_PATTERNS[0]?.id || 'none';
const FIRST_IMAGE = IMAGES[0]?.id || PATTERN_IMAGES[0]?.id || '';

/**
 * Artboards are 1125×2436 (iPhone 3x ≈ 375 CSS px). Tile at a fixed CSS size
 * so doodles stay the same on mobile and desktop — larger screens reveal more
 * tiles instead of stretching icons. Slightly under 375 so shapes read denser.
 */
const PATTERN_ASPECT = 2436 / 1125;
const PATTERN_TILE_W = 268;
const PATTERN_TILE_H = Math.round(PATTERN_TILE_W * PATTERN_ASPECT);

export const DEFAULT_WALLPAPER = {
  type: 'pattern',
  pattern: FIRST_PATTERN,
  image: FIRST_IMAGE,
  theme: 'classic',
  color: '#89c79b',
  glow: '#eaf4c2',
  light: 'blobs',
  rotation: 18,
  intensity: 42,
  scale: 88,
  blur: 0,
  dim: 0,
  url: '',
  wallpaper_id: null,
};

/**
 * Tailored Telegram-authentic chat theme palettes with independent Light & Dark
 * multi-point corner lighting, pattern glow gradients, and calibrated intensity.
 */
export const THEME_WALLPAPER_PRESETS = {
  classic: {
    id: 'classic',
    label: 'کلاسیک',
    light: {
      color: '#89c79b',
      glow: '#eaf4c2',
      glow2: '#9ed6b8',
      glow3: '#73b89a',
      light: 'blobs',
      rotation: 18,
      intensity: 42,
    },
    dark: {
      color: '#050a07',
      glow: '#39865b',
      glow2: '#256c5d',
      glow3: '#4c8e54',
      canvasGlow: '#0d2519',
      canvasGlow2: '#091d19',
      light: 'blobs',
      rotation: 20,
      intensity: 45,
    },
    aliases: [
      ['#9dc999', '#f3f8cf'],
      ['#cfe3d4', '#fff4c8'],
      ['#d3e4d8', '#eaf4de'],
      ['#89c79b', '#eaf4c2'],
    ],
  },
  day: {
    id: 'day',
    label: 'آبی روز',
    light: {
      color: '#8eb2e6',
      glow: '#addfc7',
      glow2: '#b5daf2',
      glow3: '#80a2e3',
      light: 'blobs',
      rotation: 8,
      intensity: 44,
    },
    dark: {
      color: '#03060b',
      glow: '#3f6d99',
      glow2: '#2c5882',
      glow3: '#4e7aa6',
      canvasGlow: '#0a192a',
      canvasGlow2: '#071322',
      light: 'blobs',
      rotation: 28,
      intensity: 42,
    },
    aliases: [
      ['#8abce6', '#e3f3ff'],
      ['#c5daf0', '#b8ecff'],
      ['#8eb2e6', '#addfc7'],
    ],
  },
  purple: {
    id: 'purple',
    label: 'بنفش',
    light: {
      color: '#a790e2',
      glow: '#f1dfff',
      glow2: '#90a6ee',
      glow3: '#d8a3e6',
      light: 'blobs',
      rotation: 52,
      intensity: 44,
    },
    dark: {
      color: '#06040c',
      glow: '#6e52bd',
      glow2: '#4c57a8',
      glow3: '#895ab2',
      canvasGlow: '#19112f',
      canvasGlow2: '#10142c',
      light: 'blobs',
      rotation: 56,
      intensity: 46,
    },
    aliases: [
      ['#a897e3', '#f3e8ff'],
      ['#a790e2', '#f1dfff'],
    ],
  },
  gold: {
    id: 'gold',
    label: 'طلایی',
    light: {
      color: '#dcb068',
      glow: '#fff2c4',
      glow2: '#f4bd8c',
      glow3: '#cc994f',
      light: 'blobs',
      rotation: 318,
      intensity: 42,
    },
    dark: {
      color: '#090704',
      glow: '#a07327',
      glow2: '#b88836',
      glow3: '#884f29',
      canvasGlow: '#231807',
      canvasGlow2: '#1b1008',
      light: 'blobs',
      rotation: 322,
      intensity: 46,
    },
    aliases: [
      ['#dfba78', '#fff5d4'],
      ['#f0e2c8', '#fde68a'],
      ['#dcb068', '#fff2c4'],
    ],
  },
  rose: {
    id: 'rose',
    label: 'صورتی',
    light: {
      color: '#da8eb2',
      glow: '#ffe2ee',
      glow2: '#f7b4a8',
      glow3: '#c398e2',
      light: 'blobs',
      rotation: 78,
      intensity: 44,
    },
    dark: {
      color: '#0b0508',
      glow: '#a64878',
      glow2: '#a45061',
      glow3: '#72408a',
      canvasGlow: '#270f1c',
      canvasGlow2: '#1d1026',
      light: 'blobs',
      rotation: 82,
      intensity: 46,
    },
    aliases: [
      ['#df9eb9', '#ffe8f2'],
      ['#efd0dc', '#ffc1d6'],
      ['#da8eb2', '#ffe2ee'],
    ],
  },
  night: {
    id: 'night',
    label: 'شب تیره',
    light: {
      color: '#89acd6',
      glow: '#d8eafe',
      glow2: '#7da3d9',
      glow3: '#9ecbe3',
      light: 'blobs',
      rotation: 135,
      intensity: 42,
    },
    dark: {
      color: '#03050a',
      glow: '#356eaa',
      glow2: '#27768b',
      glow3: '#455e9c',
      canvasGlow: '#091d32',
      canvasGlow2: '#071625',
      light: 'blobs',
      rotation: 138,
      intensity: 45,
    },
    aliases: [
      ['#0b121b', '#1a3656'],
      ['#0e1621', '#3390ec'],
      ['#03050a', '#356eaa'],
    ],
  },
  crimson: {
    id: 'crimson',
    label: 'مشکی قرمز',
    alwaysDark: true,
    light: {
      color: '#0a0406',
      glow: '#a82f3c',
      glow2: '#8a233b',
      glow3: '#bf4638',
      canvasGlow: '#27090e',
      canvasGlow2: '#1d0812',
      light: 'blobs',
      rotation: 210,
      intensity: 46,
    },
    dark: {
      color: '#0a0406',
      glow: '#a82f3c',
      glow2: '#8a233b',
      glow3: '#bf4638',
      canvasGlow: '#27090e',
      canvasGlow2: '#1d0812',
      light: 'blobs',
      rotation: 210,
      intensity: 46,
    },
    aliases: [
      ['#141115', '#ef4444'],
      ['#0a0406', '#a82f3c'],
    ],
  },
};

export function getThemeWallpaperPreset(id) {
  return id ? (THEME_WALLPAPER_PRESETS[String(id)] || null) : null;
}

const DEFAULT_NEON = {
  type: 'neon',
  theme: '',
  color: '#0b1219',
  glow: '#3390ec',
  light: 'blobs',
  rotation: 0,
  intensity: 58,
  scale: 110,
  blur: 48,
  pattern: 'none',
  image: FIRST_IMAGE,
  dim: 0,
  url: '',
  wallpaper_id: null,
};

const LS_KEY = 'messenger_wallpaper';

function hexToRgb(hex) {
  let h = String(hex || '').replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  const num = parseInt(h, 16);
  if (Number.isNaN(num)) return { r: 240, g: 240, b: 240 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgbToHex({ r, g, b }) {
  const h = (n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

function mixHex(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const k = Math.max(0, Math.min(1, Number(t) || 0));
  return rgbToHex({
    r: Math.round(A.r + (B.r - A.r) * k),
    g: Math.round(A.g + (B.g - A.g) * k),
    b: Math.round(A.b + (B.b - A.b) * k),
  });
}

function sanitizeHex(hex, fallback) {
  const s = String(hex || '').trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(s)) return s.length === 4
    ? `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`
    : s;
  return fallback;
}

export function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function patternUrl(id) {
  return PATTERN_BY_ID[id]?.url || '';
}

export function resolvePatternUrl(id) {
  return patternUrl(id);
}

function patternAlpha(intensity, darkMode = false) {
  const pct = Math.max(0, Math.min(100, Number(intensity) || 0)) / 100;
  if (pct <= 0) return 0;
  if (darkMode) {
    // Dark patterns already hold muted glow hues, so map intensity to crisp glow visibility.
    return Math.min(1, 0.16 + pct * 1.48);
  }
  return Math.min(0.62, pct * 0.62);
}

function hexRgba(hex, alpha) {
  const { r, g, b } = hexToRgb(hex);
  const a = Math.max(0, Math.min(1, Number(alpha) || 0));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}

function patternMaskSize(scalePct) {
  const s = Math.max(30, Math.min(200, Number(scalePct) || 88)) / 100;
  const w = Math.round(PATTERN_TILE_W * s);
  const h = Math.round(PATTERN_TILE_H * s);
  return `${w}px ${h}px`;
}

function wrapDeg(n) {
  const d = Number(n) || 0;
  return ((d % 360) + 360) % 360;
}

/** Orbit a radial glow center near the edges/corners as `deg` rotates. */
function orbitPoint(deg, rx = 42, ry = 38) {
  const rad = (wrapDeg(deg) * Math.PI) / 180;
  const x = 50 + Math.cos(rad) * rx;
  const y = 50 + Math.sin(rad) * ry;
  return `${x.toFixed(1)}% ${y.toFixed(1)}%`;
}

/** Place the sun along an upper arc (0° = top center, 90° = right). */
function sunAnchor(rotation) {
  const deg = wrapDeg(rotation);
  const rad = ((deg - 90) * Math.PI) / 180;
  const x = 50 + Math.cos(rad) * 46;
  const y = 4 + (Math.sin(rad) + 1) * 10;
  return `${x.toFixed(1)}% ${Math.max(-8, y).toFixed(1)}%`;
}

function resolveThemePresetForConfig(c) {
  if (c.theme && THEME_WALLPAPER_PRESETS[c.theme]) {
    return THEME_WALLPAPER_PRESETS[c.theme];
  }
  const col = String(c.color || '').toLowerCase();
  const glw = String(c.glow || '').toLowerCase();
  for (const preset of Object.values(THEME_WALLPAPER_PRESETS)) {
    if (preset.aliases?.some(([aCol, aGlw]) => aCol === col && aGlw === glw)) {
      return preset;
    }
  }
  return null;
}

function patternLightImage(t) {
  const { color: base, glow, glow2, glow3, canvasGlow, canvasGlow2, light, rotation, darkMode } = t;
  const rot = wrapDeg(rotation);

  if (darkMode) {
    if (light === 'solid') return 'none';
    const e1 = hexRgba(canvasGlow, 0.34);
    const e2 = hexRgba(canvasGlow2, 0.28);
    const e3 = hexRgba(mixHex(canvasGlow, canvasGlow2, 0.5), 0.16);
    if (light === 'vertical') {
      return `linear-gradient(${180 + rot}deg, ${hexRgba(canvasGlow, 0.32)} 0%, ${hexRgba(canvasGlow2, 0.12)} 46%, transparent 82%)`;
    }
    if (light === 'diagonal') {
      return [
        `radial-gradient(ellipse 84% 72% at ${orbitPoint(rot + 215, 44, 40)}, ${e1} 0%, transparent 70%)`,
        `radial-gradient(ellipse 76% 64% at ${orbitPoint(rot + 35, 44, 40)}, ${e2} 0%, transparent 68%)`,
      ].join(', ');
    }
    if (light === 'corner') {
      return [
        `radial-gradient(ellipse 88% 72% at ${orbitPoint(rot + 225, 46, 42)}, ${e1} 0%, transparent 68%)`,
        `radial-gradient(ellipse 68% 54% at ${orbitPoint(rot + 45, 44, 38)}, ${e3} 0%, transparent 65%)`,
      ].join(', ');
    }
    if (light === 'sun') {
      return [
        `radial-gradient(ellipse 110% 72% at ${sunAnchor(rot)}, ${e1} 0%, transparent 66%)`,
        `radial-gradient(ellipse 72% 54% at ${orbitPoint(rot + 42, 44, 38)}, ${e2} 0%, transparent 66%)`,
      ].join(', ');
    }
    return [
      `radial-gradient(ellipse 80% 66% at ${orbitPoint(rot + 218, 44, 40)}, ${e1} 0%, transparent 72%)`,
      `radial-gradient(ellipse 74% 62% at ${orbitPoint(rot + 38, 44, 40)}, ${e2} 0%, transparent 70%)`,
      `radial-gradient(ellipse 64% 54% at ${orbitPoint(rot + 132, 44, 36)}, ${e3} 0%, transparent 66%)`,
    ].join(', ');
  }

  const mid = mixHex(glow, base, 0.42);
  const wash = mixHex(glow, glow2, 0.48);

  switch (light) {
    case 'solid':
      return 'none';
    case 'vertical': {
      const angle = 180 + rot;
      return `linear-gradient(${angle}deg, ${glow} 0%, ${wash} 32%, ${mixHex(base, glow3, 0.45)} 68%, ${base} 100%)`;
    }
    case 'diagonal': {
      const angle = 135 + rot;
      return [
        `radial-gradient(ellipse 84% 72% at ${orbitPoint(rot + 218, 42, 38)}, ${glow} 0%, transparent 68%)`,
        `radial-gradient(ellipse 76% 64% at ${orbitPoint(rot + 38, 42, 38)}, ${glow3} 0%, transparent 66%)`,
        `linear-gradient(${angle}deg, ${mixHex(glow, base, 0.28)} 0%, ${mixHex(base, glow2, 0.36)} 52%, ${base} 100%)`,
      ].join(', ');
    }
    case 'corner': {
      const p1 = orbitPoint(rot + 220, 46, 42);
      const p2 = orbitPoint(rot + 40, 44, 40);
      return [
        `radial-gradient(ellipse 92% 76% at ${p1}, ${glow} 0%, ${mixHex(glow, glow2, 0.45)} 34%, transparent 70%)`,
        `radial-gradient(ellipse 76% 64% at ${p2}, ${glow3} 0%, transparent 68%)`,
        `linear-gradient(${135 + rot}deg, ${mixHex(glow2, base, 0.4)} 0%, ${base} 100%)`,
      ].join(', ');
    }
    case 'blobs': {
      const p1 = orbitPoint(rot + 218, 42, 38);
      const p2 = orbitPoint(rot + 38, 42, 38);
      const p3 = orbitPoint(rot + 132, 44, 36);
      const p4 = orbitPoint(rot + 312, 44, 36);
      const bridge = mixHex(glow, glow3, 0.48);
      return [
        `radial-gradient(ellipse 84% 72% at ${p1}, ${glow} 0%, transparent 74%)`,
        `radial-gradient(ellipse 82% 70% at ${p2}, ${glow3} 0%, transparent 74%)`,
        `radial-gradient(ellipse 76% 64% at ${p3}, ${glow2} 0%, transparent 72%)`,
        `radial-gradient(ellipse 72% 62% at ${p4}, ${bridge} 0%, transparent 70%)`,
        `linear-gradient(${135 + rot}deg, ${wash} 0%, ${base} 52%, ${mixHex(glow3, base, 0.42)} 100%)`,
      ].join(', ');
    }
    case 'sun':
    default: {
      const pos = sunAnchor(rot);
      return [
        `radial-gradient(ellipse 118% 78% at ${pos}, ${glow} 0%, ${mid} 36%, transparent 72%)`,
        `radial-gradient(ellipse 74% 60% at ${orbitPoint(rot + 52, 44, 36)}, ${glow2} 0%, transparent 68%)`,
        `linear-gradient(${175 + rot * 0.25}deg, ${wash} 0%, ${mixHex(base, glow3, 0.42)} 56%, ${base} 100%)`,
      ].join(', ');
    }
  }
}

function darkPatternFillImage(t) {
  const { color: base, glow, glow2, glow3, light, rotation } = t;
  const rot = wrapDeg(rotation);
  const shadow = mixHex(glow, base, 0.78);
  const deep = mixHex(glow2, base, 0.84);
  const mid = mixHex(glow, base, 0.42);
  const highlight = mixHex(glow, '#ffffff', 0.14);

  if (light === 'solid') return 'none';
  if (light === 'vertical') {
    return `linear-gradient(${180 + rot}deg, ${highlight} 0%, ${mid} 42%, ${shadow} 100%)`;
  }
  if (light === 'diagonal') {
    return `linear-gradient(${135 + rot}deg, ${highlight} 0%, ${glow2} 36%, ${shadow} 76%, ${glow3} 100%)`;
  }
  if (light === 'corner') {
    return [
      `radial-gradient(ellipse 88% 72% at ${orbitPoint(rot + 220, 44, 40)}, ${highlight} 0%, ${mid} 38%, transparent 74%)`,
      `radial-gradient(ellipse 72% 58% at ${orbitPoint(rot + 40, 44, 40)}, ${glow3} 0%, transparent 70%)`,
      `linear-gradient(${135 + rot}deg, ${deep} 0%, ${shadow} 100%)`,
    ].join(', ');
  }
  if (light === 'sun') {
    return [
      `radial-gradient(ellipse 108% 74% at ${sunAnchor(rot)}, ${highlight} 0%, ${mid} 40%, transparent 74%)`,
      `radial-gradient(ellipse 74% 60% at ${orbitPoint(rot + 55, 44, 38)}, ${glow2} 0%, transparent 70%)`,
      `linear-gradient(180deg, ${deep} 0%, ${shadow} 100%)`,
    ].join(', ');
  }
  return [
    `radial-gradient(ellipse 80% 68% at ${orbitPoint(rot + 218, 42, 38)}, ${highlight} 0%, transparent 72%)`,
    `radial-gradient(ellipse 78% 66% at ${orbitPoint(rot + 38, 42, 38)}, ${glow3} 0%, transparent 72%)`,
    `radial-gradient(ellipse 72% 60% at ${orbitPoint(rot + 132, 44, 36)}, ${glow2} 0%, transparent 68%)`,
    `radial-gradient(ellipse 68% 58% at ${orbitPoint(rot + 312, 44, 36)}, ${mid} 0%, transparent 66%)`,
    `linear-gradient(${135 + rot}deg, ${deep} 0%, ${shadow} 52%, ${deep} 100%)`,
  ].join(', ');
}

export function resolveWallpaperImageUrl(cfg, onAssetReady = null) {
  const c = normalizeWallpaper(cfg);
  if (c.type === 'custom' && c.url) {
    return resolveRenderableAssetUrl(c.url, onAssetReady);
  }
  if (c.type === 'image') {
    const img = IMAGE_BY_ID[c.image];
    return img?.url || '';
  }
  return '';
}

/** Normalize / migrate a wallpaper config object. */
export function normalizeWallpaper(cfg) {
  const raw = cfg || {};
  const c = { ...DEFAULT_WALLPAPER, ...raw };
  if (LEGACY_PATTERNS[c.pattern]) c.pattern = LEGACY_PATTERNS[c.pattern];
  if (c.pattern !== 'none' && !PATTERN_BY_ID[c.pattern]) c.pattern = FIRST_PATTERN;
  if (c.image && !IMAGE_BY_ID[c.image] && c.type === 'image' && !c.url) c.image = FIRST_IMAGE;

  const type = String(c.type || 'pattern');
  if (type === 'custom' && c.url) {
    c.type = 'custom';
  } else if (type === 'image') {
    c.type = 'image';
  } else if (type === 'neon') {
    c.type = 'neon';
  } else {
    c.type = 'pattern';
  }

  c.color = sanitizeHex(c.color, c.type === 'neon' ? DEFAULT_NEON.color : DEFAULT_WALLPAPER.color);
  c.glow = sanitizeHex(c.glow, c.type === 'neon' ? DEFAULT_NEON.glow : DEFAULT_WALLPAPER.glow);
  c.light = LIGHT_IDS.has(c.light) ? c.light : (c.type === 'neon' ? 'blobs' : 'sun');
  // Old pattern configs stored unused neon-blue glow — swap to a warm sun.
  if (
    c.type === 'pattern'
    && (raw.light == null || !LIGHT_IDS.has(raw.light))
    && String(raw.glow || '').toLowerCase() === '#3390ec'
  ) {
    c.glow = DEFAULT_WALLPAPER.glow;
  }
  c.theme = typeof raw.theme === 'string' && THEME_WALLPAPER_PRESETS[raw.theme] ? raw.theme : (raw.theme === '' ? '' : c.theme || '');
  if (raw.color && !raw.theme) {
    const matched = resolveThemePresetForConfig({ color: c.color, glow: c.glow });
    c.theme = matched ? matched.id : '';
  }
  c.rotation = wrapDeg(c.rotation);
  c.intensity = Math.max(0, Math.min(100, Number(c.intensity) || 0));
  c.scale = Math.max(30, Math.min(200, Number(c.scale) || 88));
  c.dim = Math.max(0, Math.min(80, Number(c.dim) || 0));

  if (c.type === 'neon') {
    c.blur = Math.max(0, Math.min(80, Number(c.blur) || 48));
  } else {
    c.blur = Math.max(0, Math.min(40, Number(c.blur) || 0));
  }

  if (c.wallpaper_id != null && c.wallpaper_id !== '') {
    c.wallpaper_id = Number(c.wallpaper_id) || null;
  } else {
    c.wallpaper_id = null;
  }
  c.url = c.url ? String(c.url) : '';
  return c;
}

/** Defaults when switching into neon mode. */
export function neonWallpaperDefaults(partial = {}) {
  return normalizeWallpaper({ ...DEFAULT_NEON, ...partial, type: 'neon' });
}

export function nextWallpaperRotation(rotation) {
  return wrapDeg((Number(rotation) || 0) + 45);
}

/** True when the config still uses a local blob preview (not uploaded yet). */
export function isLocalWallpaperPreview(cfg) {
  const url = String(cfg?.url || '');
  return !!url && (url.startsWith('blob:') || url.startsWith('data:'));
}

/** Payload safe to send to the API (never sends blob:/data: previews). */
export function wallpaperToApi(cfg) {
  const c = normalizeWallpaper(cfg);
  const out = {
    type: c.type,
    pattern: c.pattern,
    image: c.image,
    color: c.color,
    glow: c.glow,
    light: c.light,
    rotation: c.rotation,
    intensity: c.intensity,
    scale: c.scale,
    blur: c.blur,
    dim: c.dim,
  };
  if (c.theme) out.theme = c.theme;
  if (c.type === 'custom') {
    if (c.url && !isLocalWallpaperPreview(c)) out.url = c.url;
    if (c.wallpaper_id) out.wallpaper_id = c.wallpaper_id;
  }
  return out;
}

function adaptPatternTheme(c, forceDark = null) {
  const isDark = forceDark != null
    ? !!forceDark
    : (typeof document !== 'undefined' && document.documentElement?.classList?.contains('dark'));
  if (c.type !== 'pattern') return { ...c, darkMode: isDark };

  const preset = resolveThemePresetForConfig(c);
  if (preset) {
    const darkMode = !!(isDark || preset.alwaysDark);
    const palette = darkMode ? preset.dark : preset.light;
    const presetLight = (darkMode ? preset.light : preset.dark);
    const hasCustomRot = Number.isFinite(Number(c.rotation)) && presetLight && wrapDeg(c.rotation) !== wrapDeg(presetLight.rotation);
    return {
      ...c,
      darkMode,
      theme: preset.id,
      color: palette.color,
      glow: palette.glow,
      glow2: palette.glow2,
      glow3: palette.glow3,
      canvasGlow: palette.canvasGlow || palette.glow,
      canvasGlow2: palette.canvasGlow2 || palette.glow2,
      light: c.light || palette.light || 'blobs',
      rotation: hasCustomRot ? wrapDeg(c.rotation) : (palette.rotation ?? c.rotation),
      intensity: c.intensity,
    };
  }

  if (isDark) {
    const highLuma = luminance(c.color) > 0.32;
    const canvasBase = highLuma ? mixHex(c.color, '#04060a', 0.94) : mixHex(c.color, '#04060a', 0.65);
    const patGlow1 = highLuma ? mixHex(c.glow, '#152030', 0.56) : mixHex(c.glow, '#0e1622', 0.36);
    const patGlow2 = highLuma ? mixHex(c.color, '#121d2b', 0.54) : mixHex(c.color, c.glow, 0.45);
    const patGlow3 = mixHex(patGlow1, patGlow2, 0.48);
    return {
      ...c,
      darkMode: true,
      color: canvasBase,
      glow: patGlow1,
      glow2: patGlow2,
      glow3: patGlow3,
      canvasGlow: mixHex(c.glow, '#070b12', 0.80),
      canvasGlow2: mixHex(c.color, '#070b12', 0.84),
    };
  }

  if (luminance(c.color) < 0.2) {
    const canvasBase = mixHex(c.color, '#04060a', 0.55);
    return {
      ...c,
      darkMode: true,
      color: canvasBase,
      glow: mixHex(c.glow, '#0e1622', 0.32),
      glow2: mixHex(c.color, c.glow, 0.42),
      glow3: mixHex(c.glow, '#0a1018', 0.62),
      canvasGlow: mixHex(c.glow, '#080c14', 0.80),
      canvasGlow2: mixHex(c.color, '#060a10', 0.82),
    };
  }

  return {
    ...c,
    darkMode: false,
    glow2: mixHex(c.glow, c.color, 0.34),
    glow3: mixHex(c.color, c.glow, 0.22),
    canvasGlow: c.glow,
    canvasGlow2: c.color,
  };
}

export function buildWallpaperStyle(cfg, { forceDark = null } = {}) {
  const c = adaptPatternTheme(normalizeWallpaper(cfg), forceDark);
  if ((c.type === 'image' || c.type === 'custom') && resolveWallpaperImageUrl(c)) {
    return {
      backgroundColor: c.color || '#0e1621',
      backgroundImage: 'none',
    };
  }
  if (c.type === 'neon') {
    return { backgroundColor: c.color, backgroundImage: 'none' };
  }
  const image = patternLightImage(c);
  return {
    backgroundColor: c.color,
    backgroundImage: image === 'none' ? 'none' : image,
  };
}

/** Mini swatch preview for theme preset buttons (supports explicit light/dark mode). */
export function buildThemeSwatchStyle(themeId, isDark = false) {
  const preset = getThemeWallpaperPreset(themeId);
  if (!preset) return {};
  const palette = isDark || preset.alwaysDark ? preset.dark : preset.light;
  const st = buildWallpaperStyle(
    {
      type: 'pattern',
      pattern: 'none',
      theme: preset.id,
      color: palette.color,
      glow: palette.glow,
      light: palette.light,
      rotation: palette.rotation,
      intensity: palette.intensity,
    },
    { forceDark: isDark },
  );
  if (isDark || preset.alwaysDark) {
    // Boost miniature dark swatch contrast subtly so colored light hints read at 28px height.
    const g1 = hexRgba(palette.glow, 0.44);
    const g2 = hexRgba(palette.glow2 || palette.glow, 0.32);
    return {
      backgroundColor: palette.color,
      backgroundImage: [
        `radial-gradient(ellipse 75% 70% at 22% 24%, ${g1} 0%, transparent 72%)`,
        `radial-gradient(ellipse 70% 65% at 84% 78%, ${g2} 0%, transparent 72%)`,
      ].join(', '),
    };
  }
  return {
    ...st,
    backgroundRepeat: 'no-repeat',
    backgroundSize: '100% 100%',
  };
}

/** Mini preview of a lighting recipe (picker chips). */
export function buildLightSwatchStyle(styleId, color, glow) {
  const c = normalizeWallpaper({
    type: 'pattern',
    pattern: 'none',
    color,
    glow,
    light: styleId,
    rotation: 0,
  });
  return {
    ...buildWallpaperStyle(c),
    backgroundRepeat: 'no-repeat',
    backgroundSize: '100% 100%',
    backgroundOrigin: 'border-box',
    backgroundClip: 'border-box',
  };
}

/** Image layer (supports CSS blur). Scale up slightly so blur edges don't show. */
export function buildWallpaperImageStyle(cfg, onAssetReady = null) {
  const c = normalizeWallpaper(cfg);
  const url = resolveWallpaperImageUrl(c, onAssetReady);
  if (!url) return { display: 'none' };
  const meta = c.type === 'image' ? IMAGE_BY_ID[c.image] : null;
  const tiling = !!(meta && meta.tiling);
  const blur = tiling ? 0 : (c.blur || 0);
  const scale = !tiling && blur > 0 ? 1 + Math.min(0.18, blur / 120) : 1;
  const tile = meta?.tile || 280;
  return {
    position: 'absolute',
    inset: blur > 0 ? `-${Math.ceil(blur * 1.2)}px` : '0',
    pointerEvents: 'none',
    backgroundImage: `url("${url}")`,
    backgroundSize: tiling ? `${tile}px` : 'cover',
    backgroundRepeat: tiling ? 'repeat' : 'no-repeat',
    backgroundPosition: tiling ? '0 0' : 'center',
    filter: blur > 0 ? `blur(${blur}px)` : 'none',
    transform: scale !== 1 ? `scale(${scale})` : undefined,
  };
}

/** Darken overlay for photos (Telegram intensity). */
export function buildWallpaperDimStyle(cfg) {
  const c = normalizeWallpaper(cfg);
  const dim = (c.type === 'pattern' || c.type === 'neon') ? 0 : (c.dim || 0);
  if (dim <= 0) return { display: 'none' };
  return {
    position: 'absolute',
    inset: '0',
    pointerEvents: 'none',
    backgroundColor: `rgba(0, 0, 0, ${Math.min(0.8, dim / 100)})`,
  };
}

export function buildWallpaperPatternStyle(cfg, { forceDark = null } = {}) {
  const c = adaptPatternTheme(normalizeWallpaper(cfg), forceDark);
  const url = c.type === 'pattern' ? patternUrl(c.pattern) : '';
  const alpha = patternAlpha(c.intensity, c.darkMode);
  if (!url || alpha <= 0.001) return { display: 'none' };

  const maskUrl = `url("${url}")`;
  const maskSize = patternMaskSize(c.scale);
  let backgroundColor = 'transparent';
  let backgroundImage = 'none';

  // Blend a subtle halo of the active accent color into the pattern doodle lines.
  let accentHex = '';
  if (typeof document !== 'undefined' && document.documentElement?.style) {
    const v = document.documentElement.style.getPropertyValue('--tg-accent').trim();
    if (/^#[0-9a-f]{3,6}$/i.test(v)) accentHex = v;
  }

  if (c.darkMode) {
    const tinted = accentHex
      ? {
          ...c,
          glow: mixHex(c.glow, accentHex, 0.30),
          glow2: mixHex(c.glow2 || c.glow, accentHex, 0.22),
          color: mixHex(c.color, accentHex, 0.20),
        }
      : c;
    const fill = darkPatternFillImage(tinted);
    if (fill === 'none') {
      backgroundColor = tinted.glow;
    } else {
      backgroundImage = fill;
    }
  } else {
    const avgLuma = (luminance(c.color) + luminance(c.glow) + luminance(c.glow2 || c.color)) / 3;
    if (avgLuma > 0.84) {
      backgroundColor = accentHex
        ? mixHex('#26384e', accentHex, 0.26)
        : 'rgba(38, 56, 78, 0.78)';
    } else {
      const rot = wrapDeg(c.rotation);
      const sunPos = orbitPoint(rot + 218, 42, 38);
      const haloColor = accentHex ? mixHex('#ffffff', accentHex, 0.26) : '#ffffff';
      const midHalo = accentHex ? mixHex('#f8fcff', accentHex, 0.20) : '#f8fcff';
      const edgeHalo = accentHex ? mixHex('#eef5ff', accentHex, 0.18) : '#eef5ff';
      backgroundImage = c.light === 'solid'
        ? 'none'
        : `radial-gradient(ellipse 95% 85% at ${sunPos}, ${haloColor} 0%, ${midHalo} 56%, ${edgeHalo} 100%)`;
      backgroundColor = c.light === 'solid' ? haloColor : 'transparent';
    }
  }

  return {
    position: 'absolute',
    inset: '0',
    pointerEvents: 'none',
    opacity: String(alpha),
    backgroundColor,
    backgroundImage,
    WebkitMaskImage: maskUrl,
    maskImage: maskUrl,
    WebkitMaskSize: maskSize,
    maskSize,
    WebkitMaskPosition: '0 0',
    maskPosition: '0 0',
    WebkitMaskRepeat: 'repeat',
    maskRepeat: 'repeat',
    WebkitMaskOrigin: 'border-box',
    maskOrigin: 'border-box',
    maskMode: 'alpha',
  };
}

/**
 * Soft neon / aurora wash — large blurry light blobs behind the chat.
 * Looks like light leaking through frosted glass under a dark base color.
 */
export function buildWallpaperGlowStyle(cfg) {
  const c = normalizeWallpaper(cfg);
  if (c.type !== 'neon') return { display: 'none' };

  const { r, g, b } = hexToRgb(c.glow);
  const strength = Math.max(0.06, Math.min(1, (Number(c.intensity) || 50) / 100));
  const blur = Math.max(8, Math.min(80, Number(c.blur) || 48));
  const scale = Math.max(0.55, Math.min(2, (Number(c.scale) || 100) / 100));

  const a1 = (0.5 * strength).toFixed(3);
  const a2 = (0.36 * strength).toFixed(3);
  const a3 = (0.24 * strength).toFixed(3);
  const a4 = (0.18 * strength).toFixed(3);

  const e1w = Math.round(58 * scale);
  const e1h = Math.round(44 * scale);
  const e2w = Math.round(50 * scale);
  const e2h = Math.round(40 * scale);
  const e3w = Math.round(38 * scale);
  const e3h = Math.round(32 * scale);
  const e4w = Math.round(30 * scale);
  const e4h = Math.round(26 * scale);

  return {
    position: 'absolute',
    inset: `-${Math.ceil(blur * 1.1)}px`,
    pointerEvents: 'none',
    backgroundImage: [
      `radial-gradient(ellipse ${e1w}% ${e1h}% at 16% 10%, rgba(${r},${g},${b},${a1}), transparent 62%)`,
      `radial-gradient(ellipse ${e2w}% ${e2h}% at 90% 82%, rgba(${r},${g},${b},${a2}), transparent 58%)`,
      `radial-gradient(ellipse ${e3w}% ${e3h}% at 72% 24%, rgba(${r},${g},${b},${a3}), transparent 55%)`,
      `radial-gradient(ellipse ${e4w}% ${e4h}% at 28% 68%, rgba(${r},${g},${b},${a4}), transparent 52%)`,
    ].join(', '),
    filter: `blur(${blur}px)`,
    opacity: '1',
    willChange: 'transform',
  };
}

const LEGACY_PATTERNS = {
  dots: FIRST_PATTERN,
  doodles: FIRST_PATTERN,
  food: FIRST_PATTERN,
  tech: FIRST_PATTERN,
  nature: FIRST_PATTERN,
  bees: FIRST_PATTERN,
  bubbles: FIRST_PATTERN,
  hearts: FIRST_PATTERN,
  stars: FIRST_PATTERN,
  cross: FIRST_PATTERN,
};

const preloadedUrls = new Set();

function injectPreloadLink(url, rel) {
  if (typeof document === 'undefined' || !url) return;
  const sel = `link[rel="${rel}"][href="${url}"]`;
  if (document.head.querySelector(sel)) return;
  const link = document.createElement('link');
  link.rel = rel;
  link.as = 'image';
  link.href = url;
  document.head.appendChild(link);
}

export function preloadPatternUrl(url) {
  if (!url || typeof Image === 'undefined') return;
  if (preloadedUrls.has(url)) return;
  preloadedUrls.add(url);
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
}

/**
 * Color/light is CSS (instant). Only the pattern actually on screen is fetched.
 * Prefetching every pattern SVG flooded the network tab on an idle messenger.
 */
export function preloadWallpaperPatterns(cfg) {
  const c = normalizeWallpaper(cfg || DEFAULT_WALLPAPER);
  const active = c.type === 'pattern' ? patternUrl(c.pattern) : '';
  if (!active) return;
  injectPreloadLink(active, 'preload');
  preloadPatternUrl(active);
}

export function loadWallpaper() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return normalizeWallpaper(JSON.parse(raw));
  } catch (e) { /* noop */ }
  return { ...DEFAULT_WALLPAPER };
}

export function saveWallpaper(cfg) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(normalizeWallpaper(cfg)));
  } catch (e) { /* noop */ }
}

/**
 * Call from MessengerPage only — never at module import.
 * Import-time preload used to fire dozens of pattern SVG requests on every
 * site page (home, courses, …) because the messenger store is eager.
 */
export function warmWallpaperAssets(cfg) {
  preloadWallpaperPatterns(cfg || loadWallpaper());
}

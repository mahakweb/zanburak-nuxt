import qrcode from 'qrcode-generator';

/** Zanburak bee favicon vector shapes extracted from /public/favicon.svg (428x428 viewBox). */
const ZANBURAK_FAVICON_SHAPES = `
  <path fill="#ffd124" d="m121.4 349.8c0.2-5.7 1-11.2 2.3-16.6q0-0.3 0.1-0.6c-43.1-21.2-76.2-58.2-88.7-103.2-0.9-3.3-4.5-5.3-8.1-4.6-3.9 0.8-6.3 4.3-5.3 7.8 12.3 44.4 43.3 81.6 84.1 105.1 2.3 7.2 7.4 20.3 16.2 26-0.6-4.7-0.8-9.4-0.6-13.9z"/>
  <path fill="#ffd124" d="m386.3 256.2c9.3-20.5 14.5-43.1 14.5-66.7 0-96.6-86.4-175.2-192.5-175.2-11.7 0-23.4 0.9-34.8 2.8-3.9 0.7-6.4 4.1-5.6 7.6 0.8 3.3 4.3 5.5 8 4.9 10.6-1.8 21.5-2.7 32.4-2.7 19.5 0 38.2 2.9 55.8 8.1 0.1 9.1 3 22.3 20.5 7.5q5.5 2.4 10.8 5.1c-2.8 5.2-4.9 14.2 7.1 20.9 0 0 9.7 3.8 11.1-4.4l7.3-0.8q2 1.5 4 3.1c-4.6 8.4-10.1 23.5 16.8 15.3l0.7 0.5q3.5 3.6 6.7 7.4c-4.6 2.5-15.7 10.2-6.6 23.4 0 0 6.8 7.3 12 0.5l11.8 3.9-1.4-6.1c14 23.2 22 49.9 22 78.2 0 88.4-77.7 160.5-174.2 162.6q-2.2 4.4-4.9 8.9c-3.3 5.6-7.3 11.1-11.6 16.3-3.6 4.3-7.3 8.2-11 11.6q-0.4 2.7-1.4 5.3c-0.5 1.3-0.9 2.6-1.1 4-1.3 11.4 17.2 14.2 20.5 3.2 1-3.3 0.8-7.6-1.8-13.3-8.3-18.3 18-22.1 18-22.1 0 0 15.2-4.4 25.6 7.6 3.5 4 7.9 5.6 12.2 6 6.3 0.5 12.3-1.8 16.6-5.8 7.6-2.7 11.5-11.3 13.3-18.3 2.7-3.2 5.8-6.7 9.5-10.3q2.4-1.1 4.8-2.3c2.6-0.3 5.4-0.5 8.4-0.5 12.4-0.1 23.5 6.9 28.3 17.4 0.6 1.3 1.3 2.5 2.2 3.7 7.3 9.3 23.2 0.1 17.6-10.1-1.7-3-5-6.1-11.1-8.8-19.6-8.6-2.7-27.4-2.7-27.4 0 0 8.1-12.5 24.6-9.9 5.5 0.9 9.9-0.6 13.4-2.9 6.9-4.6 9.6-12.8 7.5-20.4-1.7-5.9-3.5-15.4-3.3-27.8z"/>
  <path fill="#231f20" d="m203.5 302.9c-12.7-13.1-27.6-11.4-39.4-6.3q-4 1.7-7.5 3.9c-6.3 3.9-11.5 8.9-15.6 14.7-2.9 4-5.1 8.3-6.7 12.9q-1.2 3.4-2.1 6.8c-1.2 5.1-1.8 10.2-2 15.1-0.2 5.3 0.1 10.4 0.9 15.4 0.8 6.2 2.3 12 4 17.4 6 18.2 15 30.7 15 30.7 0 0-3-9.1 10.6-17.9q2.4-1.6 5.7-3.1c3.4-1.7 7.5-4.6 11.8-8.5 3.6-3.3 7.4-7.2 11-11.5 3.9-4.7 7.6-9.9 10.9-15.3 3.5-5.8 6.4-11.9 8.4-17.9 2.6-7.7 3.7-15.4 2.3-22.4-1-5.1-3.3-9.9-7.3-14z"/>
  <path fill="#231f20" d="m249.6 264.9c0 0-96.2-86-139.7-17.5 0 0-23.6 44 139.7 17.5z"/>
  <path fill="#231f20" d="m256.8 270.5c0 0 19.9-135.4-87-138.8-3.4-0.1-6.9 0.6-10 2.2-12.9 6.6-27.5 33 97 136.6z"/>
  <path fill="#231f20" d="m209 296.7c-9-4.7-11.9-15.2-6.4-23.2 4.9-7.2 14.3-14.4 32.2-15.5 37.5-2.4 31.2 13.5 30.3 21.3-0.7 7.1-19.4 36.2-56.1 17.4z"/>
  <path fill-rule="evenodd" fill="#231f20" d="m283.1 292.9c-7.6-4.2-12.9-9.5-16.5-14.6q0-0.6 0.1-1.2c0.7-4.2 1.6-10.1-2.5-14.5q-2.2-2.2-5.8-3.6c-0.1-0.8-0.1-1.3-0.1-1.3 0 0 2.3-15.9 21.7-12.5 19.4 3.4 21.1 39.3 21.1 39.3 0 0 5.2 21.1-18 8.4zm12-16l-2.1-19.2c-4.7 0.8-7.1 5.6-4.6 9.3z"/>
  <path fill="#231f20" d="m274.3 252c-0.4-0.3-0.4-1 0-1.3 2.7-2.4 12.1-10.5 22-18.1 7-5.3 12.9-9.3 17.6-11.9 6.3-3.6 10.4-4.5 12.8-3.1 2.6 1.5 2.6 5.3 0 12-0.2 0.5-0.8 0.8-1.4 0.6-0.5-0.2-0.8-0.8-0.6-1.3 2.9-7.5 1.6-9.3 0.8-9.7-1.4-0.8-6.9-1-27.8 14.9-9.9 7.5-19.2 15.6-21.9 18-0.4 0.3-1.1 0.3-1.5-0.1z"/>
  <path fill="#231f20" d="m276.8 253.8c-0.5-0.1-0.9-0.7-0.7-1.2 1-3.3 4.5-14.6 8.8-25.8 3-7.7 5.9-13.9 8.5-18.3 3.5-6 6.4-8.8 9.2-8.7 3.1 0.1 5.2 3.4 6.8 10.4 0.1 0.5-0.3 1-0.9 1.1-0.6 0.1-1.1-0.2-1.2-0.7-1.8-7.8-3.9-8.8-4.7-8.8-1.7-0.1-6.6 2.3-15.7 25.7-4.3 11.1-7.8 22.4-8.8 25.6-0.1 0.5-0.7 0.8-1.3 0.7z"/>
  <path d="m203.5 301.1c-12.7-13.2-27.6-11.4-39.4-6.4q-4 1.7-7.5 3.9c14.5 1.2 36 4.9 54.2 16.4-1-5.1-3.3-9.9-7.3-13.9z"/>
  <path d="m150.1 411.7c0 0-3-9.1 10.6-17.9-7.5-5-16.1-9.7-25.6-12.9 6 18.2 15 30.8 15 30.8z"/>
  <path d="m131.1 363.5c14.1 2.4 32.1 7.6 47.1 18.6 3.6-3.3 7.4-7.2 11-11.5-13.8-9.7-35.2-21.4-59-22.4-0.2 5.2 0.1 10.3 0.9 15.3z"/>
  <path d="m141 313.3c-2.9 4-5.1 8.4-6.7 13q-1.2 3.4-2.1 6.8c18.1 0.4 47.1 4.1 67.9 22.2 3.5-5.8 6.4-11.9 8.4-17.9-15.6-11.9-40-25.9-67.5-24.1z"/>
  <path fill="#ffd124" d="m210.8 315c-18.2-11.5-39.7-15.2-54.2-16.4-6.3 3.9-11.5 8.9-15.6 14.7 27.5-1.8 51.9 12.2 67.5 24.1 2.6-7.7 3.7-15.4 2.3-22.4z"/>
  <path fill="#ffd124" d="m130.2 348.2c23.8 1 45.2 12.7 59 22.4 3.9-4.7 7.6-9.9 10.9-15.3-20.8-18.1-49.8-21.8-67.9-22.2-1.2 5-1.8 10.1-2 15.1z"/>
  <path fill="#ffd124" d="m135.1 380.9c9.5 3.2 18.1 7.9 25.6 12.9q2.4-1.7 5.7-3.2c3.4-1.7 7.5-4.6 11.8-8.5-15-11-33-16.2-47.1-18.6 0.8 6.2 2.3 12 4 17.4z"/>
  <path fill="#ffffff" d="m134.7 349l9.4 8.7c0 0 3.9-45.8 37.4-55.1l-19.5-6.5c0 0-25.2 18.8-27.3 52.9z"/>
`;

const fmt = (num) => Number(num.toFixed(2));

function parseRgbColor(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (s.startsWith('#')) {
    let hex = s.slice(1);
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
    if (hex.length >= 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      if ([r, g, b].every(Number.isFinite)) return [r, g, b];
    }
  }
  const m = s.match(/rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)/i);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return null;
}

function relativeLuminance([r, g, b]) {
  const lin = (v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/**
 * Ensure theme-colored QR modules always meet high camera/scanner contrast (>= 5.0:1 vs #ffffff).
 * Bright accents (like orange/amber/sky-blue) are smoothly deepened while preserving their hue.
 */
export function ensureQrContrastColor(rawColor, minContrast = 5.0) {
  const rgb = parseRgbColor(rawColor);
  if (!rgb) return rawColor || '#111827';
  const contrastOnWhite = (c) => 1.05 / (relativeLuminance(c) + 0.05);
  if (contrastOnWhite(rgb) >= minContrast) {
    return `rgb(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])})`;
  }
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 14; i += 1) {
    const mid = (lo + hi) / 2;
    const candidate = rgb.map((v) => v * (1 - mid));
    if (contrastOnWhite(candidate) >= minContrast) hi = mid;
    else lo = mid;
  }
  const finalRgb = rgb.map((v) => Math.round(v * (1 - hi)));
  return `rgb(${finalRgb[0]}, ${finalRgb[1]}, ${finalRgb[2]})`;
}

/**
 * Trace orthogonal connected dark cells as one smooth Telegram-style SVG path:
 * adjacent neighbors join solidly (guaranteeing 100% camera legibility), while exposed
 * outer corners receive smooth rounding.
 */
function buildConnectedModulesPath(activeGrid, n, cell, offset) {
  const rCorner = cell * 0.48;
  const overlap = cell * 0.012;
  const parts = [];

  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (!activeGrid[r][c]) continue;
      const up = r > 0 && activeGrid[r - 1][c];
      const right = c + 1 < n && activeGrid[r][c + 1];
      const down = r + 1 < n && activeGrid[r + 1][c];
      const left = c > 0 && activeGrid[r][c - 1];

      const x0 = offset + c * cell - (left ? overlap : 0);
      const x1 = offset + (c + 1) * cell + (right ? overlap : 0);
      const y0 = offset + r * cell - (up ? overlap : 0);
      const y1 = offset + (r + 1) * cell + (down ? overlap : 0);

      const rTL = !up && !left ? rCorner : 0;
      const rTR = !up && !right ? rCorner : 0;
      const rBR = !down && !right ? rCorner : 0;
      const rBL = !down && !left ? rCorner : 0;

      let d = `M${fmt(x0 + rTL)} ${fmt(y0)}`;
      d += `L${fmt(x1 - rTR)} ${fmt(y0)}`;
      if (rTR) d += `Q${fmt(x1)} ${fmt(y0)} ${fmt(x1)} ${fmt(y0 + rTR)}`;
      d += `L${fmt(x1)} ${fmt(y1 - rBR)}`;
      if (rBR) d += `Q${fmt(x1)} ${fmt(y1)} ${fmt(x1 - rBR)} ${fmt(y1)}`;
      d += `L${fmt(x0 + rBL)} ${fmt(y1)}`;
      if (rBL) d += `Q${fmt(x0)} ${fmt(y1)} ${fmt(x0)} ${fmt(y1 - rBL)}`;
      d += `L${fmt(x0)} ${fmt(y0 + rTL)}`;
      if (rTL) d += `Q${fmt(x0)} ${fmt(y0)} ${fmt(x0 + rTL)} ${fmt(y0)}`;
      d += 'Z';
      parts.push(d);
    }
  }

  return parts.join('');
}

/**
 * Build Telegram-style rounded QR code SVG geometry using Level H error correction.
 * Center circular cutout is kept strictly <= 12.5% radius (25% diameter) so Reed-Solomon
 * Level H error recovery retains wide safety margins across all URL lengths.
 */
export function buildQrGeometry(url, quietCells = null) {
  if (!url) return null;
  const qr = qrcode(0, 'H');
  qr.addData(String(url), 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  const cell = 10;
  // Auto-proportional generous padding (~11.5% per side) when quietCells is omitted
  const resolvedQuiet = quietCells == null
    ? Math.max(4.6, Number((n * 0.115).toFixed(2)))
    : Number(quietCells);
  const offset = resolvedQuiet * cell;
  const vb = (n + resolvedQuiet * 2) * cell;
  const center = vb / 2;
  const cutoutRadius = n * cell * 0.125;

  const isFinderCell = (r, c) => (
    (r < 7 && c < 7)
    || (r < 7 && c >= n - 7)
    || (r >= n - 7 && c < 7)
  );

  const eyeAnchors = [
    [0, 0],
    [0, n - 7],
    [n - 7, 0],
  ];
  const eyes = eyeAnchors.map(([row, col]) => {
    const x = offset + col * cell;
    const y = offset + row * cell;
    return {
      x,
      y,
      outerSize: 7 * cell,
      outerRx: cell * 1.25,
      midX: x + cell,
      midY: y + cell,
      midSize: 5 * cell,
      midRx: cell * 0.85,
      inX: x + cell * 2,
      inY: y + cell * 2,
      inSize: 3 * cell,
      inRx: cell * 0.8,
    };
  });

  const activeGrid = Array.from({ length: n }, () => new Array(n).fill(false));
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (isFinderCell(r, c)) continue;
      if (!qr.isDark(r, c)) continue;
      const cx = offset + (c + 0.5) * cell;
      const cy = offset + (r + 0.5) * cell;
      if (Math.hypot(cx - center, cy - center) <= cutoutRadius) continue;
      activeGrid[r][c] = true;
    }
  }

  const dataPath = buildConnectedModulesPath(activeGrid, n, cell, offset);

  return { n, cell, offset, vb, center, cutoutRadius, eyes, dataPath };
}

/**
 * Render a standalone white rounded QR card SVG with generous padding,
 * Telegram-style rounded finder eyes and connected rounded modules, and the
 * Zanburak favicon centered inside a padded white circular cutout.
 */
export function buildRoundedQrCardSvg(url, options = {}) {
  const {
    quietCells = null,
    color = '#111827',
    cardBg = '#ffffff',
    cardRadiusRatio = 0.165,
    size = 512,
  } = options;

  const model = buildQrGeometry(url, quietCells);
  if (!model) return '';

  const { vb, cell, center, cutoutRadius, eyes, dataPath } = model;
  const ink = ensureQrContrastColor(color);
  const cardRx = fmt(vb * cardRadiusRatio);
  const badgeRadius = fmt(cutoutRadius * 0.88);
  const badgeStrokeWidth = fmt(cell * 0.16);
  const iconSize = fmt(badgeRadius * 1.48);
  const iconOffset = fmt(center - iconSize / 2);

  const eyeMarkup = eyes
    .map((eye) => (
      `<g fill="${ink}">`
      + `<rect x="${fmt(eye.x)}" y="${fmt(eye.y)}" width="${fmt(eye.outerSize)}" height="${fmt(eye.outerSize)}" rx="${fmt(eye.outerRx)}"/>`
      + `<rect x="${fmt(eye.midX)}" y="${fmt(eye.midY)}" width="${fmt(eye.midSize)}" height="${fmt(eye.midSize)}" rx="${fmt(eye.midRx)}" fill="${cardBg}"/>`
      + `<rect x="${fmt(eye.inX)}" y="${fmt(eye.inY)}" width="${fmt(eye.inSize)}" height="${fmt(eye.inSize)}" rx="${fmt(eye.inRx)}"/>`
      + '</g>'
    ))
    .join('');

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${fmt(vb)} ${fmt(vb)}" shape-rendering="geometricPrecision">`
    + `<rect x="0" y="0" width="${fmt(vb)}" height="${fmt(vb)}" rx="${cardRx}" fill="${cardBg}"/>`
    + eyeMarkup
    + `<path d="${dataPath}" fill="${ink}"/>`
    + `<circle cx="${fmt(center)}" cy="${fmt(center)}" r="${badgeRadius}" fill="${cardBg}" stroke="rgba(17,24,39,0.12)" stroke-width="${badgeStrokeWidth}"/>`
    + `<svg x="${iconOffset}" y="${iconOffset}" width="${iconSize}" height="${iconSize}" viewBox="0 0 428 428">${ZANBURAK_FAVICON_SHAPES}</svg>`
    + '</svg>'
  );
}

/** Encode the rounded white-card QR SVG as a self-contained data URI for crisp <img> & PNG capture. */
export function buildRoundedQrCardDataUri(url, options = {}) {
  const svg = buildRoundedQrCardSvg(url, options);
  return svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : null;
}

// Renders PDF thumbnails and full-page previews using pdfjs-dist
// so both desktop and mobile browsers display PDFs inline from cache.
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

const thumbCache = new Map();
const inFlight = new Map();
const typedPdfCache = new Map();
const MAX_CACHE = 80;

let pdfjsPromise = null;

export async function getPdfJs() {
  if (typeof window === 'undefined') return null;
  if (!pdfjsPromise) {
    pdfjsPromise = import('pdfjs-dist/build/pdf.mjs').then((mod) => {
      if (mod?.GlobalWorkerOptions && workerUrl) {
        mod.GlobalWorkerOptions.workerSrc = workerUrl;
      }
      return mod;
    }).catch((err) => {
      pdfjsPromise = null;
      throw err;
    });
  }
  return pdfjsPromise;
}

function setThumbCache(key, val) {
  if (!key || !val) return;
  if (thumbCache.size >= MAX_CACHE) {
    const oldest = thumbCache.keys().next().value;
    if (oldest) thumbCache.delete(oldest);
  }
  thumbCache.set(key, val);
}

/**
 * Ensures a blob:/remote PDF URL has MIME type application/pdf.
 */
export async function ensurePdfTypedBlobUrl(src) {
  if (typeof window === 'undefined' || !src) return src || '';
  if (typedPdfCache.has(src)) return typedPdfCache.get(src);
  if (!String(src).startsWith('blob:')) return src;
  try {
    const resp = await fetch(src);
    const blob = await resp.blob();
    if (blob.type === 'application/pdf') {
      typedPdfCache.set(src, src);
      return src;
    }
    const typed = new Blob([blob], { type: 'application/pdf' });
    const url = URL.createObjectURL(typed);
    typedPdfCache.set(src, url);
    return url;
  } catch (e) {
    return src;
  }
}

/**
 * Renders page 1 of a PDF into a crisp JPEG data URL (~160px wide) on white background.
 */
export async function renderPdfPage1Thumbnail(src, cacheKey = '') {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !src) return '';
  const key = cacheKey || src;
  if (thumbCache.has(key)) return thumbCache.get(key);
  if (inFlight.has(key)) return inFlight.get(key);

  const task = (async () => {
    try {
      const pdfjs = await getPdfJs();
      if (!pdfjs?.getDocument) return '';
      const resp = await fetch(src);
      if (!resp.ok) return '';
      const data = await resp.arrayBuffer();
      const loadingTask = pdfjs.getDocument({
        data,
        useSystemFonts: true,
        isEvalSupported: false,
      });
      const pdf = await loadingTask.promise;
      const page = await pdf.getPage(1);
      const baseVp = page.getViewport({ scale: 1 });
      const targetW = 180;
      const scale = baseVp.width > 0 ? targetW / baseVp.width : 0.45;
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) return '';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport }).promise;
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      try { await pdf.destroy(); } catch (e) { /* noop */ }
      setThumbCache(key, dataUrl);
      return dataUrl;
    } catch (e) {
      return '';
    } finally {
      inFlight.delete(key);
    }
  })();

  inFlight.set(key, task);
  return task;
}

/**
 * Renders all pages of a PDF into high-DPI canvases inside containerEl
 * so mobile and desktop browsers both display the PDF inline from cache.
 */
export async function renderPdfToViewer(src, containerEl, { signal = null, onMeta = null } = {}) {
  if (typeof window === 'undefined' || !src || !containerEl) return null;
  const pdfjs = await getPdfJs();
  if (!pdfjs?.getDocument) throw new Error('PDF.js unavailable');

  const resp = await fetch(src, signal ? { signal } : undefined);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const data = await resp.arrayBuffer();
  if (signal?.aborted) return null;

  const loadingTask = pdfjs.getDocument({
    data,
    useSystemFonts: true,
    isEvalSupported: false,
  });
  const pdf = await loadingTask.promise;
  if (signal?.aborted) {
    try { await pdf.destroy(); } catch (e) { /* noop */ }
    return null;
  }

  const numPages = pdf.numPages || 0;
  if (typeof onMeta === 'function') onMeta({ numPages });

  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const availW = Math.max(280, Math.min(containerEl.clientWidth - 24, 860));

  for (let i = 1; i <= numPages; i += 1) {
    if (signal?.aborted) break;
    const page = await pdf.getPage(i);
    if (signal?.aborted) break;
    const baseVp = page.getViewport({ scale: 1 });
    const cssScale = baseVp.width > 0 ? availW / baseVp.width : 1;
    const renderVp = page.getViewport({ scale: cssScale * dpr });

    const wrap = document.createElement('div');
    wrap.className = 'doc-pdf-viewer-page';
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(renderVp.width));
    canvas.height = Math.max(1, Math.round(renderVp.height));
    canvas.style.width = `${Math.round(baseVp.width * cssScale)}px`;
    canvas.style.height = `${Math.round(baseVp.height * cssScale)}px`;
    canvas.className = 'doc-pdf-viewer-canvas';

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: renderVp }).promise;
    }
    wrap.appendChild(canvas);
    containerEl.appendChild(wrap);
  }

  return pdf;
}

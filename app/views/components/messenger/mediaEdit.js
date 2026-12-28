/**
 * Client-side media edit helpers for messenger compose (crop/filter photos,
 * trim/mute videos via canvas + MediaRecorder). No ffmpeg.wasm.
 */

/** Telegram-like compression presets (smaller upload). */
export const PHOTO_QUALITY_COMPRESSED = { quality: 0.72, maxEdge: 1280 };
export const PHOTO_QUALITY_ORIGINAL = { quality: 0.92, maxEdge: 2560 };
export const VIDEO_COMPRESS = { videoBitsPerSecond: 1_200_000, maxEdge: 720 };
export const VIDEO_ORIGINAL = { videoBitsPerSecond: 2_500_000, maxEdge: null };

const VIDEO_QUALITY_STEPS = [
  { id: '240', label: '240', maxEdge: 426, videoBitsPerSecond: 350_000, compress: true },
  { id: '360', label: '360', maxEdge: 640, videoBitsPerSecond: 600_000, compress: true },
  { id: '480', label: '480', maxEdge: 854, videoBitsPerSecond: 950_000, compress: true },
  { id: '720', label: '720', maxEdge: 1280, videoBitsPerSecond: 1_500_000, compress: true },
  { id: '1080', label: '1080', maxEdge: 1920, videoBitsPerSecond: 2_500_000, compress: true },
];

export function getVideoQualityPresets(width = null, height = null) {
  const edge = Math.max(Number(width) || 0, Number(height) || 0);
  const srcLabel = resolutionLabel(width, height);
  let steps;
  if (edge > 0) {
    steps = VIDEO_QUALITY_STEPS.filter((s) => s.maxEdge < edge * 0.92);
    if (steps.length > 3) {
      steps = steps.slice(-3);
    }
  } else {
    steps = VIDEO_QUALITY_STEPS.slice(1, 3); // 360, 480
  }
  return [
    ...steps,
    {
      id: 'original',
      label: srcLabel || 'Original',
      maxEdge: null,
      videoBitsPerSecond: null,
      compress: false,
    },
  ];
}

export const PHOTO_FILTERS = [
  { id: 'original', css: 'none', labelKey: 'messenger.filterOriginal' },
  { id: 'warm', css: 'sepia(0.28) saturate(1.25) brightness(1.05)', labelKey: 'messenger.filterWarm' },
  { id: 'cool', css: 'saturate(0.9) hue-rotate(195deg) brightness(1.05)', labelKey: 'messenger.filterCool' },
  { id: 'mono', css: 'grayscale(1) contrast(1.05)', labelKey: 'messenger.filterMono' },
  { id: 'noir', css: 'grayscale(1) contrast(1.35) brightness(0.92)', labelKey: 'messenger.filterNoir' },
  { id: 'fade', css: 'contrast(0.88) brightness(1.1) saturate(0.75)', labelKey: 'messenger.filterFade' },
  { id: 'vivid', css: 'saturate(1.55) contrast(1.12)', labelKey: 'messenger.filterVivid' },
  { id: 'cartoon', css: 'contrast(1.45) saturate(1.35) brightness(1.05)', labelKey: 'messenger.filterCartoon' },
];

export function getPhotoFilter(id) {
  return PHOTO_FILTERS.find((f) => f.id === id) || PHOTO_FILTERS[0];
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error('Image load timeout'));
    }, 8000);
    img.onload = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error('Failed to load image'));
    };
    img.src = src;
  });
}

/**
 * Draw an HTMLImageElement / canvas / URL with optional CSS-like filter
 * onto a new canvas and return a JPEG File.
 */
export async function exportFilteredImage(source, {
  filterId = 'original',
  fileName = 'photo.jpg',
  quality = 0.92,
  maxEdge = 2560,
} = {}) {
  let base;
  if (source instanceof HTMLCanvasElement) {
    base = source;
  } else {
    const img = typeof source === 'string' ? await loadImage(source) : source;
    const w0 = img.naturalWidth || img.width || 1;
    const h0 = img.naturalHeight || img.height || 1;
    const scale = Math.min(1, maxEdge / Math.max(w0, h0));
    base = document.createElement('canvas');
    base.width = Math.max(1, Math.round(w0 * scale));
    base.height = Math.max(1, Math.round(h0 * scale));
    base.getContext('2d').drawImage(img, 0, 0, base.width, base.height);
  }

  const filter = getPhotoFilter(filterId);
  let canvas = base;
  if (filter.css && filter.css !== 'none') {
    canvas = document.createElement('canvas');
    canvas.width = base.width;
    canvas.height = base.height;
    const ctx = canvas.getContext('2d');
    ctx.filter = filter.css;
    ctx.drawImage(base, 0, 0);
    ctx.filter = 'none';
  }

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('toBlob failed'))),
      'image/jpeg',
      quality,
    );
  });
  const name = `${String(fileName || 'photo.jpg').replace(/\.[^.]+$/, '')}.jpg`;
  return {
    file: new File([blob], name, { type: 'image/jpeg' }),
    width: canvas.width,
    height: canvas.height,
    previewUrl: URL.createObjectURL(blob),
  };
}

function pickRecorderMime() {
  const candidates = [
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const m of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) return m;
  }
  return '';
}

/**
 * Re-encode a video segment (and optionally strip audio) via canvas + MediaRecorder.
 * Falls back by rejecting so caller can send the original file.
 */
export function remuxVideoSegment(srcUrl, {
  start = 0,
  end = null,
  mute = false,
  playbackRate = 1,
  fileName = 'video.mp4',
  onProgress = null,
  videoBitsPerSecond = 2_500_000,
  maxEdge = null,
} = {}) {
  const speed = Math.max(0.25, Math.min(4, Number(playbackRate) || 1));
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    let recorder = null;
    let stream = null;
    let raf = 0;
    let pollTimer = 0;
    let hardTimer = 0;
    let seekTimer = 0;
    let canvas = null;
    let ctx = null;
    let finished = false;
    let started = false;
    const chunks = [];

    const cleanup = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = 0;
      if (hardTimer) clearTimeout(hardTimer);
      hardTimer = 0;
      if (seekTimer) clearTimeout(seekTimer);
      seekTimer = 0;
      try { video.pause(); } catch (e) { /* noop */ }
      try { video.removeAttribute('src'); video.load(); } catch (e) { /* noop */ }
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        stream = null;
      }
    };

    const fail = (err) => {
      if (finished) return;
      finished = true;
      cleanup();
      reject(err instanceof Error ? err : new Error(String(err || 'remux failed')));
    };

    const done = (file, meta) => {
      if (finished) return;
      finished = true;
      cleanup();
      resolve({ file, ...meta });
    };

    video.onerror = () => fail(new Error('Video load failed'));

    const onMeta = async () => {
      if (started || finished) return;
      started = true;
      try {
        const duration = Number(video.duration) || 0;
        if (!Number.isFinite(duration) || duration <= 0) {
          fail(new Error('Invalid video duration'));
          return;
        }
        const t0 = Math.max(0, Math.min(duration - 0.05, Number(start) || 0));
        let t1 = end == null || end === '' ? duration : Number(end);
        if (!Number.isFinite(t1) || t1 <= t0) t1 = duration;
        t1 = Math.min(duration, Math.max(t0 + 0.1, t1));

        const maxWaitMs = Math.max(15000, Math.round(((t1 - t0) / speed) * 1000) + 10000);
        hardTimer = setTimeout(() => fail(new Error('Video export timeout')), maxWaitMs);

        const srcW = video.videoWidth || 640;
        const srcH = video.videoHeight || 360;
        let w = srcW;
        let h = srcH;
        const edge = Number(maxEdge) || 0;
        if (edge > 0 && Math.max(srcW, srcH) > edge) {
          const scale = edge / Math.max(srcW, srcH);
          w = Math.max(2, Math.round((srcW * scale) / 2) * 2);
          h = Math.max(2, Math.round((srcH * scale) / 2) * 2);
        }
        canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        ctx = canvas.getContext('2d');
        stream = canvas.captureStream(30);

        if (!mute) {
          try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
              const actx = new AudioCtx();
              const source = actx.createMediaElementSource(video);
              const dest = actx.createMediaStreamDestination();
              source.connect(dest);
              dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
              video.muted = true;
              if (actx.state === 'suspended') {
                await Promise.race([
                  actx.resume(),
                  new Promise((r) => setTimeout(r, 400)),
                ]);
              }
            }
          } catch (e) {
            // Silent remux if audio graph fails.
          }
        }

        const mime = pickRecorderMime();
        if (!mime || typeof MediaRecorder === 'undefined') {
          fail(new Error('MediaRecorder unsupported'));
          return;
        }

        const bits = Math.max(400_000, Number(videoBitsPerSecond) || 2_500_000);
        recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bits });
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size) chunks.push(e.data);
        };
        recorder.onerror = () => fail(new Error('Recorder error'));
        recorder.onstop = () => {
          if (!chunks.length) {
            fail(new Error('Empty recording'));
            return;
          }
          const blob = new Blob(chunks, { type: mime.split(';')[0] });
          const ext = mime.includes('mp4') ? 'mp4' : 'webm';
          const base = String(fileName || 'video').replace(/\.[^.]+$/, '');
          const file = new File([blob], `${base}.${ext}`, { type: blob.type });
          done(file, {
            width: w,
            height: h,
            duration: Math.max(1, Math.round((t1 - t0) / speed)),
            previewUrl: URL.createObjectURL(blob),
            mime: blob.type,
          });
        };

        const stopRec = () => {
          if (finished) return;
          if (recorder && recorder.state !== 'inactive') {
            try { recorder.stop(); } catch (e) { fail(e); }
          }
        };

        const draw = () => {
          if (finished) return;
          if (video.ended || video.currentTime >= t1 - 0.04) {
            try { ctx.drawImage(video, 0, 0, w, h); } catch (e) { /* noop */ }
            stopRec();
            return;
          }
          try { ctx.drawImage(video, 0, 0, w, h); } catch (e) { /* noop */ }
          if (typeof onProgress === 'function') {
            const span = t1 - t0;
            const pct = span > 0 ? Math.min(99, Math.round(((video.currentTime - t0) / span) * 100)) : 0;
            onProgress(pct);
          }
          raf = requestAnimationFrame(draw);
        };

        video.onended = () => stopRec();

        let began = false;
        const beginRecord = async () => {
          if (began || finished) return;
          began = true;
          if (seekTimer) { clearTimeout(seekTimer); seekTimer = 0; }
          video.onseeked = null;
          try {
            video.playbackRate = speed;
            recorder.start(200);
            await video.play();
            draw();
            pollTimer = setInterval(() => {
              if (finished) return;
              if (video.ended || video.currentTime >= t1 - 0.04) stopRec();
            }, 150);
          } catch (e) {
            fail(e);
          }
        };

        if (Math.abs((video.currentTime || 0) - t0) < 0.05) {
          beginRecord();
        } else {
          video.onseeked = beginRecord;
          seekTimer = setTimeout(beginRecord, 600);
          video.currentTime = t0;
        }
      } catch (e) {
        fail(e);
      }
    };

    video.onloadedmetadata = onMeta;
    video.src = srcUrl;
    if (video.readyState >= 1) onMeta();
  });
}

/** True when video needs client remux (trimmed or playback speed changed). */
export function videoNeedsRemux({ start, end, duration, playbackRate = 1 }) {
  const spd = Number(playbackRate) || 1;
  if (Math.abs(spd - 1) > 0.05) return true;
  const d = Number(duration) || 0;
  if (d <= 0) return false;
  const s = Math.max(0, Number(start) || 0);
  const e = end == null || end === '' ? d : Number(end);
  return s > 0.15 || (Number.isFinite(e) && e < d - 0.15);
}

/** Remux only when trimming or changing speed; untouched videos send immediately. */
export function videoNeedsProcessing({ start, end, duration, playbackRate = 1 }) {
  return videoNeedsRemux({ start, end, duration, playbackRate });
}

/** Human resolution label like Telegram (1080, 720, 480…). */
export function resolutionLabel(width, height) {
  const w = Number(width) || 0;
  const h = Number(height) || 0;
  const edge = Math.max(w, h);
  if (edge >= 2000) return '1440';
  if (edge >= 1600) return '1080';
  if (edge >= 1100) return '720';
  if (edge >= 700) return '480';
  if (edge >= 400) return '360';
  if (edge > 0) return String(Math.round(edge));
  return '';
}

function clampEdge(width, height, maxEdge) {
  const w = Number(width) || 0;
  const h = Number(height) || 0;
  if (!w || !h || !maxEdge) return { width: w || null, height: h || null };
  const scale = Math.min(1, maxEdge / Math.max(w, h));
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
  };
}

/**
 * Estimate output size / resolution for the quality picker (Telegram-style).
 * These are approximate client-side estimates before actual encode.
 */
export function estimateMediaOutput({
  type = 'photo',
  originalSize = 0,
  width = null,
  height = null,
  duration = null,
  trimStart = 0,
  trimEnd = null,
  compress = true,
  qualityPreset = null,
} = {}) {
  const srcSize = Math.max(0, Number(originalSize) || 0);
  const fullDur = Math.max(0, Number(duration) || 0);
  const t0 = Math.max(0, Number(trimStart) || 0);
  const t1 = trimEnd == null || trimEnd === ''
    ? fullDur
    : Math.max(t0, Number(trimEnd) || fullDur);
  const clipDur = fullDur > 0 ? Math.max(0.4, t1 - t0) : 0;
  const trimRatio = fullDur > 0 ? Math.min(1, clipDur / fullDur) : 1;

  if (type === 'photo') {
    const opts = compress ? PHOTO_QUALITY_COMPRESSED : PHOTO_QUALITY_ORIGINAL;
    const dims = clampEdge(width, height, opts.maxEdge);
    let size = srcSize;
    if (compress) {
      // Typical JPEG recompress + downscale for camera photos.
      const areaScale = (dims.width && width)
        ? (dims.width * dims.height) / Math.max(1, width * height)
        : 0.45;
      size = Math.max(28_000, Math.round(srcSize * Math.min(0.55, 0.18 + areaScale * 0.55)));
    }
    return {
      size,
      width: dims.width,
      height: dims.height,
      label: resolutionLabel(dims.width, dims.height) || (compress ? 'HD' : 'Original'),
      bitsPerSecond: null,
      duration: null,
    };
  }

  // video
  const isCompressed = qualityPreset ? qualityPreset.compress !== false : !!compress;
  const opts = qualityPreset || (isCompressed ? VIDEO_COMPRESS : VIDEO_ORIGINAL);
  const dims = clampEdge(width, height, opts.maxEdge);
  const rawTrimSize = srcSize > 0 ? Math.max(48_000, Math.round(srcSize * trimRatio)) : 0;
  let size;
  if (!isCompressed) {
    if (rawTrimSize > 0) {
      size = rawTrimSize;
    } else {
      const bps = (opts.videoBitsPerSecond || 2_500_000) + 128_000;
      const dur = clipDur || fullDur || 1;
      size = Math.max(48_000, Math.round((bps / 8) * dur));
    }
  } else {
    const bps = (opts.videoBitsPerSecond || 1_200_000) + 96_000;
    const dur = clipDur || fullDur || 1;
    const estByBps = Math.max(48_000, Math.round((bps / 8) * dur));
    if (rawTrimSize > 0) {
      const ratioScale = opts.maxEdge && Math.max(width || 0, height || 0) > opts.maxEdge
        ? Math.min(0.85, Math.pow(opts.maxEdge / Math.max(width, height), 1.4))
        : 0.72;
      const capped = Math.max(48_000, Math.round(rawTrimSize * ratioScale));
      size = Math.min(estByBps, capped);
    } else {
      size = estByBps;
    }
  }
  return {
    size,
    width: dims.width,
    height: dims.height,
    label: (qualityPreset?.label)
      || resolutionLabel(dims.width, dims.height)
      || (isCompressed ? String(opts.maxEdge || 720) : 'Original'),
    bitsPerSecond: opts.videoBitsPerSecond || null,
    duration: clipDur || fullDur || null,
  };
}


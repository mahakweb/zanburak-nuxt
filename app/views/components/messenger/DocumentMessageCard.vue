<template>
  <div
    class="doc-card"
    :class="[isMine ? 'is-mine' : 'is-other', isUploading ? 'is-uploading' : '']"
    data-media-interactive
  >
    <div
      class="doc-row"
      dir="ltr"
      :class="{ 'is-button': !isUploading }"
      :role="isUploading ? undefined : 'button'"
      :tabindex="isUploading ? undefined : 0"
      :title="fileName"
      @click="onOpen"
      @keydown.enter.prevent="onOpen"
      @keydown.space.prevent="onOpen"
    >
      <!-- Telegram: circular format-colored badge (or side thumb for image/PDF files) -->
      <span
        class="doc-icon"
        :class="{
          'is-error': loadFailed,
          'has-img': showImageThumb || showVideoThumb,
          'has-pdf-thumb': showPdfThumb,
        }"
        :style="!loadFailed && !showImageThumb && !showVideoThumb && !showPdfThumb ? { background: formatMeta.bg } : undefined"
        aria-hidden="true"
      >
        <img
          v-if="showImageThumb"
          :src="effectiveImgSrc"
          alt=""
          class="doc-thumb-img"
          :class="{ 'is-blur': !isDownloaded }"
          draggable="false"
          @error="imgBroken = true"
        />
        <img
          v-else-if="showVideoThumb"
          :src="effectiveVideoThumbSrc"
          alt=""
          class="doc-thumb-img"
          :class="{ 'is-blur': !isDownloaded }"
          draggable="false"
          @error="videoThumbBroken = true"
        />
        <template v-else-if="showPdfThumb">
          <img
            :src="pdfThumbSrc"
            alt=""
            class="doc-thumb-img doc-thumb-img--pdf"
            draggable="false"
            @error="pdfThumbBroken = true"
          />
          <span class="doc-pdf-thumb-badge">PDF</span>
        </template>
        <UploadProgressRing
          v-if="isUploading"
          size="sm"
          :percent="uploadPercent"
          cancelable
          :cancel-label="$t('messenger.cancelUpload')"
          @cancel="onCancelUpload"
        />
        <UploadProgressRing
          v-else-if="downloading"
          size="sm"
          :percent="downloadPercent"
          cancelable
          :cancel-label="$t('messenger.cancel')"
          @cancel="onCancelDownload"
        />
        <template v-else-if="showImageThumb">
          <SolarIcon v-if="!isDownloaded" name="download" class="doc-glyph doc-glyph--overlay" />
        </template>
        <template v-else-if="showVideoThumb">
          <SolarIcon v-if="!isDownloaded" name="download" class="doc-glyph doc-glyph--overlay" />
          <svg v-else class="doc-glyph doc-glyph--overlay" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M8 5.14v14l11-7-11-7z" />
          </svg>
        </template>
        <template v-else-if="showPdfThumb" />
        <SolarIcon v-else-if="isVideoFile && !isDownloaded" name="download" class="doc-glyph" />
        <template v-else-if="formatMeta.badge">
          <span class="doc-format-badge">
            <svg class="doc-format-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            <span class="doc-format-tag">{{ formatMeta.badge }}</span>
          </span>
        </template>
        <SolarIcon v-else :name="formatMeta.icon || 'doc'" class="doc-glyph" />
      </span>

      <span class="doc-meta min-w-0 flex-1 text-start">
        <span class="doc-name" dir="ltr" lang="en" :title="fileName">
          <span class="doc-basename">{{ displayBaseName }}</span><span
            v-if="extSuffix"
            class="doc-filesuffix"
          >{{ extSuffix }}</span>
        </span>
        <span v-if="loadFailed" class="doc-sub is-err" dir="auto">{{ $t('messenger.mediaDownloadFailed') }}</span>
        <span v-else-if="sizeLabel || extUpper" class="doc-sub" dir="ltr" lang="en">
          <span v-if="sizeLabel">{{ sizeLabel }}</span><span
            v-if="sizeLabel && extUpper"
            class="doc-sub-sep"
          > · </span><span v-if="extUpper" class="doc-sub-ext">{{ extUpper }}</span>
        </span>
      </span>

      <!-- Context menu trigger — opposite the icon, no background -->
      <button
        v-if="showMenuBtn && !isUploading"
        type="button"
        class="doc-menu-btn"
        data-msg-menu-hit
        :aria-label="$t('messenger.more')"
        @click.stop.prevent="onOpenMenu"
      >
        <SolarIcon name="moreDotsVertical" class="doc-menu-ico" />
      </button>
    </div>

    <div v-if="showCaption" class="doc-caption whitespace-pre-wrap break-words" dir="auto">
      <template v-for="(part, i) in captionParts" :key="'dc'+i">
        <a
          v-if="part.type === 'link'"
          :href="part.href"
          class="msg-body-link"
          rel="noopener noreferrer"
          @click="$emit('open-link', part, $event)"
        >{{ part.text }}</a>
        <span v-else>{{ part.text }}</span>
      </template>
    </div>

    <!-- In-app PDF viewer from cache (canvas-rendered for mobile & desktop, no OS download) -->
    <Teleport to="body">
      <div
        v-if="pdfViewerOpen && pdfViewerSrc"
        class="doc-pdf-viewer-backdrop"
        role="dialog"
        aria-modal="true"
        :aria-label="fileName"
        @click.self="closePdfViewer"
      >
        <div class="doc-pdf-viewer-bar" dir="ltr">
          <span class="doc-pdf-viewer-title" :title="fileName">{{ fileName }}</span>
          <span v-if="pdfViewerPages > 0" class="doc-pdf-viewer-count">{{ pdfViewerPages }}p</span>
          <div class="doc-pdf-viewer-actions">
            <a
              :href="pdfViewerSrc"
              target="_blank"
              rel="noopener noreferrer"
              class="doc-pdf-viewer-btn"
              :title="$t('messenger.open') || 'Open'"
            >
              <SolarIcon name="forward" class="doc-pdf-viewer-ico" />
            </a>
            <button
              type="button"
              class="doc-pdf-viewer-btn"
              :aria-label="$t('messenger.close') || 'Close'"
              @click="closePdfViewer"
            >
              <SolarIcon name="close" class="doc-pdf-viewer-ico" />
            </button>
          </div>
        </div>
        <div ref="pdfViewerContainer" class="doc-pdf-viewer-pages">
          <div v-if="pdfViewerLoading" class="doc-pdf-viewer-status">
            <span class="doc-pdf-viewer-spinner" />
          </div>
          <div v-else-if="pdfViewerError" class="doc-pdf-viewer-status">
            <a
              :href="pdfViewerSrc"
              target="_blank"
              rel="noopener noreferrer"
              class="doc-pdf-viewer-fallback-btn"
            >{{ $t('messenger.open') || 'Open' }}</a>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script>
import { fileExtension, formatBytes } from './mediaHelpers';
import { formatMessageBody } from './messageFormat';
import { saveMediaToDevice, downloadMedia, getCachedBlobUrl, isMediaDownloaded, requiresBlobPlayback } from './mediaCache';
import { ensurePdfTypedBlobUrl, renderPdfPage1Thumbnail, renderPdfToViewer } from './pdfThumbnail';
import { shapeUiDigits } from './appearance';
import UploadProgressRing from './UploadProgressRing.vue';
import SolarIcon from './SolarIcon.vue';

export default {
  name: 'DocumentMessageCard',
  inject: {
    consumeChatAccessoryTap: { default: null },
  },
  components: { UploadProgressRing, SolarIcon },
  props: {
    message: { type: Object, required: true },
    isMine: { type: Boolean, default: false },
    hideCaption: { type: Boolean, default: false },
    showMenuBtn: { type: Boolean, default: false },
  },
  emits: ['open-link', 'open-lightbox', 'cancel-upload', 'open-menu'],
  data() {
    return {
      opening: false,
      downloading: false,
      downloadPercent: 0,
      downloadController: null,
      loadFailed: false,
      cachedSrc: '',
      thumbSrc: '',
      imgBroken: false,
      videoFrameThumb: '',
      videoThumbBroken: false,
      pdfThumbSrc: '',
      pdfThumbBroken: false,
      downloadedFlag: false,
      pdfViewerOpen: false,
      pdfViewerSrc: '',
      pdfViewerLoading: false,
      pdfViewerError: false,
      pdfViewerPages: 0,
      pdfViewerAbort: null,
      pdfViewerDoc: null,
      hydrateRetryTimer: null,
    };
  },
  computed: {
    meta() {
      return this.message?.meta || {};
    },
    isUploading() {
      return !!(this.message?.pending && !this.message?.failed);
    },
    uploadPercent() {
      const p = Number(this.message?.upload_progress);
      if (!Number.isFinite(p)) return 0;
      return Math.max(0, Math.min(99, Math.round(p)));
    },
    fileName() {
      return this.meta.name || this.$t('messenger.mediaFile');
    },
    ext() {
      return this.meta.ext || fileExtension(this.fileName) || '';
    },
    baseName() {
      const name = String(this.fileName || '');
      if (!this.ext) return name;
      const suffix = `.${this.ext}`;
      if (name.toLowerCase().endsWith(suffix.toLowerCase())) {
        return name.slice(0, -suffix.length);
      }
      return name;
    },
    /** Single-line name with middle ellipsis when too long; extension always kept. */
    displayBaseName() {
      const raw = String(this.baseName || '');
      const max = 22;
      let out = raw;
      if (raw.length > max) {
        const keep = max - 1;
        const head = Math.ceil(keep / 2);
        const tail = Math.floor(keep / 2);
        out = `${raw.slice(0, head)}…${raw.slice(-tail)}`;
      }
      return shapeUiDigits(out, 'message');
    },
    extSuffix() {
      if (!this.ext) return '';
      return shapeUiDigits(`.${String(this.ext).toLowerCase()}`, 'message');
    },
    extUpper() {
      return this.ext ? shapeUiDigits(String(this.ext).toUpperCase(), 'message') : '';
    },
    extLower() {
      return String(this.ext || '').toLowerCase();
    },
    isPdfFile() {
      return this.extLower === 'pdf' || String(this.meta.mime || '').toLowerCase() === 'application/pdf';
    },
    isImageFile() {
      const e = this.extLower;
      if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg', 'avif', 'ico'].includes(e)) return true;
      const mime = String(this.meta.mime || '').toLowerCase();
      return mime.startsWith('image/') && !mime.includes('tiff');
    },
    isVideoFile() {
      const e = this.extLower;
      if (['mp4', 'mov', 'avi', 'mkv', 'webm', 'm4v', '3gp', 'flv'].includes(e)) return true;
      const mime = String(this.meta.mime || '').toLowerCase();
      return mime.startsWith('video/');
    },
    formatMeta() {
      const e = this.extLower;
      if (this.isPdfFile) return { kind: 'pdf', bg: '#e53935', badge: 'PDF' };
      if (['doc', 'docx', 'odt', 'rtf'].includes(e)) return { kind: 'word', bg: '#2b579a', badge: 'W' };
      if (['xls', 'xlsx', 'csv', 'ods'].includes(e)) return { kind: 'excel', bg: '#217346', badge: 'X' };
      if (['ppt', 'pptx', 'odp'].includes(e)) return { kind: 'ppt', bg: '#d24726', badge: 'P' };
      if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2'].includes(e)) return { kind: 'archive', bg: '#d97706', badge: 'ZIP' };
      if (['apk', 'exe', 'dmg', 'msi'].includes(e)) return { kind: 'app', bg: '#16a34a', badge: e.toUpperCase().slice(0, 3) };
      if (['js', 'ts', 'jsx', 'tsx', 'vue', 'py', 'php', 'java', 'c', 'cpp', 'cs', 'go', 'rs', 'rb', 'html', 'css', 'scss', 'json', 'xml', 'yaml', 'yml', 'sql', 'sh'].includes(e)) {
        return { kind: 'code', bg: '#4f46e5', badge: '</>' };
      }
      if (['txt', 'md', 'log'].includes(e)) return { kind: 'text', bg: '#0d9488', icon: 'doc' };
      if (['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac'].includes(e)) return { kind: 'audio', bg: '#9333ea', icon: 'audioLinear' };
      if (['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(e)) return { kind: 'video', bg: '#db2777', icon: 'videoLinear' };
      if (this.isImageFile) return { kind: 'image', bg: '#0284c7', icon: 'photoLinear' };
      return { kind: 'other', bg: 'var(--tg-blue, #3390ec)', icon: 'doc' };
    },
    isDownloaded() {
      if (this.downloadedFlag || this.cachedSrc) return true;
      const local = this.meta.local_url;
      if (local && (String(local).startsWith('blob:') || String(local).startsWith('data:'))) return true;
      const u = this.downloadUrl;
      return !!(u && isMediaDownloaded(u, this.message));
    },
    effectiveImgSrc() {
      if (!this.isImageFile) return '';
      if (this.cachedSrc) return this.cachedSrc;
      const local = this.meta.local_url;
      if (local && (String(local).startsWith('blob:') || String(local).startsWith('data:'))) return local;
      if (this.thumbSrc) return this.thumbSrc;
      if (this.meta.thumb_url && !requiresBlobPlayback(this.meta.thumb_url, this.message)) return this.meta.thumb_url;
      const u = this.downloadUrl;
      if (u && !requiresBlobPlayback(u, this.message)) return u;
      return '';
    },
    showImageThumb() {
      return this.isImageFile && !!this.effectiveImgSrc && !this.imgBroken;
    },
    effectiveVideoThumbSrc() {
      if (!this.isVideoFile) return '';
      if (this.thumbSrc) return this.thumbSrc;
      if (this.videoFrameThumb) return this.videoFrameThumb;
      if (this.meta.local_cover) return this.meta.local_cover;
      if (this.meta.cover_url && !requiresBlobPlayback(this.meta.cover_url, this.message)) return this.meta.cover_url;
      if (this.meta.thumb_url && !requiresBlobPlayback(this.meta.thumb_url, this.message)) return this.meta.thumb_url;
      return '';
    },
    showVideoThumb() {
      return this.isVideoFile && !!this.effectiveVideoThumbSrc && !this.videoThumbBroken;
    },
    showPdfThumb() {
      return this.isPdfFile && this.isDownloaded && !!this.pdfThumbSrc && !this.pdfThumbBroken;
    },
    sizeLabel() {
      return this.meta.size != null ? formatBytes(this.meta.size) : '';
    },
    caption() {
      return (this.message?.body || '').trim();
    },
    showCaption() {
      return !!this.caption && !this.hideCaption;
    },
    captionParts() {
      return formatMessageBody(this.caption);
    },
    downloadUrl() {
      const u = this.meta.url || this.meta.local_url || '';
      if (!u || String(u).startsWith('blob:')) return this.meta.url || '';
      return u;
    },
  },
  watch: {
    'message.id': {
      immediate: true,
      handler() {
        this.hydratePreview();
      },
    },
    'meta.url'() {
      this.hydratePreview();
    },
    'meta.local_url'() {
      this.hydratePreview();
    },
    'message.pending'(val, oldVal) {
      if (oldVal && !val) this.hydratePreview();
    },
  },
  beforeUnmount() {
    this.closePdfViewer();
    if (this.hydrateRetryTimer) {
      clearTimeout(this.hydrateRetryTimer);
      this.hydrateRetryTimer = null;
    }
    if (this.downloadController) {
      try { this.downloadController.abort(); } catch (e) { /* noop */ }
      this.downloadController = null;
    }
  },
  methods: {
    async maybeRenderPdfThumb(src) {
      if (!this.isPdfFile || !src) return;
      this.pdfThumbBroken = false;
      const cacheKey = this.downloadUrl || src;
      const thumb = await renderPdfPage1Thumbnail(src, cacheKey);
      if (thumb) {
        this.pdfThumbSrc = thumb;
      }
    },
    async maybeExtractVideoThumb(src) {
      if (!this.isVideoFile || !src || typeof document === 'undefined') return;
      if (this.thumbSrc || this.videoFrameThumb || this.meta?.cover_url || this.meta?.thumb_url) return;
      try {
        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.preload = 'metadata';
        video.src = src;
        await new Promise((resolve) => {
          video.onloadeddata = resolve;
          video.onerror = resolve;
          setTimeout(resolve, 1200);
        });
        await new Promise((resolve) => {
          video.onseeked = resolve;
          try { video.currentTime = 0.15; } catch { resolve(); }
          setTimeout(resolve, 400);
        });
        const vw = video.videoWidth || 0;
        const vh = video.videoHeight || 0;
        if (!vw || !vh) return;
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const side = Math.min(vw, vh);
        const sx = (vw - side) / 2;
        const sy = (vh - side) / 2;
        ctx.drawImage(video, sx, sy, side, side, 0, 0, 128, 128);
        this.videoFrameThumb = canvas.toDataURL('image/jpeg', 0.8);
      } catch (e) { /* noop */ }
    },
    async hydratePreview(retried = false) {
      this.imgBroken = false;
      this.videoThumbBroken = false;
      this.pdfThumbBroken = false;
      const url = this.downloadUrl;
      const local = this.meta?.local_url;
      const localReady = local && (String(local).startsWith('blob:') || String(local).startsWith('data:')) ? local : '';

      if (url && (this.isPdfFile || this.isImageFile || this.isVideoFile)) {
        try {
          const cached = await getCachedBlobUrl(url, this.message);
          if (cached) {
            this.cachedSrc = cached;
            this.downloadedFlag = true;
            if (this.isPdfFile) {
              this.maybeRenderPdfThumb(cached);
            } else if (this.isVideoFile) {
              this.maybeExtractVideoThumb(cached);
            }
            return;
          }
        } catch (e) { /* noop */ }
      }
      if (this.isVideoFile) {
        if (localReady) {
          this.maybeExtractVideoThumb(localReady);
        }
        const vThumb = this.meta?.cover_url || this.meta?.thumb_url;
        if (vThumb && requiresBlobPlayback(vThumb, this.message)) {
          try {
            const cachedThumb = await getCachedBlobUrl(vThumb, this.message, true);
            if (cachedThumb) {
              this.thumbSrc = cachedThumb;
              return;
            }
            const dlThumb = await downloadMedia(vThumb, { message: this.message, isThumb: true });
            if (dlThumb?.blobUrl) this.thumbSrc = dlThumb.blobUrl;
          } catch (e) { /* noop */ }
        }
      }
      if (this.isPdfFile) {
        const directReady = !localReady && url && !requiresBlobPlayback(url, this.message) && this.isDownloaded ? url : '';
        const readySrc = localReady || directReady;
        if (readySrc) {
          this.maybeRenderPdfThumb(readySrc);
        } else if (!retried && url && (this.isMine || this.isDownloaded)) {
          if (this.hydrateRetryTimer) clearTimeout(this.hydrateRetryTimer);
          this.hydrateRetryTimer = setTimeout(() => {
            this.hydrateRetryTimer = null;
            this.hydratePreview(true);
          }, 220);
        }
      }
      if (this.isImageFile && !localReady && !retried && url && (this.isMine || this.isDownloaded)) {
        if (this.hydrateRetryTimer) clearTimeout(this.hydrateRetryTimer);
        this.hydrateRetryTimer = setTimeout(() => {
          this.hydrateRetryTimer = null;
          this.hydratePreview(true);
        }, 220);
      }
      if (this.isImageFile && this.meta?.thumb_url && requiresBlobPlayback(this.meta.thumb_url, this.message)) {
        try {
          const cachedThumb = await getCachedBlobUrl(this.meta.thumb_url, this.message, true);
          if (cachedThumb) {
            this.thumbSrc = cachedThumb;
            return;
          }
          const dlThumb = await downloadMedia(this.meta.thumb_url, { message: this.message, isThumb: true });
          if (dlThumb?.blobUrl) this.thumbSrc = dlThumb.blobUrl;
        } catch (e) { /* noop */ }
      }
    },
    onCancelUpload() {
      this.$emit('cancel-upload', this.message);
    },
    onCancelDownload() {
      if (this.downloadController) {
        try { this.downloadController.abort(); } catch (e) { /* noop */ }
        this.downloadController = null;
      }
      this.downloading = false;
      this.downloadPercent = 0;
      this.opening = false;
    },
    onOpenMenu(event) {
      if (!this.showMenuBtn || this.isUploading) return;
      this.$emit('open-menu', { event, message: this.message });
    },
    onPdfViewerKeydown(e) {
      if (e?.key === 'Escape') this.closePdfViewer();
    },
    async openPdfViewer(src) {
      if (!src) return;
      this.closePdfViewer();
      this.pdfViewerSrc = src;
      this.pdfViewerOpen = true;
      this.pdfViewerLoading = true;
      this.pdfViewerError = false;
      this.pdfViewerPages = 0;
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      this.pdfViewerAbort = ctrl;
      if (typeof window !== 'undefined') {
        window.addEventListener('keydown', this.onPdfViewerKeydown);
      }
      await this.$nextTick();
      const container = this.$refs.pdfViewerContainer;
      if (!container || ctrl?.signal?.aborted) return;
      try {
        const pdf = await renderPdfToViewer(src, container, {
          signal: ctrl?.signal || null,
          onMeta: ({ numPages }) => {
            if (!ctrl?.signal?.aborted) this.pdfViewerPages = numPages || 0;
          },
        });
        if (!ctrl?.signal?.aborted) {
          this.pdfViewerDoc = pdf;
        } else if (pdf?.destroy) {
          try { await pdf.destroy(); } catch (e) { /* noop */ }
        }
      } catch (e) {
        if (!ctrl?.signal?.aborted) {
          this.pdfViewerError = true;
        }
      } finally {
        if (!ctrl?.signal?.aborted) {
          this.pdfViewerLoading = false;
        }
      }
    },
    closePdfViewer() {
      if (this.pdfViewerAbort) {
        try { this.pdfViewerAbort.abort(); } catch (e) { /* noop */ }
        this.pdfViewerAbort = null;
      }
      if (this.pdfViewerDoc?.destroy) {
        try { this.pdfViewerDoc.destroy(); } catch (e) { /* noop */ }
        this.pdfViewerDoc = null;
      }
      this.pdfViewerOpen = false;
      this.pdfViewerSrc = '';
      this.pdfViewerLoading = false;
      this.pdfViewerError = false;
      this.pdfViewerPages = 0;
      if (typeof window !== 'undefined') {
        window.removeEventListener('keydown', this.onPdfViewerKeydown);
      }
    },
    async resolveCachedPdfViewUrl(url) {
      let raw = '';
      if (this.cachedSrc) {
        raw = this.cachedSrc;
      } else {
        const local = this.meta.local_url;
        if (local && (String(local).startsWith('blob:') || String(local).startsWith('data:'))) {
          raw = local;
        } else if (url) {
          const cached = await getCachedBlobUrl(url, this.message).catch(() => null);
          if (cached) {
            this.cachedSrc = cached;
            raw = cached;
          } else if (!requiresBlobPlayback(url, this.message)) {
            raw = url;
          }
        }
      }
      return raw ? await ensurePdfTypedBlobUrl(raw) : '';
    },
    async resolveCachedImageViewUrl(url) {
      if (this.cachedSrc) return this.cachedSrc;
      const local = this.meta.local_url;
      if (local && (String(local).startsWith('blob:') || String(local).startsWith('data:'))) {
        return local;
      }
      if (url) {
        const cached = await getCachedBlobUrl(url, this.message).catch(() => null);
        if (cached) {
          this.cachedSrc = cached;
          return cached;
        }
        if (!requiresBlobPlayback(url, this.message)) return url;
      }
      return '';
    },
    async onOpen() {
      if (this.isUploading || this.opening || this.downloading) return;
      const url = this.downloadUrl || this.meta.local_url;
      if (!url) return;

      // Image or video sent as file: once downloaded/cached, open in our in-app gallery player without re-downloading.
      if ((this.isImageFile || this.isVideoFile) && this.isDownloaded) {
        const viewUrl = await this.resolveCachedImageViewUrl(url);
        if (viewUrl) {
          this.$emit('open-lightbox', {
            src: viewUrl,
            type: this.isVideoFile ? 'video' : 'photo',
            thumb: this.isVideoFile ? (this.effectiveVideoThumbSrc || '') : '',
            message: this.message,
            single: true,
          });
          return;
        }
      }

      // PDFs: once downloaded/cached, clicking opens from cache without re-downloading or saving to OS.
      // Saving to OS storage only happens via the context menu "Download" action.
      if (this.isPdfFile && this.isDownloaded) {
        const viewUrl = await this.resolveCachedPdfViewUrl(url);
        if (viewUrl) {
          this.openPdfViewer(viewUrl);
          return;
        }
      }

      this.opening = true;
      this.downloading = true;
      this.downloadPercent = 0;
      this.loadFailed = false;
      const ctrl = new AbortController();
      this.downloadController = ctrl;
      try {
        if (String(url).startsWith('blob:')) {
          if (this.isImageFile || this.isVideoFile) {
            this.$emit('open-lightbox', {
              src: url,
              type: this.isVideoFile ? 'video' : 'photo',
              thumb: this.isVideoFile ? (this.effectiveVideoThumbSrc || '') : '',
              message: this.message,
              single: true,
            });
            return;
          }
          if (this.isPdfFile) {
            const typed = await ensurePdfTypedBlobUrl(url);
            this.openPdfViewer(typed || url);
            return;
          }
          const a = document.createElement('a');
          a.href = url;
          a.download = this.fileName;
          a.rel = 'noopener';
          document.body.appendChild(a);
          a.click();
          a.remove();
          return;
        }
        if (!this.isDownloaded) {
          const res = await downloadMedia(url, {
            message: this.message,
            signal: ctrl.signal,
            onProgress: (ratio) => {
              if (this.downloadController !== ctrl) return;
              this.downloadPercent = Math.max(1, Math.min(99, Math.round((Number(ratio) || 0) * 100)));
            },
          });
          if (ctrl.signal.aborted) return;
          const src = res?.blobUrl || (await getCachedBlobUrl(url, this.message));
          if (src) {
            this.cachedSrc = src;
            this.downloadedFlag = true;
            this.imgBroken = false;
            this.videoThumbBroken = false;
            if (this.isPdfFile) {
              this.maybeRenderPdfThumb(src);
            } else if (this.isVideoFile) {
              this.maybeExtractVideoThumb(src);
            }
            return;
          }
        }
        const ok = await saveMediaToDevice(url, this.fileName, this.message, {
          signal: ctrl.signal,
          onProgress: (ratio) => {
            if (this.downloadController !== ctrl) return;
            this.downloadPercent = Math.max(1, Math.min(99, Math.round((Number(ratio) || 0) * 100)));
          },
        });
        if (!ok && !ctrl.signal.aborted) this.loadFailed = true;
        else if (ok) {
          this.downloadedFlag = true;
          const cached = await getCachedBlobUrl(url, this.message).catch(() => null);
          if (cached) this.cachedSrc = cached;
        }
      } catch (e) {
        if (e?.name !== 'AbortError') {
          this.loadFailed = true;
        }
      } finally {
        if (this.downloadController === ctrl) {
          this.downloadController = null;
        }
        this.downloading = false;
        this.downloadPercent = 0;
        this.opening = false;
      }
    },
  },
};
</script>

<style scoped>
/* Telegram-style: flat row inside the message bubble — no nested card. */
.doc-card {
  min-width: 210px;
  max-width: min(280px, 72vw);
}
.doc-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10px;
  width: 100%;
  color: inherit;
  text-align: start;
  direction: ltr;
}
.doc-row.is-button {
  cursor: pointer;
}
.doc-row:not(.is-button) {
  cursor: default;
}

/* Circular badge — Telegram theme accent file icon */
.doc-icon {
  position: relative;
  overflow: hidden;
  width: 42px;
  height: 42px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--tg-on-accent, #fff);
  background: var(--tg-blue, #3390ec);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
  transition: background-color 0.18s ease, color 0.18s ease;
}
.doc-icon.has-img {
  background: rgba(15, 23, 42, 0.12);
}
.doc-icon.has-pdf-thumb {
  width: 64px;
  height: 64px;
  border-radius: 10px;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
}
.doc-thumb-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: filter 0.2s ease, transform 0.2s ease;
}
.doc-thumb-img--pdf {
  object-position: top center;
}
.doc-pdf-thumb-badge {
  position: absolute;
  left: 4px;
  bottom: 4px;
  z-index: 2;
  padding: 1px 5px;
  border-radius: 5px;
  background: rgba(15, 23, 42, 0.72);
  color: #ffffff;
  font-size: 9.5px;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: 0.02em;
  pointer-events: none;
}
.doc-thumb-img.is-blur {
  filter: blur(5px) saturate(0.9);
  transform: scale(1.12);
}
.doc-glyph--overlay {
  position: relative;
  z-index: 2;
  color: #fff;
  filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.65));
}
.doc-format-badge {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
}
.doc-format-svg {
  width: 22px;
  height: 22px;
  opacity: 0.92;
}
.doc-format-tag {
  position: absolute;
  bottom: 2px;
  font-size: 6.5px;
  font-weight: 800;
  letter-spacing: 0.02em;
  line-height: 1;
  padding: 1px 2px;
  border-radius: 2px;
  background: rgba(0, 0, 0, 0.28);
  color: #fff;
}
.doc-icon.is-error {
  background: #e11d48 !important;
  color: #fff;
}
.doc-glyph {
  width: 18px;
  height: 18px;
  display: block;
  color: inherit;
}

.doc-name {
  display: flex;
  align-items: baseline;
  min-width: 0;
  max-width: 100%;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.25;
  color: inherit;
  white-space: nowrap;
  overflow: hidden;
}
.doc-basename {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  direction: ltr;
  unicode-bidi: isolate;
}
.doc-filesuffix {
  flex-shrink: 0;
  white-space: nowrap;
}
.doc-sub {
  display: block;
  margin-top: 3px;
  font-size: 12px;
  line-height: 1.25;
  opacity: 0.85;
  font-weight: 600;
  color: inherit;
  white-space: nowrap;
  letter-spacing: 0.01em;
}
.doc-sub.is-err {
  color: #e11d48;
  opacity: 1;
  font-size: 11px;
  font-weight: 700;
}
.doc-sub-ext {
  font-weight: 600;
  letter-spacing: 0.02em;
}
.doc-caption {
  margin-top: 6px;
  font-size: 14px;
  line-height: 1.35;
}

.doc-menu-btn {
  flex-shrink: 0;
  width: 26px;
  height: 28px;
  margin: 0;
  margin-left: auto; /* keep name glued to icon; push ⋮ to the far edge */
  margin-right: -10px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  opacity: 0.55;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: opacity 0.12s ease, transform 0.12s ease;
}
.doc-menu-btn:hover,
.doc-menu-btn:focus-visible {
  opacity: 0.9;
  outline: none;
}
.doc-menu-btn:active {
  transform: scale(0.92);
  opacity: 1;
}
.doc-menu-ico {
  width: 16px;
  height: 16px;
  display: block;
}
</style>

<style>
.doc-pdf-viewer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  background: rgba(15, 23, 42, 0.82);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}
.doc-pdf-viewer-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  background: rgba(15, 23, 42, 0.9);
  color: #f8fafc;
  flex-shrink: 0;
}
.doc-pdf-viewer-title {
  font-size: 14px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}
.doc-pdf-viewer-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.doc-pdf-viewer-btn {
  width: 34px;
  height: 34px;
  border-radius: 999px;
  border: 0;
  background: rgba(255, 255, 255, 0.12);
  color: #f8fafc;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  text-decoration: none;
}
.doc-pdf-viewer-btn:hover {
  background: rgba(255, 255, 255, 0.22);
}
.doc-pdf-viewer-ico {
  width: 18px;
  height: 18px;
  display: block;
}
.doc-pdf-viewer-count {
  font-size: 12px;
  font-weight: 600;
  color: rgba(248, 250, 252, 0.72);
  flex-shrink: 0;
}
.doc-pdf-viewer-pages {
  flex: 1 1 auto;
  overflow-y: auto;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  padding: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}
.doc-pdf-viewer-page {
  border-radius: 6px;
  overflow: hidden;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.35);
  background: #ffffff;
  flex-shrink: 0;
}
.doc-pdf-viewer-canvas {
  display: block;
}
.doc-pdf-viewer-status {
  margin: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
.doc-pdf-viewer-spinner {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  border: 3px solid rgba(255, 255, 255, 0.25);
  border-top-color: #ffffff;
  animation: doc-pdf-spin 0.8s linear infinite;
}
.doc-pdf-viewer-fallback-btn {
  padding: 10px 22px;
  border-radius: 999px;
  background: var(--tg-blue, #3390ec);
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
}
@keyframes doc-pdf-spin {
  to { transform: rotate(360deg); }
}
</style>

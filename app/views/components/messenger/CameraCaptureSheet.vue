<template>
  <Teleport to="body">
    <transition name="cam-fade">
      <div
        v-if="open"
        class="cam-root fixed inset-0 z-[2000000200] flex flex-col bg-black select-none"
        role="dialog"
        aria-modal="true"
        :aria-label="$t('messenger.camera')"
        tabindex="-1"
        @keydown.esc.prevent.stop="onClose"
      >
        <div class="cam-topbar">
          <button
            type="button"
            class="cam-pill-btn"
            :aria-label="$t('messenger.close')"
            :title="$t('messenger.close')"
            @click="onClose"
          >
            <SolarIcon name="close" class="w-6 h-6" />
          </button>

          <div v-if="recording" class="cam-rec-pill" aria-live="polite">
            <span class="cam-rec-dot" />
            <span class="cam-rec-time">{{ recordElapsedText }}</span>
          </div>

          <div class="cam-topbar-actions">
            <button
              v-if="torchSupported"
              type="button"
              class="cam-pill-btn"
              :class="{ 'is-active': torchOn }"
              :aria-label="$t('messenger.cameraFlash')"
              :title="$t('messenger.cameraFlash')"
              @click="toggleTorch"
            >
              <SolarIcon name="bolt" class="w-5 h-5" />
            </button>

            <button
              type="button"
              class="cam-pill-btn"
              :disabled="loading || capturing || recording"
              :aria-label="$t('messenger.cameraSwitch')"
              :title="$t('messenger.cameraSwitch')"
              @click="$emit('switch-camera')"
            >
              <SolarIcon name="cameraSwitch" class="w-6 h-6" />
            </button>
          </div>
        </div>

        <div class="cam-stage">
          <video
            ref="videoEl"
            class="cam-video"
            autoplay
            playsinline
            muted
            @loadedmetadata="onVideoReady"
            @canplay="onVideoReady"
            @playing="onVideoReady"
            @resize="onVideoReady"
          />

          <div v-if="loading || !streamReady" class="cam-loading">
            <span class="cam-spinner" aria-hidden="true" />
            <span>{{ $t('messenger.cameraStarting') }}</span>
          </div>
        </div>

        <div class="cam-bottombar">
          <button
            type="button"
            class="cam-shutter"
            :class="{ 'is-recording': recording }"
            :disabled="loading || !streamReady || capturing"
            :aria-label="$t('messenger.cameraCapture')"
            :title="$t('messenger.cameraCapture')"
            @pointerdown.prevent="onShutterPointerDown"
            @pointerup="onShutterPointerUp"
            @pointercancel="onShutterPointerCancel"
            @contextmenu.prevent
            @keydown.enter.prevent="capturePhoto"
            @keydown.space.prevent="capturePhoto"
          >
            <span class="cam-shutter-core" :class="{ 'is-busy': capturing, 'is-recording': recording }" />
          </button>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script>
import { registerOverlay, OVERLAY_PRIORITY } from './interactionManagers';
import SolarIcon from './SolarIcon.vue';

export default {
  name: 'CameraCaptureSheet',
  components: { SolarIcon },
  props: {
    open: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    facingMode: { type: String, default: 'environment' },
  },
  emits: ['close', 'capture', 'switch-camera'],
  data() {
    return {
      streamReady: false,
      capturing: false,
      recording: false,
      recordSeconds: 0,
      torchSupported: false,
      torchOn: false,
    };
  },
  computed: {
    recordElapsedText() {
      const m = Math.floor(this.recordSeconds / 60);
      const s = this.recordSeconds % 60;
      return `${m}:${String(s).padStart(2, '0')}`;
    },
  },
  watch: {
    open(val) {
      if (!val) {
        this.stopStream();
        if (this._unregisterOverlay) {
          this._unregisterOverlay();
          this._unregisterOverlay = null;
        }
      } else {
        this.streamReady = false;
        this.capturing = false;
        if (this._unregisterOverlay) {
          this._unregisterOverlay();
          this._unregisterOverlay = null;
        }
        this._unregisterOverlay = registerOverlay({
          kind: 'sheet',
          priority: OVERLAY_PRIORITY.sheet + 5,
          close: () => {
            this.onClose();
            return true;
          },
        });
      }
    },
  },
  mounted() {
    if (this.open && !this._unregisterOverlay) {
      this._unregisterOverlay = registerOverlay({
        kind: 'sheet',
        priority: OVERLAY_PRIORITY.sheet + 5,
        close: () => {
          this.onClose();
          return true;
        },
      });
    }
  },
  beforeUnmount() {
    if (this._unregisterOverlay) {
      this._unregisterOverlay();
      this._unregisterOverlay = null;
    }
    this.stopStream();
  },
  methods: {
    attachStream(stream) {
      if (this._stream && this._stream !== stream) {
        this.stopTracks(this._stream);
      }
      this._stream = stream || null;
      this.torchOn = false;
      this.torchSupported = false;
      this.streamReady = false;
      const track = stream?.getVideoTracks?.()[0];
      if (track && typeof track.getCapabilities === 'function') {
        try {
          const caps = track.getCapabilities();
          this.torchSupported = !!caps?.torch;
        } catch {
          this.torchSupported = false;
        }
      }
      const video = this.$refs.videoEl;
      if (!video) return;
      video.srcObject = stream || null;
      if (stream) {
        const playRes = video.play?.();
        if (playRes && typeof playRes.catch === 'function') {
          playRes.catch(() => {});
        }
      }
    },
    onVideoReady() {
      const video = this.$refs.videoEl;
      if (video && video.videoWidth > 0 && video.videoHeight > 0) {
        this.streamReady = true;
      }
    },
    stopTracks(stream) {
      if (!stream || typeof stream.getTracks !== 'function') return;
      stream.getTracks().forEach((track) => {
        try { track.stop(); } catch { /* noop */ }
      });
    },
    stopStream() {
      this.cleanupRecording(true);
      if (this._stream) {
        this.stopTracks(this._stream);
        this._stream = null;
      }
      const video = this.$refs.videoEl;
      if (video) {
        try { video.pause?.(); } catch { /* noop */ }
        video.srcObject = null;
      }
      this.streamReady = false;
      this.torchSupported = false;
      this.torchOn = false;
    },
    onShutterPointerDown() {
      if (this.loading || !this.streamReady || this.capturing || this.recording) return;
      this._shutterDown = true;
      if (this._holdTimer) clearTimeout(this._holdTimer);
      this._holdTimer = window.setTimeout(() => {
        this._holdTimer = null;
        if (!this._shutterDown || !this.open || !this.streamReady) return;
        this.startVideoRecording();
      }, 260);
    },
    onShutterPointerUp() {
      if (!this._shutterDown) return;
      this._shutterDown = false;
      if (this._holdTimer) {
        clearTimeout(this._holdTimer);
        this._holdTimer = null;
        this.capturePhoto();
        return;
      }
      if (this.recording) {
        this.stopVideoRecording();
      }
    },
    onShutterPointerCancel() {
      this._shutterDown = false;
      if (this._holdTimer) {
        clearTimeout(this._holdTimer);
        this._holdTimer = null;
      }
      if (this.recording) {
        this.stopVideoRecording();
      }
    },
    pickRecorderMime() {
      if (typeof MediaRecorder === 'undefined') return '';
      const candidates = [
        'video/mp4;codecs=avc1,mp4a.40.2',
        'video/mp4',
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
      ];
      for (const m of candidates) {
        if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(m)) {
          return m;
        }
      }
      return '';
    },
    async startVideoRecording() {
      if (this.recording || !this._stream || typeof MediaRecorder === 'undefined') return;
      const videoTracks = this._stream.getVideoTracks?.() || [];
      if (!videoTracks.length) return;
      let audioStream = null;
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        } catch {
          audioStream = null;
        }
      }
      if (!this._shutterDown || !this.open || !this._stream) {
        this.stopTracks(audioStream);
        if (!this._shutterDown && this.open && this.streamReady) {
          this.capturePhoto();
        }
        return;
      }
      this._recAudioStream = audioStream;
      const tracks = [...videoTracks, ...(audioStream ? audioStream.getAudioTracks() : [])];
      const recStream = new MediaStream(tracks);
      const mimeType = this.pickRecorderMime();
      let recorder;
      try {
        recorder = mimeType ? new MediaRecorder(recStream, { mimeType }) : new MediaRecorder(recStream);
      } catch {
        try {
          recorder = new MediaRecorder(recStream);
        } catch {
          this.stopTracks(audioStream);
          this._recAudioStream = null;
          return;
        }
      }
      this._recChunks = [];
      this._recorder = recorder;
      this._recDiscard = false;
      recorder.ondataavailable = (e) => {
        if (e?.data && e.data.size > 0) this._recChunks.push(e.data);
      };
      recorder.onstop = () => {
        const discard = this._recDiscard;
        const chunks = this._recChunks || [];
        const finalMime = recorder.mimeType || mimeType || 'video/webm';
        this.cleanupRecording(false);
        if (discard || !chunks.length) return;
        const blob = new Blob(chunks, { type: finalMime });
        if (!blob.size) return;
        const ext = finalMime.includes('mp4') ? 'mp4' : 'webm';
        const file = new File([blob], `camera_${Date.now()}.${ext}`, { type: finalMime });
        this.stopStream();
        this.$emit('capture', file);
      };
      this.recording = true;
      this.recordSeconds = 0;
      if (this._recTimer) clearInterval(this._recTimer);
      this._recTimer = window.setInterval(() => {
        this.recordSeconds += 1;
      }, 1000);
      try {
        recorder.start(200);
      } catch {
        this.cleanupRecording(true);
      }
    },
    stopVideoRecording() {
      if (!this._recorder || this._recorder.state === 'inactive') {
        this.cleanupRecording(true);
        return;
      }
      this._recDiscard = false;
      try { this._recorder.stop(); } catch { this.cleanupRecording(true); }
    },
    cleanupRecording(discard = false) {
      this._shutterDown = false;
      if (this._holdTimer) {
        clearTimeout(this._holdTimer);
        this._holdTimer = null;
      }
      if (this._recTimer) {
        clearInterval(this._recTimer);
        this._recTimer = null;
      }
      if (discard && this._recorder && this._recorder.state !== 'inactive') {
        this._recDiscard = true;
        try { this._recorder.stop(); } catch { /* noop */ }
      }
      this._recorder = null;
      this._recChunks = [];
      if (this._recAudioStream) {
        this.stopTracks(this._recAudioStream);
        this._recAudioStream = null;
      }
      this.recording = false;
      this.recordSeconds = 0;
    },
    async toggleTorch() {
      const track = this._stream?.getVideoTracks?.()[0];
      if (!track || typeof track.applyConstraints !== 'function') return;
      const next = !this.torchOn;
      try {
        await track.applyConstraints({ advanced: [{ torch: next }] });
        this.torchOn = next;
      } catch {
        this.torchSupported = false;
        this.torchOn = false;
      }
    },
    capturePhoto() {
      const video = this.$refs.videoEl;
      if (!video || !video.videoWidth || !video.videoHeight || this.capturing) return;
      this.capturing = true;
      const w = video.videoWidth;
      const h = video.videoHeight;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        this.capturing = false;
        return;
      }
      ctx.drawImage(video, 0, 0, w, h);
      canvas.toBlob(
        (blob) => {
          this.capturing = false;
          if (!blob) return;
          const file = new File([blob], `camera_${Date.now()}.jpg`, { type: 'image/jpeg' });
          this.stopStream();
          this.$emit('capture', file);
        },
        'image/jpeg',
        0.92,
      );
    },
    onClose() {
      this.stopStream();
      this.$emit('close');
    },
  },
};
</script>

<style scoped>
.cam-root {
  font-family: 'YekanBakh', 'MsgUiDigits', var(--msg-font-ui, system-ui), -apple-system, 'Segoe UI', Roboto, sans-serif;
  color: #fff;
}

.cam-topbar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(12px + env(safe-area-inset-top, 0px)) 16px 12px;
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.56) 0%, rgba(0, 0, 0, 0) 100%);
}

.cam-topbar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.cam-pill-btn {
  width: 42px;
  height: 42px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  color: #fff;
  background: rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(16px) saturate(1.3);
  -webkit-backdrop-filter: blur(16px) saturate(1.3);
  border: 1px solid rgba(255, 255, 255, 0.18);
  -webkit-tap-highlight-color: transparent;
  transition: background-color 0.15s ease, transform 0.12s ease;
}

.cam-pill-btn:active {
  transform: scale(0.93);
}

.cam-pill-btn:disabled {
  opacity: 0.45;
  pointer-events: none;
}

.cam-pill-btn.is-active {
  background: rgba(250, 204, 21, 0.28);
  border-color: rgba(250, 204, 21, 0.7);
  color: #fde047;
}

.cam-stage {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #000;
}

.cam-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.cam-loading {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: rgba(0, 0, 0, 0.72);
  font-size: 13.5px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.9);
}

.cam-spinner {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  border: 2.5px solid rgba(255, 255, 255, 0.24);
  border-top-color: #fff;
  animation: cam-spin 0.8s linear infinite;
}

@keyframes cam-spin {
  to { transform: rotate(360deg); }
}

.cam-bottombar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px 24px calc(26px + env(safe-area-inset-bottom, 0px));
  background: linear-gradient(0deg, rgba(0, 0, 0, 0.68) 0%, rgba(0, 0, 0, 0) 100%);
}

.cam-shutter {
  width: 74px;
  height: 74px;
  border-radius: 999px;
  padding: 5px;
  border: 4px solid #fff;
  background: rgba(255, 255, 255, 0.14);
  display: flex;
  align-items: center;
  justify-content: center;
  -webkit-tap-highlight-color: transparent;
  transition: transform 0.14s ease, opacity 0.15s ease;
}

.cam-shutter:active:not(:disabled) {
  transform: scale(0.92);
}

.cam-shutter:disabled {
  opacity: 0.45;
  pointer-events: none;
}

.cam-shutter-core {
  width: 100%;
  height: 100%;
  border-radius: 999px;
  background: #fff;
  transition: transform 0.14s ease, border-radius 0.14s ease;
}

.cam-shutter-core.is-busy {
  transform: scale(0.75);
}

.cam-shutter.is-recording {
  border-color: #ef4444;
  transform: scale(1.12);
}

.cam-shutter-core.is-recording {
  background: #ef4444;
  border-radius: 10px;
  transform: scale(0.46);
}

.cam-rec-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  font-size: 13px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.cam-rec-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #ef4444;
  animation: cam-rec-pulse 1s ease-in-out infinite;
}

@keyframes cam-rec-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.8); }
}

.cam-fade-enter-active,
.cam-fade-leave-active {
  transition: opacity 0.2s ease;
}

.cam-fade-enter-from,
.cam-fade-leave-to {
  opacity: 0;
}
</style>

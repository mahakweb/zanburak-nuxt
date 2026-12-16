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
            <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>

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
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
              </svg>
            </button>

            <button
              type="button"
              class="cam-pill-btn"
              :disabled="loading || capturing"
              :aria-label="$t('messenger.cameraSwitch')"
              :title="$t('messenger.cameraSwitch')"
              @click="$emit('switch-camera')"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 7h-4l-1.5-2h-5L8 7H4a2 2 0 00-2 2v9a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z" />
                <path d="M9.5 13a2.7 2.7 0 014.6-1.9L15 12" />
                <path d="M14.5 13a2.7 2.7 0 01-4.6 1.9L9 14" />
              </svg>
            </button>
          </div>
        </div>

        <div class="cam-stage">
          <video
            ref="videoEl"
            class="cam-video"
            :class="{ 'is-mirrored': facingMode === 'user' }"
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
            :disabled="loading || !streamReady || capturing"
            :aria-label="$t('messenger.cameraCapture')"
            :title="$t('messenger.cameraCapture')"
            @click="capturePhoto"
          >
            <span class="cam-shutter-core" :class="{ 'is-busy': capturing }" />
          </button>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script>
import { registerOverlay, OVERLAY_PRIORITY } from './interactionManagers';

export default {
  name: 'CameraCaptureSheet',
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
      torchSupported: false,
      torchOn: false,
    };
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

.cam-video.is-mirrored {
  transform: scaleX(-1);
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

.cam-fade-enter-active,
.cam-fade-leave-active {
  transition: opacity 0.2s ease;
}

.cam-fade-enter-from,
.cam-fade-leave-to {
  opacity: 0;
}
</style>

<template>
  <div class="app-lock-root">
    <Teleport to="body" v-if="isMounted">
      <div
        v-if="open"
        class="app-lock-overlay"
        role="dialog"
        aria-modal="true"
        :aria-label="$t('messenger.passcodeLock')"
        @keydown.stop="onKeydown"
      >
      <div class="app-lock-overlay__glow" aria-hidden="true" />
      <div class="app-lock-overlay__inner">
        <div class="app-lock-overlay__brand">
          <div class="app-lock-overlay__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" d="M8 11V8a4 4 0 118 0v3" />
              <rect x="5.5" y="11" width="13" height="9.5" rx="2.5" stroke="currentColor" stroke-width="1.75" />
              <circle cx="12" cy="15.5" r="1.35" fill="currentColor" />
            </svg>
          </div>
        </div>

        <div v-if="biometricFirst" class="app-lock-bio">
          <button
            type="button"
            class="app-lock-bio__btn"
            :class="{ 'is-busy': busy }"
            :disabled="busy"
            :aria-label="biometricLabel"
            @click="tryBiometric"
          >
            <svg v-if="biometricKind === 'face'" class="app-lock-bio__glyph" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"
                d="M8 3.5H6.2A2.7 2.7 0 003.5 6.2V8M16 3.5h1.8a2.7 2.7 0 012.7 2.7V8M8 20.5H6.2a2.7 2.7 0 01-2.7-2.7V16M16 20.5h1.8a2.7 2.7 0 002.7-2.7V16" />
              <circle cx="9.2" cy="10.2" r="0.85" fill="currentColor" />
              <circle cx="14.8" cy="10.2" r="0.85" fill="currentColor" />
              <path stroke="currentColor" stroke-width="1.65" stroke-linecap="round"
                d="M9.4 14.6c.85.95 1.75 1.4 2.6 1.4s1.75-.45 2.6-1.4" />
            </svg>
            <svg v-else class="app-lock-bio__glyph" viewBox="0 0 512 512" fill="currentColor" aria-hidden="true">
              <path d="M56.79 200.58l12.36 7.5 7.35-13.58C93.07 166.75 143.78 102 256 102c115 0 164 70.32 180.1 93.46l8.16 12.7L469.88 192l-8.54-13.36c-8.88-12.85-27.52-39.53-60.78-63.1C360.15 86.82 311.5 72.25 256 72.25c-128.07 0-186.69 75.11-206 107.25L42.63 192 54 198.86a14.09 14.09 0 001.63 1.1 12.57 12.57 0 001.16.62z" />
              <path d="M379.22 172.32c-35.54-28.93-78.12-44.25-123.22-44.25-97.52 0-162.31 66-183.33 131.47C53.42 320 76.82 407.61 77.8 411.36l4.38 13.81 29.93-6.43-4.74-15c-.21-.75-22.1-82.93-5.41-135.21 9-28.08 27.73-55.4 51.35-74.79C181.81 170.39 217.35 158 256 158c90.58 0 141.93 70.61 156.45 108.11 11.27 28.93 8.67 61.82-6.28 82-5.53 7.39-15.28 16.07-30.12 15.32-33.81-1.72-39.66-18.43-47.79-50.25-3.9-15.32-7.9-31.18-17.87-44-12.14-15.75-29.8-23.36-54.28-23.36-26.33 0-46.27 8.68-59.38 25.72-28.6 37.28-10 100.93-9.21 103.61l.22.85c1.41 3.86 36.08 96.65 128.93 119.68l14.77 3.21 8.09-28.71-15.27-3.43c-74.22-18.43-105.21-94.39-107.59-100.39a152.44 152.44 0 01-5.1-29.79c-1.08-14.46-.32-34.39 9.43-47.14 7.15-9.32 18.64-13.82 35-13.82 29.79 0 34.78 14.57 42.58 44.79 7.58 29.46 18 69.85 75.84 72.75 22.21 1.07 42.26-8.79 56.34-27.65 21.13-28.28 25.14-71.57 10.19-110.14-11.68-30.36-34.21-60.54-61.73-83.04z" />
              <path d="M154.18 343.21c-3.47-28.28 1.41-71 26.55-98.78 17.44-19.29 42.79-29 75.19-29 37.49 0 65.87 16.72 84.51 49.61a154 154 0 0117.88 53.25l1.43 14.69 30-2.2a112.63 112.63 0 00-1-15.6c-.11-1.28-3.57-32.46-21-63.75-24.06-43.11-62.63-65.93-111.74-65.93-41.5 0-74.55 13.18-98.06 39.11-31.85 35.14-38.35 86.25-33.91 122.35v.33c7.97 54.53 28.97 98.14 66.12 137.14l11.6 11.22 20.95-21.79-10.34-9.79c-32.72-34.28-51.25-72.64-58.18-120.86zM132.47 72.66c11.08-6.72 50.27-26.77 123.53-26.77 87.54 0 126.44 28.72 126.87 28.93l13.9 8.86L413 58.47l-13.22-8.56c-.52-.38-1.06-.76-1.6-1.12C385.5 40.54 340.54 16 256 16c-87.71 0-132.75 26.48-143.41 33.71L99 58.52l16.2 25.21z" />
              <path d="M390.59 415.21c-33.37 3.75-60.45-2.67-80.71-18.85-34.24-27.43-38.68-75.11-38.79-76l-1.23-14.88-30.53 2.23 1.31 15c.22 2.46 5.2 60.75 49.62 96.54 22.11 17.89 49.74 26.89 82.24 26.89a187 187 0 0021.56-1.29l16.59-2.09-6.1-29.71z" />
            </svg>
          </button>
          <p class="app-lock-bio__label">{{ biometricLabel }}</p>
          <p v-if="error" class="app-lock-bio__error">{{ error }}</p>
          <button
            type="button"
            class="app-lock-bio__fallback"
            @click="usePinFallback = true; error = ''"
          >
            {{ $t('messenger.enterPasscode') }}
          </button>
        </div>

        <PasscodePad
          v-else
          ref="pad"
          v-model="pin"
          :hint="padHint"
          :error="error"
          :busy="busy"
          :biometric="showBiometric"
          :biometric-kind="biometricKind"
          :biometric-label="biometricLabel"
          :backspace-label="$t('messenger.passcodeBackspace')"
          :aria-label="$t('messenger.enterPasscode')"
          @complete="onPinComplete"
          @biometric="tryBiometric"
        />
      </div>
    </div>
    </Teleport>
  </div>
</template>

<script>
import PasscodePad from './PasscodePad.vue';
import {
  unlockWithPin,
  unlockWithBiometric,
  isBiometricAvailable,
  detectBiometricKind,
  getLockSnapshot,
} from './appLock';

export default {
  name: 'AppLockOverlay',
  components: { PasscodePad },
  props: {
    open: { type: Boolean, default: false },
  },
  emits: ['unlocked'],
  data() {
    return {
      isMounted: false,
      pin: '',
      error: '',
      busy: false,
      biometricOk: false,
      biometricKind: detectBiometricKind(),
      usePinFallback: false,
    };
  },
  computed: {
    showBiometric() {
      return this.biometricOk && getLockSnapshot().biometricEnabled;
    },
    biometricFirst() {
      return this.showBiometric && !this.usePinFallback;
    },
    biometricLabel() {
      return this.biometricKind === 'face'
        ? this.$t('messenger.unlockWithFace')
        : this.$t('messenger.unlockWithFingerprint');
    },
    padHint() {
      // Keep unlock screen minimal — only show errors, not status copy.
      return '';
    },
  },
  mounted() {
    this.isMounted = true;
  },
  watch: {
    open: {
      immediate: true,
      handler(v) {
        if (!v) {
          this.reset();
          return;
        }
        this.reset();
        this.biometricKind = detectBiometricKind();
        this.prepareBiometric();
      },
    },
  },
  methods: {
    reset() {
      this.pin = '';
      this.error = '';
      this.busy = false;
      this.usePinFallback = false;
    },
    onKeydown(e) {
      if (!this.open || this.busy) return;
      const key = e.key;
      if (/^\d$/.test(key)) {
        e.preventDefault();
        if (this.biometricFirst) this.usePinFallback = true;
        const next = `${this.pin}${key}`.slice(0, 4);
        this.pin = next;
        if (next.length >= 4) this.onPinComplete(next);
        return;
      }
      if (key === 'Backspace') {
        e.preventDefault();
        this.pin = this.pin.slice(0, -1);
      }
    },
    async prepareBiometric() {
      try {
        this.biometricOk = await isBiometricAvailable();
      } catch {
        this.biometricOk = false;
      }
      if (this.open && this.showBiometric) {
        this.$nextTick(() => {
          if (this.open && this.showBiometric && !this.usePinFallback) {
            this.tryBiometric();
          }
        });
      }
    },
    async onPinComplete(pin) {
      if (this.busy) return;
      this.busy = true;
      this.error = '';
      try {
        const ok = await unlockWithPin(pin);
        if (!ok) {
          this.error = this.$t('messenger.wrongPasscode');
          this.pin = '';
          return;
        }
        this.$emit('unlocked');
      } catch {
        this.error = this.$t('messenger.wrongPasscode');
        this.pin = '';
      } finally {
        this.busy = false;
      }
    },
    async tryBiometric() {
      if (this.busy || !this.showBiometric) return;
      this.busy = true;
      this.error = '';
      try {
        const ok = await unlockWithBiometric();
        if (ok) this.$emit('unlocked');
      } catch (e) {
        const code = e?.name || e?.message || '';
        if (code === 'NotAllowedError' || code === 'cancelled') {
          // dismissed
        } else if (code === 'unavailable') {
          this.biometricOk = false;
        } else {
          this.error = this.$t('messenger.biometricFailed');
        }
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>

<style scoped>
.app-lock-overlay {
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px 20px 36px;
  background:
    radial-gradient(120% 80% at 50% -10%, rgba(51, 144, 236, 0.14), transparent 55%),
    linear-gradient(180deg, #f7f8fa 0%, #eef1f5 100%);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
}
.dark .app-lock-overlay {
  background:
    radial-gradient(120% 80% at 50% -10%, rgba(51, 144, 236, 0.18), transparent 55%),
    linear-gradient(180deg, #15202b 0%, #0e1621 100%);
}
.app-lock-overlay__glow {
  position: absolute;
  inset: auto 0 0;
  height: 40%;
  pointer-events: none;
  background: radial-gradient(60% 80% at 50% 100%, rgba(51, 144, 236, 0.08), transparent 70%);
}
.app-lock-overlay__inner {
  position: relative;
  width: 100%;
  max-width: 340px;
}
.app-lock-overlay__brand {
  text-align: center;
  margin-bottom: 28px;
}
.app-lock-overlay__icon {
  width: 68px;
  height: 68px;
  margin: 0 auto;
  border-radius: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #3390ec;
  background: rgba(51, 144, 236, 0.12);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35);
}
.app-lock-overlay__icon svg {
  width: 30px;
  height: 30px;
}
.dark .app-lock-overlay__icon {
  background: rgba(51, 144, 236, 0.16);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
}

.app-lock-bio {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 8px 0 12px;
}
.app-lock-bio__btn {
  width: 92px;
  height: 92px;
  border-radius: 9999px;
  border: 1.5px solid rgba(51, 144, 236, 0.35);
  background: rgba(51, 144, 236, 0.12);
  color: #3390ec;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
  box-shadow: 0 8px 24px rgba(51, 144, 236, 0.18);
}
.app-lock-bio__btn:hover:not(:disabled) {
  background: rgba(51, 144, 236, 0.18);
  transform: scale(1.03);
}
.app-lock-bio__btn:active:not(:disabled) {
  transform: scale(0.96);
}
.app-lock-bio__btn.is-busy {
  opacity: 0.7;
  cursor: wait;
}
.app-lock-bio__glyph {
  width: 44px;
  height: 44px;
}
.app-lock-bio__label {
  margin-top: 16px;
  font-size: 15px;
  font-weight: 600;
  color: #1f2937;
}
.dark .app-lock-bio__label {
  color: #f3f4f6;
}
.app-lock-bio__error {
  margin-top: 8px;
  font-size: 13px;
  color: #ef4444;
}
.app-lock-bio__fallback {
  margin-top: 24px;
  padding: 8px 16px;
  border-radius: 9999px;
  font-size: 13.5px;
  font-weight: 500;
  color: #3390ec;
  background: transparent;
  border: 0;
  cursor: pointer;
  transition: background-color 0.15s ease;
}
.app-lock-bio__fallback:hover {
  background: rgba(51, 144, 236, 0.1);
}

.app-lock-fade-enter-active,
.app-lock-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.app-lock-fade-enter-from,
.app-lock-fade-leave-to {
  opacity: 0;
  transform: scale(1.02);
}
</style>

<template>
  <Transition name="zb-splash-fade">
    <div v-if="shouldShow" class="zb-splash" role="status" aria-live="polite">
      <div class="zb-splash__ambient" aria-hidden="true">
        <span class="zb-splash__orb zb-splash__orb--a" />
        <span class="zb-splash__orb zb-splash__orb--b" />
      </div>

      <div class="zb-splash__center">
        <h1 class="zb-splash__title font-anjoman">{{ resolvedTitle }}</h1>

        <div class="zb-splash__logo-stage" aria-hidden="true">
          <!-- Rounded-square outer pulse matching Xiaomi-style squircle icon -->
          <span class="zb-splash__squircle-pulse" />

          <!-- Rounded-square SVG perimeter runner tracing the icon corners -->
          <svg class="zb-splash__squircle-runner" viewBox="0 0 124 124" fill="none">
            <rect
              x="3"
              y="3"
              width="118"
              height="118"
              rx="32"
              class="zb-splash__runner-track"
            />
            <rect
              x="3"
              y="3"
              width="118"
              height="118"
              rx="32"
              pathLength="100"
              class="zb-splash__runner-glow"
            />
          </svg>

          <div class="zb-splash__logo-card">
            <img
              :src="resolvedIcon"
              alt=""
              width="84"
              height="84"
              class="zb-splash__logo-img"
            />
          </div>
        </div>

        <div class="zb-splash__status">
          <span class="zb-splash__wait">{{ waitText }}</span>
          <span class="zb-splash__dots" aria-hidden="true">
            <i /><i /><i />
          </span>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { computed, watch, onMounted, onUnmounted } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: true },
  appKind: { type: String, default: 'site' }, // 'site' | 'messenger' | 'admin'
  waitText: { type: String, default: 'لطفاً منتظر بمانید' },
  onlyStandalone: { type: Boolean, default: false },
});

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return !!(
    window.matchMedia?.('(display-mode: standalone)')?.matches
    || window.matchMedia?.('(display-mode: fullscreen)')?.matches
    || window.matchMedia?.('(display-mode: window-controls-overlay)')?.matches
    || window.navigator?.standalone === true
  );
}

const shouldShow = computed(() => {
  if (!props.visible) return false;
  if (props.onlyStandalone) return isStandaloneMode();
  return true;
});

let prevHtmlOverflow = '';
let prevBodyOverflow = '';
let scrollLocked = false;

function lockRootScroll() {
  if (typeof document === 'undefined' || scrollLocked) return;
  scrollLocked = true;
  prevHtmlOverflow = document.documentElement.style.overflow;
  prevBodyOverflow = document.body.style.overflow;
  document.documentElement.style.overflow = 'hidden';
  document.body.style.overflow = 'hidden';
}

function unlockRootScroll() {
  if (typeof document === 'undefined' || !scrollLocked) return;
  scrollLocked = false;
  document.documentElement.style.overflow = prevHtmlOverflow;
  document.body.style.overflow = prevBodyOverflow;
}

watch(shouldShow, (val) => {
  if (val) lockRootScroll();
  else unlockRootScroll();
}, { immediate: true });

onMounted(() => {
  if (shouldShow.value) lockRootScroll();
});

onUnmounted(() => {
  unlockRootScroll();
});

const resolvedTitle = computed(() => {
  if (props.appKind === 'messenger') return 'پیام‌رسان زنبورک';
  if (props.appKind === 'admin') return 'پنل مدیریت زنبورک';
  return 'زنبورک';
});

const resolvedIcon = computed(() => {
  if (props.appKind === 'messenger') return '/icons/messenger-192.png';
  if (props.appKind === 'admin') return '/icons/admin-192.png';
  return '/icons/site-192.png';
});
</script>

<style scoped>
.zb-splash {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100dvh;
  z-index: 2000000900;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  overflow: hidden;
  background: #f4f5f7;
  color: #0f172a;
}

html.dark .zb-splash {
  background: #0e1621;
  color: #ffffff;
}

.zb-splash__ambient {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.zb-splash__orb {
  position: absolute;
  border-radius: 9999px;
  filter: blur(72px);
  opacity: 0.28;
}

.zb-splash__orb--a {
  width: 280px;
  height: 280px;
  top: 12%;
  left: 14%;
  background: rgba(250, 204, 21, 0.35);
  animation: zb-orb-float 6s ease-in-out infinite alternate;
}

.zb-splash__orb--b {
  width: 260px;
  height: 260px;
  bottom: 14%;
  right: 14%;
  background: rgba(51, 144, 236, 0.2);
  animation: zb-orb-float 7s ease-in-out -2s infinite alternate;
}

html.dark .zb-splash__orb--a {
  opacity: 0.18;
  background: rgba(255, 209, 36, 0.32);
}

html.dark .zb-splash__orb--b {
  opacity: 0.14;
  background: rgba(255, 255, 255, 0.16);
}

.zb-splash__center {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 24px;
}

.zb-splash__title {
  margin: 0;
  font-size: clamp(25px, 5.2vw, 34px);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.35;
  color: #0f172a;
  text-shadow: 0 2px 12px rgba(15, 23, 42, 0.08);
  animation: zb-title-in 480ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

html.dark .zb-splash__title {
  color: #ffd124;
  text-shadow: 0 4px 20px rgba(255, 209, 36, 0.24);
}

.zb-splash__logo-stage {
  position: relative;
  width: 126px;
  height: 126px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.zb-splash__squircle-pulse {
  position: absolute;
  inset: 2px;
  border-radius: 33px;
  border: 2px solid rgba(245, 158, 11, 0.34);
  pointer-events: none;
  animation: zb-squircle-pulse 2s ease-out infinite;
}

html.dark .zb-splash__squircle-pulse {
  border-color: rgba(255, 209, 36, 0.4);
}

.zb-splash__squircle-runner {
  position: absolute;
  inset: 0;
  width: 126px;
  height: 126px;
  pointer-events: none;
}

.zb-splash__runner-track {
  stroke: rgba(15, 23, 42, 0.1);
  stroke-width: 2.5;
}

html.dark .zb-splash__runner-track {
  stroke: rgba(255, 255, 255, 0.14);
}

.zb-splash__runner-glow {
  stroke: #f59e0b;
  stroke-width: 3.2;
  stroke-linecap: round;
  stroke-dasharray: 26 74;
  animation: zb-runner-loop 2.1s linear infinite;
}

html.dark .zb-splash__runner-glow {
  stroke: #ffd124;
  filter: drop-shadow(0 0 6px rgba(255, 209, 36, 0.55));
}

.zb-splash__logo-card {
  position: relative;
  z-index: 2;
  width: 96px;
  height: 96px;
  border-radius: 26px;
  background: #ffffff;
  border: 1px solid rgba(15, 23, 42, 0.08);
  box-shadow: 0 16px 38px rgba(15, 23, 42, 0.14);
  display: flex;
  align-items: center;
  justify-content: center;
  animation: zb-logo-breathe 2.2s ease-in-out infinite;
}

html.dark .zb-splash__logo-card {
  background: #ffffff;
  border-color: rgba(255, 209, 36, 0.45);
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.52);
}

.zb-splash__logo-img {
  width: 82px;
  height: 82px;
  border-radius: 20px;
  object-fit: contain;
}

.zb-splash__status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-radius: 9999px;
  background: rgba(15, 23, 42, 0.06);
  border: 1px solid rgba(15, 23, 42, 0.08);
  font-size: 13.5px;
  font-weight: 600;
  color: #334155;
}

html.dark .zb-splash__status {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.14);
  color: #ffffff;
}

.zb-splash__dots {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.zb-splash__dots i {
  width: 5px;
  height: 5px;
  border-radius: 9999px;
  background: #f59e0b;
  animation: zb-dot 1.2s ease-in-out infinite;
}

html.dark .zb-splash__dots i {
  background: #ffd124;
}

.zb-splash__dots i:nth-child(2) { animation-delay: 0.2s; }
.zb-splash__dots i:nth-child(3) { animation-delay: 0.4s; }

@keyframes zb-title-in {
  from { opacity: 0; transform: translateY(-8px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes zb-logo-breathe {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.035); }
}

@keyframes zb-squircle-pulse {
  0% { transform: scale(0.94); opacity: 0.85; }
  100% { transform: scale(1.14); opacity: 0; }
}

@keyframes zb-runner-loop {
  to { stroke-dashoffset: -100; }
}

@keyframes zb-dot {
  0%, 80%, 100% { transform: scale(0.65); opacity: 0.4; }
  40% { transform: scale(1.15); opacity: 1; }
}

@keyframes zb-orb-float {
  from { transform: translate3d(0, 0, 0); }
  to { transform: translate3d(16px, -14px, 0); }
}

.zb-splash-fade-enter-active,
.zb-splash-fade-leave-active {
  transition: opacity 240ms ease;
}

.zb-splash-fade-enter-from,
.zb-splash-fade-leave-to {
  opacity: 0;
}
</style>

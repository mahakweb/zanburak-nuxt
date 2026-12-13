<template>
  <teleport to="body">
    <transition name="exit-sheet">
      <div
        v-if="open"
        class="exit-sheet-backdrop"
        role="dialog"
        aria-modal="true"
        :aria-label="$t('messenger.exitMessenger')"
        @click.self="$emit('close')"
        @keydown.esc.stop.prevent="$emit('close')"
      >
        <div ref="card" class="exit-sheet-card" tabindex="-1" @click.stop>
          <div class="exit-sheet-handle" aria-hidden="true" />
          <div class="exit-sheet-icon" aria-hidden="true">
            <SolarIcon name="logout" class="w-6 h-6" />
          </div>
          <h3 class="exit-sheet-title">{{ $t('messenger.exitMessenger') }}</h3>
          <p class="exit-sheet-desc">{{ $t('messenger.exitMessengerHint') }}</p>
          <div class="exit-sheet-actions">
            <button
              type="button"
              class="exit-sheet-btn exit-sheet-btn--stay"
              @click="$emit('close')"
            >
              {{ $t('messenger.stayInMessenger') }}
            </button>
            <button
              type="button"
              class="exit-sheet-btn exit-sheet-btn--leave"
              @click="$emit('confirm')"
            >
              {{ $t('messenger.leaveMessenger') }}
            </button>
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<script>
import SolarIcon from './SolarIcon.vue';
import { registerOverlay, OVERLAY_PRIORITY } from './interactionManagers';

export default {
  name: 'ExitMessengerSheet',
  components: { SolarIcon },
  props: {
    open: { type: Boolean, default: false },
  },
  emits: ['close', 'confirm'],
  data() {
    return {
      unregisterOverlay: null,
    };
  },
  watch: {
    open: {
      immediate: true,
      handler(val) {
        if (val) {
          this.unregisterOverlay = registerOverlay({
            kind: 'sheet',
            priority: OVERLAY_PRIORITY.confirm,
            close: () => this.$emit('close'),
          });
          this.$nextTick(() => this.$refs.card?.focus?.({ preventScroll: true }));
        } else if (this.unregisterOverlay) {
          this.unregisterOverlay();
          this.unregisterOverlay = null;
        }
      },
    },
  },
  beforeUnmount() {
    if (this.unregisterOverlay) {
      this.unregisterOverlay();
      this.unregisterOverlay = null;
    }
  },
};
</script>

<style scoped>
.exit-sheet-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2000000300;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(15, 23, 42, 0.34);
  -webkit-backdrop-filter: blur(8px) saturate(1.2);
  backdrop-filter: blur(8px) saturate(1.2);
  padding: 0 10px;
}

.exit-sheet-card {
  width: 100%;
  max-width: 420px;
  border-radius: 26px 26px 0 0;
  padding: 12px 20px calc(20px + env(safe-area-inset-bottom, 0px));
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.86) 0%, rgba(248, 250, 252, 0.78) 100%);
  -webkit-backdrop-filter: blur(32px) saturate(1.9);
  backdrop-filter: blur(32px) saturate(1.9);
  border: 1px solid rgba(255, 255, 255, 0.65);
  border-bottom-width: 0;
  box-shadow:
    0 -14px 42px rgba(15, 23, 42, 0.2),
    0 1px 0 rgba(255, 255, 255, 0.85) inset;
  color: var(--tg-text, #0f172a);
  text-align: center;
  outline: none;
}

@media (min-width: 640px) {
  .exit-sheet-backdrop {
    padding: 0 16px 22px;
  }
  .exit-sheet-card {
    border-radius: 26px;
    border-bottom-width: 1px;
    padding: 14px 22px 22px;
    box-shadow:
      0 22px 54px rgba(15, 23, 42, 0.24),
      0 1px 0 rgba(255, 255, 255, 0.85) inset;
  }
}

.dark .exit-sheet-card {
  background: linear-gradient(180deg, rgba(28, 39, 53, 0.86) 0%, rgba(19, 28, 39, 0.82) 100%);
  border-color: rgba(255, 255, 255, 0.11);
  box-shadow:
    0 -14px 44px rgba(0, 0, 0, 0.52),
    0 1px 0 rgba(255, 255, 255, 0.1) inset;
  color: #f1f5f9;
}

.exit-sheet-handle {
  width: 38px;
  height: 4px;
  border-radius: 9999px;
  background: rgba(100, 116, 139, 0.34);
  margin: 0 auto 14px;
}

.dark .exit-sheet-handle {
  background: rgba(148, 163, 184, 0.32);
}

.exit-sheet-icon {
  width: 52px;
  height: 52px;
  margin: 0 auto 12px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.14);
  border: 1px solid rgba(var(--tg-blue-rgb, 51, 144, 236), 0.22);
  color: var(--tg-blue, #3390ec);
}

.dark .exit-sheet-icon {
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.18);
  color: var(--tg-blue-dark, #6ab2f2);
}

.exit-sheet-title {
  font-size: 16.5px;
  font-weight: 700;
  margin: 0;
  line-height: 1.4;
}

.exit-sheet-desc {
  font-size: 13px;
  opacity: 0.72;
  margin: 6px 0 18px;
  line-height: 1.55;
}

.exit-sheet-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.exit-sheet-btn {
  height: 45px;
  border-radius: 15px;
  border: 0;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 120ms ease, opacity 140ms ease, background-color 140ms ease, box-shadow 140ms ease;
}

.exit-sheet-btn:active {
  transform: scale(0.97);
}

.exit-sheet-btn--stay {
  background: var(--tg-blue, #3390ec);
  color: var(--tg-on-accent, #ffffff);
  box-shadow: 0 8px 20px rgba(var(--tg-blue-rgb, 51, 144, 236), 0.28);
}

.exit-sheet-btn--stay:hover {
  opacity: 0.94;
}

.exit-sheet-btn--leave {
  background: rgba(239, 68, 68, 0.13);
  border: 1px solid rgba(239, 68, 68, 0.22);
  color: #dc2626;
}

.dark .exit-sheet-btn--leave {
  background: rgba(239, 68, 68, 0.18);
  border-color: rgba(248, 113, 113, 0.28);
  color: #f87171;
}

.exit-sheet-btn--leave:hover {
  background: rgba(239, 68, 68, 0.2);
}

.exit-sheet-enter-active,
.exit-sheet-leave-active {
  transition: opacity 220ms ease;
}

.exit-sheet-enter-active .exit-sheet-card,
.exit-sheet-leave-active .exit-sheet-card {
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease;
}

.exit-sheet-enter-from,
.exit-sheet-leave-to {
  opacity: 0;
}

.exit-sheet-enter-from .exit-sheet-card,
.exit-sheet-leave-to .exit-sheet-card {
  transform: translateY(36px);
  opacity: 0.9;
}
</style>

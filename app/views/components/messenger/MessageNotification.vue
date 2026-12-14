<template>
  <div
    v-if="!isAppLocked"
    class="messenger-notif-layer pointer-events-none fixed inset-x-0 top-0 z-[2147483600] flex flex-col items-center gap-2 px-3 pt-2.5 sm:pt-3.5"
  >
    <transition-group name="notif-pop">
      <div
        v-for="n in notifications"
        :key="n.id"
        role="button"
        tabindex="0"
        class="notif-card pointer-events-auto w-full max-w-[380px] rounded-[16px] text-start cursor-pointer select-none overflow-hidden"
        :class="{ 'is-dragging': drag.id === n.id }"
        :style="cardStyle(n.id)"
        @pointerdown="onPointerDown($event, n)"
        @pointermove="onPointerMove($event, n)"
        @pointerup="onPointerUp($event, n)"
        @pointercancel="onPointerCancel"
        @click="onCardClick(n)"
        @keydown.enter.prevent="onCardClick(n)"
      >
        <div class="flex items-center gap-2.5 ps-2.5 pe-2 py-1.5">
          <div class="relative shrink-0">
            <MessengerAvatar :user="n.sender" :name="n.senderName" size="sm" />
            <span v-if="(n.count || 1) > 1" class="notif-count-badge" aria-hidden="true">
              {{ n.count > 99 ? '99+' : n.count }}
            </span>
          </div>

          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[13px] font-bold text-gray-900 dark:text-gray-100 truncate leading-tight">
                {{ n.senderName || $t('messenger.title') }}
              </span>
              <span class="text-[10px] font-semibold text-[var(--tg-blue,#3390ec)] dark:text-[var(--tg-blue-dark,#6ab2f2)] shrink-0">
                {{ $t('messenger.notifNow') }}
              </span>
            </div>
            <div class="notif-body text-[12px] text-gray-600 dark:text-gray-300 truncate mt-0.5 leading-snug">
              {{ n.body }}
            </div>
          </div>

          <div class="flex items-center gap-1 shrink-0">
            <button
              v-if="Array.isArray(n.messages) && n.messages.length > 1"
              type="button"
              class="notif-action-btn w-6 h-6 rounded-full flex items-center justify-center text-gray-500 dark:text-gray-300 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] transition"
              :aria-expanded="!!expanded[n.id]"
              @pointerdown.stop
              @click.stop="toggleExpand(n.id)"
            >
              <SolarIcon
                name="chevronDown"
                class="w-3.5 h-3.5 transition-transform duration-200"
                :class="{ 'rotate-180': !!expanded[n.id] }"
              />
            </button>

            <button
              type="button"
              class="notif-action-btn w-6 h-6 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] transition"
              :aria-label="$t('messenger.cancel')"
              @pointerdown.stop
              @click.stop="dismiss(n.id)"
            >
              <SolarIcon name="close" class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <transition name="notif-expand">
          <div
            v-if="expanded[n.id] && Array.isArray(n.messages) && n.messages.length > 1"
            class="notif-expanded-list px-3 pb-2 pt-1 space-y-1 max-h-[172px] overflow-y-auto"
          >
            <div
              v-for="m in n.messages"
              :key="m.id"
              class="notif-expanded-item text-[11.5px] text-gray-700 dark:text-gray-200 leading-snug truncate py-0.5"
            >
              <span v-if="m.senderName" class="font-semibold text-[var(--tg-blue,#3390ec)] dark:text-[var(--tg-blue-dark,#6ab2f2)] me-1">
                {{ m.senderName }}:
              </span>
              <span>{{ m.text }}</span>
            </div>
          </div>
        </transition>
      </div>
    </transition-group>
  </div>
</template>

<script>
import { useMessengerStore } from '@/stores/messenger';
import MessengerAvatar from './MessengerAvatar.vue';
import SolarIcon from './SolarIcon.vue';

export default {
  components: { MessengerAvatar, SolarIcon },
  props: {
    notifications: { type: Array, default: () => [] },
    duration: { type: Number, default: 5000 },
  },
  emits: ['open', 'dismiss'],
  data() {
    return {
      timers: {},
      timerTokens: {},
      expanded: {},
      justSwipedUntil: 0,
      drag: {
        id: null,
        pointerId: null,
        startX: 0,
        startY: 0,
        dx: 0,
        dy: 0,
        axis: null,
      },
    };
  },
  computed: {
    isAppLocked() {
      try {
        const store = useMessengerStore();
        return !!store?.appLocked;
      } catch (e) {
        return false;
      }
    },
  },
  watch: {
    notifications: {
      immediate: true,
      deep: true,
      handler(list) {
        const current = list || [];
        const ids = new Set(current.map((n) => n.id));
        current.forEach((n) => {
          const token = `${n.id}:${n.updatedAt || n.count || ''}`;
          if (this.timerTokens[n.id] === token && this.timers[n.id]) return;
          this.scheduleTimer(n.id, token);
        });
        Object.keys(this.timers).forEach((id) => {
          if (!ids.has(id)) {
            clearTimeout(this.timers[id]);
            delete this.timers[id];
            delete this.timerTokens[id];
            if (this.expanded[id]) delete this.expanded[id];
          }
        });
      },
    },
  },
  beforeUnmount() {
    Object.values(this.timers).forEach((t) => clearTimeout(t));
    this.timers = {};
    this.timerTokens = {};
  },
  methods: {
    scheduleTimer(id, token) {
      if (this.timers[id]) {
        clearTimeout(this.timers[id]);
        delete this.timers[id];
      }
      if (token !== undefined) this.timerTokens[id] = token;
      if (this.expanded[id] || this.drag.id === id) return;
      this.timers[id] = setTimeout(() => {
        this.dismiss(id);
      }, this.duration);
    },
    dismiss(id) {
      if (this.timers[id]) {
        clearTimeout(this.timers[id]);
        delete this.timers[id];
      }
      delete this.timerTokens[id];
      if (this.expanded[id]) delete this.expanded[id];
      this.$emit('dismiss', id);
    },
    toggleExpand(id) {
      const next = !this.expanded[id];
      this.expanded = { ...this.expanded, [id]: next };
      if (next) {
        if (this.timers[id]) {
          clearTimeout(this.timers[id]);
          delete this.timers[id];
        }
      } else {
        this.scheduleTimer(id);
      }
    },
    onCardClick(n) {
      if (Date.now() < this.justSwipedUntil) return;
      this.$emit('open', n);
    },
    cardStyle(id) {
      if (this.drag.id !== id) return {};
      const { dx, dy } = this.drag;
      const dist = Math.max(Math.abs(dx), Math.max(0, -dy));
      const opacity = Math.max(0.22, 1 - dist / 140);
      return {
        transform: `translate3d(${dx}px, ${dy}px, 0)`,
        opacity: String(opacity),
        transition: 'none',
      };
    },
    onPointerDown(e, n) {
      if (e.button != null && e.button !== 0) return;
      this.drag = {
        id: n.id,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        dx: 0,
        dy: 0,
        axis: null,
      };
      if (this.timers[n.id]) {
        clearTimeout(this.timers[n.id]);
        delete this.timers[n.id];
      }
      try {
        e.currentTarget?.setPointerCapture?.(e.pointerId);
      } catch (err) { /* noop */ }
    },
    onPointerMove(e, n) {
      if (this.drag.id !== n.id || this.drag.pointerId !== e.pointerId) return;
      const rawDx = e.clientX - this.drag.startX;
      const rawDy = e.clientY - this.drag.startY;
      if (!this.drag.axis) {
        if (Math.abs(rawDx) > 8 || Math.abs(rawDy) > 8) {
          this.drag.axis = Math.abs(rawDx) >= Math.abs(rawDy) ? 'x' : 'y';
        } else {
          return;
        }
      }
      if (this.drag.axis === 'x') {
        this.drag.dx = rawDx;
        this.drag.dy = 0;
      } else {
        this.drag.dx = 0;
        this.drag.dy = Math.min(0, rawDy);
      }
    },
    onPointerUp(e, n) {
      if (this.drag.id !== n.id) return;
      const { dx, dy } = this.drag;
      const swiped = Math.abs(dx) > 64 || dy < -38;
      try {
        e.currentTarget?.releasePointerCapture?.(e.pointerId);
      } catch (err) { /* noop */ }
      this.drag = { id: null, pointerId: null, startX: 0, startY: 0, dx: 0, dy: 0, axis: null };
      if (swiped) {
        this.justSwipedUntil = Date.now() + 180;
        this.dismiss(n.id);
      } else {
        if (Math.abs(dx) > 10 || dy < -10) {
          this.justSwipedUntil = Date.now() + 120;
        }
        this.scheduleTimer(n.id);
      }
    },
    onPointerCancel() {
      const id = this.drag.id;
      this.drag = { id: null, pointerId: null, startX: 0, startY: 0, dx: 0, dy: 0, axis: null };
      if (id) this.scheduleTimer(id);
    },
  },
};
</script>

<style scoped>
.notif-card {
  background: rgba(255, 255, 255, 0.88);
  -webkit-backdrop-filter: blur(26px) saturate(1.85);
  backdrop-filter: blur(26px) saturate(1.85);
  border: none;
  touch-action: none;
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease;
  box-shadow:
    0 12px 32px rgba(15, 23, 42, 0.14),
    0 2px 8px rgba(15, 23, 42, 0.06);
}

.dark .notif-card {
  background: rgba(24, 34, 46, 0.9);
  box-shadow:
    0 14px 36px rgba(0, 0, 0, 0.48),
    0 2px 8px rgba(0, 0, 0, 0.24);
}

.notif-count-badge {
  position: absolute;
  bottom: -2px;
  inset-inline-end: -3px;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  border-radius: 9999px;
  background: var(--tg-blue, #3390ec);
  color: var(--tg-on-accent, #ffffff);
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
}

.notif-expanded-list {
  border-top: 1px solid rgba(15, 23, 42, 0.06);
}

.dark .notif-expanded-list {
  border-top-color: rgba(255, 255, 255, 0.07);
}

.notif-expand-enter-active,
.notif-expand-leave-active {
  transition: max-height 0.22s ease, opacity 0.2s ease;
  overflow: hidden;
}

.notif-expand-enter-from,
.notif-expand-leave-to {
  max-height: 0;
  opacity: 0;
}

.notif-pop-enter-active,
.notif-pop-leave-active {
  transition: opacity 0.24s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.notif-pop-enter-from,
.notif-pop-leave-to {
  opacity: 0;
  transform: translateY(-18px) scale(0.96);
}

.notif-pop-move {
  transition: transform 0.24s ease;
}
</style>

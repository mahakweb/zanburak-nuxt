<template>
  <div class="messenger-notif-layer pointer-events-none fixed inset-x-0 top-0 z-[2000000005] flex flex-col items-center gap-2.5 px-3 pt-3 sm:pt-4">
    <transition-group name="notif-pop">
      <div
        v-for="n in notifications"
        :key="n.id"
        role="button"
        tabindex="0"
        class="notif-card pointer-events-auto w-full max-w-[400px] flex items-center gap-3 ps-3 pe-2.5 py-2.5 rounded-[20px] text-start cursor-pointer select-none active:scale-[0.985] transition"
        @click="$emit('open', n)"
        @keydown.enter.prevent="$emit('open', n)"
      >
        <div class="relative shrink-0">
          <MessengerAvatar :user="n.sender" :name="n.senderName" size="md" />
          <span class="notif-badge-dot" aria-hidden="true">
            <SolarIcon name="chatPlus" class="w-2.5 h-2.5" />
          </span>
        </div>

        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[13.5px] font-bold text-gray-900 dark:text-gray-100 truncate">
              {{ n.senderName || $t('messenger.title') }}
            </span>
            <span class="text-[10.5px] font-semibold text-[var(--tg-blue,#3390ec)] dark:text-[var(--tg-blue-dark,#6ab2f2)] shrink-0">
              {{ $t('messenger.notifNow') }}
            </span>
          </div>
          <div class="notif-body text-[12.5px] text-gray-600 dark:text-gray-300 break-words mt-0.5">
            {{ n.body }}
          </div>
        </div>

        <button
          type="button"
          class="notif-close shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] transition"
          :aria-label="$t('messenger.cancel')"
          @click.stop="$emit('dismiss', n.id)"
        >
          <SolarIcon name="close" class="w-3.5 h-3.5" />
        </button>
      </div>
    </transition-group>
  </div>
</template>

<script>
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
    return { timers: {} };
  },
  watch: {
    notifications: {
      immediate: true,
      handler(list) {
        const ids = new Set((list || []).map((n) => n.id));
        (list || []).forEach((n) => {
          if (this.timers[n.id]) return;
          this.timers[n.id] = setTimeout(() => {
            this.$emit('dismiss', n.id);
          }, this.duration);
        });
        Object.keys(this.timers).forEach((id) => {
          if (!ids.has(id)) {
            clearTimeout(this.timers[id]);
            delete this.timers[id];
          }
        });
      },
    },
  },
  beforeUnmount() {
    Object.values(this.timers).forEach((t) => clearTimeout(t));
    this.timers = {};
  },
};
</script>

<style scoped>
.notif-card {
  background: rgba(255, 255, 255, 0.84);
  -webkit-backdrop-filter: blur(26px) saturate(1.85);
  backdrop-filter: blur(26px) saturate(1.85);
  border: 1px solid rgba(255, 255, 255, 0.7);
  box-shadow:
    0 14px 36px rgba(15, 23, 42, 0.14),
    0 2px 8px rgba(15, 23, 42, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

.dark .notif-card {
  background: rgba(24, 34, 46, 0.84);
  border-color: rgba(255, 255, 255, 0.12);
  box-shadow:
    0 16px 40px rgba(0, 0, 0, 0.48),
    0 2px 8px rgba(0, 0, 0, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.notif-badge-dot {
  position: absolute;
  bottom: -2px;
  inset-inline-end: -2px;
  width: 18px;
  height: 18px;
  border-radius: 9999px;
  background: var(--tg-blue, #3390ec);
  color: var(--tg-on-accent, #ffffff);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 2px solid #ffffff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18);
}

.dark .notif-badge-dot {
  border-color: #18222e;
}

.notif-body {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.4;
}

.notif-pop-enter-active,
.notif-pop-leave-active {
  transition: opacity 0.26s ease, transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}

.notif-pop-enter-from,
.notif-pop-leave-to {
  opacity: 0;
  transform: translateY(-20px) scale(0.95);
}

.notif-pop-move {
  transition: transform 0.26s ease;
}
</style>

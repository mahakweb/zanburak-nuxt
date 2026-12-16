<template>
  <Teleport to="body">
    <transition name="stk-settings-sheet">
      <div
        v-if="open"
        class="stk-settings-root"
        role="presentation"
        @keydown.esc.prevent.stop="$emit('close')"
      >
        <div class="stk-settings-backdrop" aria-hidden="true" @click="$emit('close')" />

        <div
          class="stk-settings-panel"
          role="dialog"
          aria-modal="true"
          :aria-label="titleLabel"
          tabindex="-1"
          @click.stop
        >
          <div class="stk-settings-grabber" aria-hidden="true" />

          <header class="stk-settings-head">
            <div class="stk-settings-head-text min-w-0">
              <h3 class="stk-settings-title truncate">{{ titleLabel }}</h3>
              <p class="stk-settings-subtitle">{{ packsCountLabel }}</p>
            </div>
            <button
              type="button"
              class="stk-settings-close"
              :aria-label="doneLabel"
              @click="$emit('close')"
            >
              <SolarIcon name="close" class="w-4 h-4" />
            </button>
          </header>

          <div class="stk-settings-list custom-stk-scroll">
            <!-- Recently used — fixed summary row -->
            <div class="stk-settings-row is-fixed">
              <span class="stk-settings-icon stk-settings-icon--recent" aria-hidden="true">
                <SolarIcon name="clock" class="w-5 h-5" />
              </span>
              <div class="stk-settings-meta min-w-0 flex-1">
                <div class="stk-settings-name truncate">{{ recentLabel }}</div>
                <div class="stk-settings-sub">{{ stickersCountLabel(recentCount) }}</div>
              </div>
            </div>

            <TransitionGroup name="stk-reorder" tag="div" class="stk-settings-packs">
              <div
                v-for="(pack, index) in packs"
                :key="pack.id"
                class="stk-settings-row"
                :class="{
                  'is-dragging': dragIndex === index,
                  'is-drop-target': dropIndex === index && dragIndex !== index,
                }"
                draggable="true"
                @dragstart="onDragStart(index, $event)"
                @dragover.prevent="onDragOver(index, $event)"
                @drop.prevent="onDrop(index)"
                @dragend="onDragEnd"
              >
                <span
                  class="stk-settings-handle"
                  :title="reorderLabel"
                  aria-hidden="true"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
                    <path d="M7 9h10M7 15h10" />
                  </svg>
                </span>
                <span class="stk-settings-icon" aria-hidden="true">
                  <img
                    v-if="packPreview(pack)"
                    :src="packPreview(pack)"
                    alt=""
                    class="stk-settings-icon-img"
                  >
                  <template v-else>{{ pack.icon || '⭐' }}</template>
                </span>
                <div class="stk-settings-meta min-w-0 flex-1">
                  <div class="stk-settings-name truncate">{{ packTitle(pack) }}</div>
                  <div class="stk-settings-sub">{{ stickersCountLabel((pack.stickers || []).length) }}</div>
                </div>
                <button
                  type="button"
                  class="stk-settings-trash"
                  :title="removeLabel"
                  :aria-label="removeLabel"
                  @click.stop="requestDelete(pack)"
                >
                  <SolarIcon name="trash" class="w-[18px] h-[18px]" />
                </button>
              </div>
            </TransitionGroup>
          </div>

          <footer class="stk-settings-foot">
            <button type="button" class="stk-settings-done" @click="$emit('close')">
              {{ doneLabel }}
            </button>
          </footer>
        </div>
      </div>
    </transition>
  </Teleport>

  <ConfirmDialog
    :open="!!pendingDelete"
    :title="deleteConfirmTitle"
    :confirm-label="removeLabel"
    :danger="true"
    @close="pendingDelete = null"
    @confirm="confirmDelete"
  />
</template>

<script>
import {
  getAllStickerPacks,
  deleteCustomPack,
  uninstallPack,
  reorderStickerPacks,
  packTitleLocalized,
} from './stickerPacks';
import { listRecentStickers } from './stickerGifLibrary';
import ConfirmDialog from './ConfirmDialog.vue';
import SolarIcon from './SolarIcon.vue';
import { useAuthStore } from '@/stores/auth';
import { deleteStickerPackApi, uninstallStickerPackApi } from '@/services/messenger';
import { resolveRenderableAssetUrl } from '@/crypto/messenger/mediaAuth';
import { registerOverlay, OVERLAY_PRIORITY } from './interactionManagers';

export default {
  name: 'StickerSettingsSheet',
  setup() { return { authStore: useAuthStore() }; },
  components: { ConfirmDialog, SolarIcon },
  props: {
    open: { type: Boolean, default: false },
  },
  emits: ['close', 'changed'],
  data() {
    return {
      packs: [],
      recentCount: 0,
      dragIndex: null,
      dropIndex: null,
      pendingDelete: null,
      assetTick: 0,
    };
  },
  computed: {
    titleLabel() {
      return this.tOr('messenger.stickerSettings', 'Stickers and Emoji');
    },
    stickersTabLabel() {
      return this.tOr('messenger.panelStickers', 'Stickers');
    },
    packsCountLabel() {
      const n = this.packs.length;
      return `${n} ${this.stickersTabLabel}`;
    },
    recentLabel() {
      return this.tOr('messenger.stickerRecent', 'Recently used');
    },
    doneLabel() {
      const done = this.tOr('messenger.stickerSettingsDone', '');
      if (done) return done;
      return this.tOr('messenger.done', 'Done');
    },
    removeLabel() {
      return this.tOr('messenger.stickerRemovePack', 'Remove');
    },
    reorderLabel() {
      return this.tOr('messenger.reorder', 'Reorder');
    },
    deleteConfirmTitle() {
      if (!this.pendingDelete) return this.tOr('messenger.stickerSettingsDeleteConfirm', 'Remove this sticker pack?');
      const name = this.packTitle(this.pendingDelete);
      return this.tOr('messenger.stickerSettingsDeleteConfirm', 'Remove this sticker pack?')
        + (name ? `\n${name}` : '');
    },
  },
  watch: {
    open(v) {
      if (v) {
        this.reload();
        if (this._unregisterOverlay) {
          this._unregisterOverlay();
          this._unregisterOverlay = null;
        }
        this._unregisterOverlay = registerOverlay({
          kind: 'sheet',
          priority: OVERLAY_PRIORITY.sheet + 5,
          close: () => {
            if (this.pendingDelete) {
              this.pendingDelete = null;
              return 'keep';
            }
            this.$emit('close');
            return true;
          },
        });
      } else if (this._unregisterOverlay) {
        this._unregisterOverlay();
        this._unregisterOverlay = null;
      }
    },
  },
  mounted() {
    if (this.open && !this._unregisterOverlay) {
      this._unregisterOverlay = registerOverlay({
        kind: 'sheet',
        priority: OVERLAY_PRIORITY.sheet + 5,
        close: () => {
          if (this.pendingDelete) {
            this.pendingDelete = null;
            return 'keep';
          }
          this.$emit('close');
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
  },
  methods: {
    tOr(key, fallback) {
      const t = this.$t(key);
      return t !== key ? t : fallback;
    },
    reload() {
      this.packs = getAllStickerPacks().map((p) => ({ ...p }));
      this.recentCount = listRecentStickers().length;
      this.dragIndex = null;
      this.dropIndex = null;
      this.pendingDelete = null;
    },
    packTitle(pack) {
      return packTitleLocalized(pack, this.$i18n?.locale);
    },
    packPreview(pack) {
      void this.assetTick;
      const first = (pack?.stickers || []).find((s) => s.kind === 'image' && s.src);
      if (!first?.src) return null;
      return resolveRenderableAssetUrl(first.src, () => {
        this.assetTick += 1;
      }) || null;
    },
    stickersCountLabel(count) {
      const n = Number(count) || 0;
      const t = this.$t('messenger.stickersCount', { count: n });
      if (t !== 'messenger.stickersCount') return t;
      const alt = this.$t('messenger.stickerCount', { n });
      if (alt !== 'messenger.stickerCount') return alt;
      return `${n} stickers`;
    },
    persistOrder() {
      reorderStickerPacks(this.packs.map((p) => p.id));
      this.$emit('changed');
    },
    onDragStart(index, event) {
      this.dragIndex = index;
      this.dropIndex = index;
      try {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', String(index));
        // Slightly transparent drag ghost
        if (event.target && event.dataTransfer.setDragImage) {
          const row = event.currentTarget;
          if (row) event.dataTransfer.setDragImage(row, 24, 24);
        }
      } catch (e) { /* noop */ }
    },
    onDragOver(index) {
      if (this.dragIndex == null || this.dragIndex === index) {
        this.dropIndex = index;
        return;
      }
      const next = [...this.packs];
      const [item] = next.splice(this.dragIndex, 1);
      next.splice(index, 0, item);
      this.packs = next;
      this.dragIndex = index;
      this.dropIndex = index;
    },
    onDrop() {
      this.persistOrder();
      this.dragIndex = null;
      this.dropIndex = null;
    },
    onDragEnd() {
      if (this.dragIndex != null) this.persistOrder();
      this.dragIndex = null;
      this.dropIndex = null;
    },
    requestDelete(pack) {
      if (!pack?.id) return;
      this.pendingDelete = pack;
    },
    async confirmDelete() {
      const pack = this.pendingDelete;
      this.pendingDelete = null;
      if (!pack?.id) return;
      const meId = this.authStore?.status?.userInfo?.id;
      const isOwner = pack.ownerId != null && meId != null
        ? Number(pack.ownerId) === Number(meId)
        : !!pack.custom;
      deleteCustomPack(pack.id);
      uninstallPack(pack.id);
      this.reload();
      this.$emit('changed');
      if (isOwner) {
        deleteStickerPackApi(pack.id).catch(() => uninstallStickerPackApi(pack.id).catch(() => {}));
      } else {
        uninstallStickerPackApi(pack.id).catch(() => {});
      }
    },
  },
};
</script>

<style scoped>
.stk-settings-root {
  position: fixed;
  inset: 0;
  z-index: 2000000400;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 0;
}
.stk-settings-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.3);
  -webkit-backdrop-filter: blur(10px) saturate(1.2);
  backdrop-filter: blur(10px) saturate(1.2);
}
.stk-settings-panel {
  --stk-set-fg: #111827;
  --stk-set-muted: #64748b;
  --stk-set-divider: rgba(15, 23, 42, 0.08);
  --stk-set-surface: rgba(15, 23, 42, 0.05);
  --stk-set-surface-hover: rgba(15, 23, 42, 0.09);
  --stk-set-handle: #64748b;
  --stk-set-handle-hover: #334155;
  position: relative;
  width: 100%;
  max-width: 100%;
  max-height: min(76vh, 520px);
  display: flex;
  flex-direction: column;
  border-radius: 22px 22px 0 0;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.84);
  color: var(--stk-set-fg);
  box-shadow: 0 -10px 38px rgba(15, 23, 42, 0.18), 0 1px 0 rgba(255, 255, 255, 0.5) inset;
  border: 1px solid rgba(255, 255, 255, 0.56);
  border-bottom: 0;
  -webkit-backdrop-filter: blur(32px) saturate(1.85);
  backdrop-filter: blur(32px) saturate(1.85);
  padding-bottom: env(safe-area-inset-bottom, 0);
  will-change: transform;
  font-family: 'YekanBakh', 'MsgUiDigits', var(--msg-font-ui, system-ui), -apple-system, 'Segoe UI', Roboto, sans-serif;
  font-size: 13px;
}
:global(html.dark) .stk-settings-panel,
:global(.dark) .stk-settings-panel {
  --stk-set-fg: #f1f5f9;
  --stk-set-muted: #8b98a5;
  --stk-set-divider: rgba(255, 255, 255, 0.08);
  --stk-set-surface: rgba(255, 255, 255, 0.06);
  --stk-set-surface-hover: rgba(255, 255, 255, 0.1);
  --stk-set-handle: #6b7682;
  --stk-set-handle-hover: #a2acb4;
  background: rgba(23, 33, 43, 0.88);
  box-shadow: 0 -12px 44px rgba(0, 0, 0, 0.5), 0 1px 0 rgba(255, 255, 255, 0.08) inset;
  border-color: rgba(255, 255, 255, 0.12);
}
@media (min-width: 640px) {
  .stk-settings-root {
    padding: 20px 16px 24px;
  }
  .stk-settings-panel {
    max-width: min(410px, 92vw);
    max-height: min(72vh, 500px);
    border-bottom: 1px solid rgba(255, 255, 255, 0.56);
    border-radius: 22px;
    box-shadow: 0 20px 56px rgba(15, 23, 42, 0.24), 0 1px 0 rgba(255, 255, 255, 0.5) inset;
  }
  :global(html.dark) .stk-settings-panel,
  :global(.dark) .stk-settings-panel {
    border-bottom-color: rgba(255, 255, 255, 0.12);
    box-shadow: 0 22px 60px rgba(0, 0, 0, 0.56), 0 1px 0 rgba(255, 255, 255, 0.08) inset;
  }
}
.stk-settings-grabber {
  width: 36px;
  height: 4px;
  border-radius: 999px;
  background: rgba(120, 130, 140, 0.45);
  margin: 8px auto 4px;
  flex-shrink: 0;
}
.stk-settings-head {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 14px 12px;
  border-bottom: 1px solid var(--stk-set-divider);
}
.stk-settings-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: -0.01em;
  text-align: start;
  color: var(--stk-set-fg);
}
.stk-settings-subtitle {
  margin: 2px 0 0;
  font-size: 11.5px;
  color: var(--stk-set-muted);
}
.stk-settings-close {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  color: var(--stk-set-muted);
  background: var(--stk-set-surface);
  flex-shrink: 0;
  transition: background-color 0.14s ease, color 0.14s ease;
}
.stk-settings-close:hover {
  background: var(--stk-set-surface-hover);
  color: var(--stk-set-fg);
}

/* Custom thin Telegram-style scrollbar */
.stk-settings-list.custom-stk-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 4px 0 8px;
  scrollbar-width: thin;
  scrollbar-color: rgba(130, 140, 150, 0.35) transparent;
}
.stk-settings-list.custom-stk-scroll::-webkit-scrollbar {
  width: 6px;
}
.stk-settings-list.custom-stk-scroll::-webkit-scrollbar-track {
  background: transparent;
  margin: 4px 0;
}
.stk-settings-list.custom-stk-scroll::-webkit-scrollbar-button {
  display: none;
  width: 0;
  height: 0;
}
.stk-settings-list.custom-stk-scroll::-webkit-scrollbar-thumb {
  background-color: rgba(130, 140, 150, 0.35);
  border-radius: 999px;
  border: 1px solid transparent;
  background-clip: padding-box;
}
.stk-settings-list.custom-stk-scroll::-webkit-scrollbar-thumb:hover {
  background-color: rgba(160, 170, 180, 0.55);
}

.stk-settings-packs {
  display: flex;
  flex-direction: column;
}
.stk-settings-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  user-select: none;
  transition: background-color 0.16s ease, transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.18s ease;
}
.stk-settings-row.is-dragging {
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.14);
  opacity: 0.88;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.25);
  z-index: 2;
  position: relative;
}
.stk-settings-row.is-drop-target:not(.is-dragging) {
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.06);
}
.stk-settings-row.is-fixed {
  opacity: 0.92;
}
.stk-settings-handle {
  width: 22px;
  height: 36px;
  display: grid;
  place-items: center;
  color: var(--stk-set-handle);
  cursor: grab;
  flex-shrink: 0;
  border-radius: 6px;
  transition: color 0.14s ease, background 0.14s ease;
}
.stk-settings-handle:hover {
  color: var(--stk-set-handle-hover);
  background: var(--stk-set-surface);
}
.stk-settings-handle:active {
  cursor: grabbing;
}
.stk-settings-handle.is-disabled {
  opacity: 0.35;
  cursor: default;
  pointer-events: none;
}
.stk-settings-handle.is-disabled:hover {
  background: transparent;
  color: var(--stk-set-handle);
}
.stk-settings-handle svg {
  width: 16px;
  height: 16px;
}
.stk-settings-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  font-size: 24px;
  line-height: 1;
  background: var(--stk-set-surface);
  flex-shrink: 0;
  overflow: hidden;
}
.stk-settings-icon--recent {
  color: var(--tg-blue, #3390ec);
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.12);
}
.stk-settings-icon-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.stk-settings-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--stk-set-fg);
}
.stk-settings-sub {
  margin-top: 2px;
  font-size: 12px;
  color: var(--stk-set-muted);
}
.stk-settings-trash {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  color: var(--stk-set-muted);
  flex-shrink: 0;
  transition: color 0.14s ease, background 0.14s ease;
}
.stk-settings-trash:hover {
  color: #e53935;
  background: rgba(223, 63, 64, 0.12);
}
.stk-settings-trash svg {
  width: 18px;
  height: 18px;
}
.stk-settings-foot {
  flex-shrink: 0;
  display: flex;
  padding: 10px 14px 14px;
  border-top: 1px solid var(--stk-set-divider);
}
.stk-settings-done {
  width: 100%;
  height: 40px;
  border-radius: 13px;
  font-size: 13.5px;
  font-weight: 600;
  color: #fff;
  background: var(--tg-blue, #3390ec);
  box-shadow: 0 4px 14px rgba(var(--tg-blue-rgb, 51, 144, 236), 0.28);
  transition: filter 0.14s ease, transform 0.12s ease;
}
.stk-settings-done:hover {
  filter: brightness(1.06);
}
.stk-settings-done:active {
  transform: scale(0.985);
}

/* Smooth reorder animation */
.stk-reorder-move {
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}
.stk-reorder-enter-active,
.stk-reorder-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.stk-reorder-enter-from,
.stk-reorder-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
.stk-reorder-leave-active {
  position: absolute;
  width: 100%;
}

.stk-settings-sheet-enter-active,
.stk-settings-sheet-leave-active {
  transition: opacity 0.22s ease;
}
.stk-settings-sheet-enter-active .stk-settings-panel,
.stk-settings-sheet-leave-active .stk-settings-panel {
  transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;
}
.stk-settings-sheet-enter-from,
.stk-settings-sheet-leave-to {
  opacity: 0;
}
.stk-settings-sheet-enter-from .stk-settings-panel,
.stk-settings-sheet-leave-to .stk-settings-panel {
  transform: translateY(100%);
  opacity: 0.96;
}
@media (min-width: 640px) {
  .stk-settings-sheet-enter-from .stk-settings-panel,
  .stk-settings-sheet-leave-to .stk-settings-panel {
    transform: translateY(28px) scale(0.98);
    opacity: 0;
  }
}
</style>

<template>
  <transition name="mini-player">
    <div
      v-if="visible"
      class="media-mini-player"
      :class="overlay ? 'is-overlay' : 'is-docked'"
      dir="ltr"
      @pointerdown.prevent
      @mousedown.prevent
    >
      <div class="mini-controls">
        <button
          type="button"
          class="mini-nav"
          :disabled="!hasPrev || switching"
          aria-label="Previous"
          @click.stop="playAdjacent(-1)"
        >
          <SolarIcon name="skipPrev" class="w-4 h-4" />
        </button>
        <UploadProgressRing
          v-if="isDownloading"
          :percent="downloadPercent"
          size="sm"
          cancelable
          :cancel-label="$t('messenger.cancel')"
          @cancel="cancelDownload"
        />
        <button v-else type="button" class="mini-play" :aria-label="playing ? 'pause' : 'play'" @click.stop="toggle">
          <SolarIcon v-if="!playing" name="play" class="w-4 h-4 ms-0.5" />
          <SolarIcon v-else name="pause" class="w-4 h-4" />
        </button>
        <button
          type="button"
          class="mini-nav"
          :disabled="!hasNext || switching"
          aria-label="Next"
          @click.stop="playAdjacent(1)"
        >
          <SolarIcon name="skipNext" class="w-4 h-4" />
        </button>
      </div>

      <button
        type="button"
        class="mini-jump flex items-center gap-2.5 flex-1 min-w-0 text-start bg-transparent border-0 p-0 cursor-pointer"
        @click="jumpToTrack"
      >
        <div v-if="coverUrl && !coverFailed" class="mini-cover" :class="{ 'is-spinning': playing }">
          <img :src="coverUrl" alt="" class="mini-cover-img" draggable="false" @error="coverFailed = true" />
        </div>
        <div v-else class="mini-cover mini-cover--fallback">
          <SolarIcon name="audioLinear" class="w-4 h-4" />
        </div>
        <div class="mini-body min-w-0">
          <div class="mini-title truncate">{{ title }}</div>
          <div class="mini-sub truncate">
            <span v-if="snap.subtitle">{{ snap.subtitle }} · </span>
            <span class="tabular-nums">{{ currentLabel }} / {{ durationLabel }}</span>
          </div>
        </div>
      </button>

      <div class="mini-actions">
        <button
          type="button"
          class="mini-speed"
          :title="'Playback speed'"
          @click.stop="cycleSpeed"
        >
          {{ speedLabel }}
        </button>
        <button type="button" class="mini-close" :title="$t('messenger.cancel')" @click.stop="close">
          <SolarIcon name="close" class="w-4 h-4" />
        </button>
      </div>

      <div class="mini-seek-edge" @pointerdown.prevent="onSeekPointer">
        <div class="mini-seek-fill" :style="{ width: `${progress * 100}%` }" />
      </div>
    </div>
  </transition>
</template>

<script>
import { useMessengerStore } from '@/stores/messenger'
import { mapState } from 'pinia'
import {
  subscribeMediaPlayer,
  toggleMediaPlayer,
  stopMediaPlayer,
  seekMediaPlayerRatio,
  playMediaTrack,
  setMediaPlayerEndedHook,
  getMediaPlayerState,
  cycleMediaPlaybackRate,
  getMediaPlaybackRate,
  setMediaPlayerBuffering,
} from './mediaPlayer';
import { formatDuration, parseAudioTitle } from './mediaHelpers';
import { downloadMedia, getCachedBlobUrl, isMediaDownloaded, markMediaDownloaded } from './mediaCache';
import { cancelMediaDownload, subscribeMediaManager, getMediaTaskState } from './mediaManager';
import { enqueueBackgroundDownload } from './mediaBackground';
import UploadProgressRing from './UploadProgressRing.vue';
import SolarIcon from './SolarIcon.vue';

export default {
  name: 'MediaMiniPlayer',
  components: { SolarIcon, UploadProgressRing },
  emits: ['jump-to-message', 'open-playlist'],
  props: {
    /** When true, float over chat without shifting layout. */
    overlay: { type: Boolean, default: false },
    /** Only one active player instance should auto-advance on track end. */
    autoAdvance: { type: Boolean, default: true },
    /** 'chat' (inside ChatArea) | 'sidebar' (top of MessengerSidebar) | 'any'. */
    placement: { type: String, default: 'any' },
    /** Currently open conversation id (used on desktop to place player in matching ChatArea vs Sidebar). */
    conversationId: { type: [Number, String], default: null },
  },
  data() {
    return {
      isDesktop: typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(min-width: 1024px)').matches
        : false,
      _desktopMq: null,
      _onDesktopChange: null,
      snap: {
        active: false,
        playing: false,
        title: '',
        subtitle: '',
        coverUrl: null,
        current: 0,
        duration: 0,
        type: null,
        messageId: null,
        conversationId: null,
        src: null,
      },
      switching: false,
      coverFailed: false,
      unsub: null,
      mgrUnsub: null,
      dlTick: 0,
    };
  },
  computed: {
    ...mapState(useMessengerStore, ['messages']),
    isTrackActive() {
      return !!this.snap.active && (this.snap.type === 'voice' || this.snap.type === 'audio');
    },
    matchesOpenConversation() {
      return this.conversationId != null
        && this.snap?.conversationId != null
        && String(this.conversationId) === String(this.snap.conversationId);
    },
    visible() {
      if (!this.isTrackActive) return false;
      if (this.isDesktop) {
        if (this.placement === 'chat') return this.matchesOpenConversation;
        if (this.placement === 'sidebar') return !this.matchesOpenConversation;
      }
      return true;
    },
    effectiveAutoAdvance() {
      if (!this.visible) return false;
      if (this.isDesktop) return true;
      return !!this.autoAdvance;
    },
    playing() {
      return !!this.snap.playing;
    },
    buffering() {
      return !!this.snap.buffering;
    },
    activeTrackTask() {
      void this.dlTick;
      const url = this.snap?.remoteUrl || this.snap?.src || null;
      return url ? getMediaTaskState(url) : null;
    },
    isDownloading() {
      if (this.activeTrackTask?.downloading) return true;
      return !!(this.buffering && !this.playing);
    },
    downloadPercent() {
      if (this.activeTrackTask?.downloading) {
        return this.activeTrackTask.percent || 0;
      }
      const p = Number(this.snap?.downloadProgress);
      if (Number.isFinite(p) && p > 0 && p < 1) {
        return Math.max(1, Math.min(99, Math.round(p * 100)));
      }
      return 0;
    },
    title() {
      return this.snap.title || (this.snap.type === 'voice'
        ? this.$t('messenger.mediaVoice')
        : this.$t('messenger.mediaAudio'));
    },
    coverUrl() {
      return this.snap.coverUrl || null;
    },
    progress() {
      const d = Number(this.snap.duration) || 0;
      if (!d) return 0;
      return Math.max(0, Math.min(1, (Number(this.snap.current) || 0) / d));
    },
    currentLabel() {
      return formatDuration(this.snap.current);
    },
    durationLabel() {
      return formatDuration(this.snap.duration);
    },
    playlist() {
      const cid = this.snap.conversationId;
      if (cid == null) return [];
      const type = this.snap.type || 'audio';
      const list = this.messages?.[cid] || [];
      return list.filter((m) => m
        && m.type === type
        && !m.deleted
        && (m.meta?.url || m.meta?.local_url));
    },
    currentIndex() {
      const id = this.snap.messageId;
      if (id == null) return -1;
      return this.playlist.findIndex((m) => String(m.id) === String(id));
    },
    hasPrev() {
      return this.currentIndex > 0;
    },
    hasNext() {
      const i = this.currentIndex;
      return i >= 0 && i < this.playlist.length - 1;
    },
    speedLabel() {
      const rate = this.snap.playbackRate || getMediaPlaybackRate() || 1;
      return `${rate}x`;
    },
  },
  mounted() {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this._desktopMq = window.matchMedia('(min-width: 1024px)');
      this.isDesktop = !!this._desktopMq.matches;
      this._onDesktopChange = (e) => { this.isDesktop = !!e.matches; };
      if (this._desktopMq.addEventListener) {
        this._desktopMq.addEventListener('change', this._onDesktopChange);
      } else if (this._desktopMq.addListener) {
        this._desktopMq.addListener(this._onDesktopChange);
      }
    }
    this.unsub = subscribeMediaPlayer((s) => {
      this.snap = s;
    });
    this.mgrUnsub = subscribeMediaManager(() => {
      this.dlTick += 1;
    });
    this._syncEndedHook();
  },
  watch: {
    coverUrl() {
      this.coverFailed = false;
    },
    effectiveAutoAdvance() {
      this._syncEndedHook();
    },
    // Only stop playback if the playing message was previously in the chat list and removed/deleted.
    playlist(nextList, prevList) {
      if (!this.snap.active || this.snap.messageId == null) return;
      if (!Array.isArray(prevList) || !prevList.length) return;
      const wasPresent = prevList.some((m) => String(m.id) === String(this.snap.messageId));
      if (wasPresent && this.currentIndex < 0) {
        stopMediaPlayer();
      }
    },
  },
  beforeUnmount() {
    if (this._desktopMq && this._onDesktopChange) {
      if (this._desktopMq.removeEventListener) {
        this._desktopMq.removeEventListener('change', this._onDesktopChange);
      } else if (this._desktopMq.removeListener) {
        this._desktopMq.removeListener(this._onDesktopChange);
      }
      this._desktopMq = null;
      this._onDesktopChange = null;
    }
    if (this.unsub) this.unsub();
    if (this.mgrUnsub) this.mgrUnsub();
    if (this._ownsEndedHook) {
      setMediaPlayerEndedHook(null);
      this._ownsEndedHook = false;
    }
  },
  methods: {
    _syncEndedHook() {
      if (this.effectiveAutoAdvance) {
        this._ownsEndedHook = true;
        setMediaPlayerEndedHook(() => {
          if (this.hasNext) this.playAdjacent(1);
        });
      } else if (this._ownsEndedHook) {
        setMediaPlayerEndedHook(null);
        this._ownsEndedHook = false;
      }
    },
    toggle() {
      toggleMediaPlayer().catch(() => {});
    },
    cancelDownload() {
      const remoteUrl = this.snap?.remoteUrl;
      if (remoteUrl && !String(remoteUrl).startsWith('blob:')) {
        cancelMediaDownload(remoteUrl, { persist: true });
      }
      const url = this.snap?.src;
      if (url && !String(url).startsWith('blob:')) {
        cancelMediaDownload(url, { persist: true });
      }
      const cid = this.snap?.conversationId;
      const mid = this.snap?.messageId;
      if (cid != null && mid != null) {
        const list = this.messages?.[cid] || [];
        const msg = list.find((m) => String(m?.id) === String(mid));
        const remote = msg?.meta?.url;
        if (remote) cancelMediaDownload(remote, { persist: true });
      }
      setMediaPlayerBuffering(false);
    },
    cycleSpeed() {
      cycleMediaPlaybackRate();
    },
    close() {
      stopMediaPlayer();
    },
    onSeekPointer(e) {
      const el = e.currentTarget;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = (e.clientX ?? e.touches?.[0]?.clientX ?? 0) - rect.left;
      seekMediaPlayerRatio(x / Math.max(1, rect.width));
    },
    async playAdjacent(dir) {
      if (this.switching) return;
      const i = this.currentIndex;
      if (i < 0) return;
      const next = this.playlist[i + dir];
      if (!next) return;
      // Prefetch neighbor in background for seamless skip.
      const neighbor = this.playlist[i + dir * 2];
      if (neighbor?.meta?.url) {
        enqueueBackgroundDownload(neighbor.meta.url, {
          message: neighbor,
          priority: 1,
          progressive: false,
        }).catch(() => {});
      }
      this.switching = true;
      try {
        await this.playMessage(next);
      } finally {
        this.switching = false;
      }
    },
    async resolveSrc(message) {
      const meta = message?.meta || {};
      let url = meta.local_url || meta.url || null;
      if (!url) return null;
      if (String(url).startsWith('blob:')) return url;
      const cached = await getCachedBlobUrl(url, message);
      if (cached) return cached;
      if (isMediaDownloaded(url, message)) {
        return (await getCachedBlobUrl(url, message)) || url;
      }
      try {
        const res = await downloadMedia(url, { message });
        markMediaDownloaded(url, message);
        return res.blobUrl || res.remoteUrl || url;
      } catch (e) {
        return url;
      }
    },
    trackMeta(message) {
      const meta = message?.meta || {};
      const name = meta.name || meta.title || '';
      let title = meta.title || '';
      let artist = meta.artist || '';
      if (!title) {
        const parsed = parseAudioTitle(name);
        title = parsed.title || name || this.$t('messenger.mediaAudio');
        if (!artist) artist = parsed.artist || '';
      }
      if (message.type === 'voice') {
        title = this.$t('messenger.mediaVoice');
        artist = '';
      }
      return {
        title,
        subtitle: artist || (meta.duration != null ? formatDuration(meta.duration) : ''),
        coverUrl: meta.cover_url || meta.local_cover || null,
        duration: Number(meta.duration) || 0,
      };
    },
    jumpToTrack() {
      if (!this.snap?.conversationId || !this.snap?.messageId) return;
      this.$emit('open-playlist', {
        conversationId: this.snap.conversationId,
        messageId: this.snap.messageId,
      });
    },
    async playMessage(message) {
      const src = await this.resolveSrc(message);
      if (!src) return;
      const info = this.trackMeta(message);
      const cid = this.snap.conversationId
        ?? message.conversation_id
        ?? getMediaPlayerState().conversationId;
      await playMediaTrack({
        src,
        remoteUrl: message?.meta?.url || null,
        title: info.title,
        subtitle: info.subtitle,
        coverUrl: info.coverUrl,
        messageId: message.id,
        conversationId: cid,
        type: message.type,
        duration: info.duration,
        downloadProgress: 1,
      });
    },
  },
};
</script>

<style scoped>
.media-mini-player {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 46px;
  padding: 6px 12px 8px;
  background: #f4f4f5;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  z-index: 20;
  flex-shrink: 0;
  pointer-events: auto;
}
.media-mini-player.is-overlay,
.media-mini-player.is-docked {
  margin: 0;
  border-radius: 0;
  box-shadow: none;
}
.dark .media-mini-player {
  background: #0e1621;
  border-bottom-color: rgba(255, 255, 255, 0.06);
}
.mini-actions {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}
.mini-jump {
  min-width: 0;
}
.mini-sub {
  font-size: 11px;
  font-weight: 500;
  color: #707579;
  line-height: 1.2;
}
.dark .mini-sub {
  color: #8b98a5;
}
.mini-seek-edge {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.14);
  cursor: pointer;
}
.mini-seek-edge .mini-seek-fill {
  height: 100%;
  background: var(--tg-blue, #3390ec);
  transition: width 0.08s linear;
}
@media (min-width: 1024px) {
  .media-mini-player {
    padding-bottom: 10px;
  }
  .mini-seek-edge {
    left: 12px;
    right: 12px;
    bottom: 2px;
    border-radius: 999px;
    transition: height 0.16s ease, bottom 0.16s ease;
  }
  .mini-seek-edge::before {
    content: '';
    position: absolute;
    inset: -6px 0;
  }
  .mini-seek-edge:hover {
    height: 5px;
    bottom: 3px;
  }
  .mini-seek-edge .mini-seek-fill {
    border-radius: 999px;
  }
}
.mini-cover {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 999px;
  overflow: hidden;
  background: #111;
  border: 1.5px solid rgba(15, 23, 42, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fde68a;
}
.mini-cover--fallback {
  background: radial-gradient(circle at 30% 30%, #333 0%, #111 70%);
}
.mini-cover.is-spinning {
  animation: mini-cover-spin 8s linear infinite;
}
.mini-cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.mini-controls {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}
.mini-play {
  width: 34px;
  height: 34px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--tg-on-accent, #fff);
  background: var(--tg-blue, #3390ec);
  border: 0;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
  cursor: pointer;
  flex-shrink: 0;
  position: relative;
}
.mini-buffer {
  position: absolute;
  inset: 3px;
  border-radius: 999px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
  animation: mini-spin 0.7s linear infinite;
}
@keyframes mini-spin {
  to { transform: rotate(360deg); }
}
.mini-nav {
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #64748b;
  background: transparent;
  flex-shrink: 0;
  cursor: pointer;
}
.mini-nav:disabled {
  opacity: 0.28;
  cursor: default;
}
.mini-nav:not(:disabled):hover {
  background: rgba(15, 23, 42, 0.06);
  color: #334155;
}
.mini-speed {
  min-width: 2.25rem;
  height: 28px;
  padding: 0 0.35rem;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
  color: inherit;
  background: transparent;
  border: none;
  cursor: pointer;
  opacity: 0.85;
}
.mini-speed:hover {
  background: rgba(15, 23, 42, 0.06);
  opacity: 1;
}
.dark .mini-nav {
  color: #94a3b8;
}
.dark .mini-nav:not(:disabled):hover {
  background: rgba(255, 255, 255, 0.08);
  color: #e2e8f0;
}
.mini-close {
  width: 32px;
  height: 32px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  color: #94a3b8;
  border: 0;
  flex-shrink: 0;
  cursor: pointer;
}
.mini-close:hover {
  background: rgba(15, 23, 42, 0.06);
}
.dark .mini-close:hover {
  background: rgba(255, 255, 255, 0.08);
}
.mini-body {
  flex: 1;
  min-width: 0;
}
.mini-title {
  font-size: 12px;
  font-weight: 700;
  color: #334155;
  margin-bottom: 3px;
}
.dark .mini-title {
  color: #e2e8f0;
}
.mini-seek {
  padding: 4px 0;
  cursor: pointer;
}
.mini-seek-track {
  height: 3px;
  border-radius: 999px;
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.2);
  overflow: hidden;
}
.mini-seek-fill {
  height: 100%;
  background: var(--tg-blue, #3390ec);
  border-radius: 999px;
}
.mini-times {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  font-weight: 600;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
  margin-top: 1px;
}
.mini-player-enter-active,
.mini-player-leave-active {
  transition: opacity var(--tg-dur-fast, 140ms) ease,
    transform var(--tg-dur-normal, 200ms) var(--tg-ease-out, cubic-bezier(0.22, 1, 0.36, 1));
}
.mini-player-enter-from,
.mini-player-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.98);
}
@keyframes mini-cover-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>

<style>
@keyframes mini-cover-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>

<template>
  <BottomSheetDrawer
    :model-value="open"
    :draggable="true"
    :fit-content="false"
    :initial-height="0.58"
    :min-height="0.28"
    :max-height="isDesktop ? 0.72 : 0.92"
    :auto-close-on-min="true"
    :auto-fullscreen-on-max="!isDesktop"
    :close-on-backdrop="true"
    :lock-scroll="true"
    backdrop-z-class="z-[2000000030]"
    panel-z-class="z-[2000000040]"
    max-width-class="max-w-md"
    :panel-class="panelClass"
    content-class="flex-1 min-h-0 flex flex-col overflow-hidden p-0"
    :backdrop-class="backdropClass"
    @update:modelValue="(v) => { if (!v) close(); }"
    @fullscreen-change="(v) => { isMobileFullscreen = !!v; }"
    @close="close"
  >
    <div
      class="playlist-inner flex-1 min-h-0 flex flex-col overflow-hidden"
      :dir="isRtl ? 'rtl' : 'ltr'"
      @click="closeMenu"
    >
      <!-- Header: ONLY shown when dragged to fullscreen on mobile (never on desktop or normal sheet) -->
      <header
        v-if="!isDesktop && isMobileFullscreen"
        class="flex items-center justify-between gap-2 px-4 h-12 flex-shrink-0 border-b border-black/[0.06] dark:border-white/[0.07]"
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <SolarIcon name="audioLinear" class="w-5 h-5 text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] flex-shrink-0" />
          <h3 class="text-[15px] font-bold text-gray-900 dark:text-gray-100 truncate">
            {{ $t('messenger.sharedMediaMusic') }}
          </h3>
        </div>
        <button
          type="button"
          class="p-2 -me-1 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/10 text-[#707579] dark:text-[#8b98a5] transition"
          :title="$t('messenger.cancel')"
          :aria-label="$t('messenger.cancel')"
          @click.stop="close"
        >
          <SolarIcon name="close" class="w-5 h-5" />
        </button>
      </header>

      <!-- Track list (20 per page, instant store seed + lazy download on play) -->
      <div
        ref="listEl"
        class="playlist-list flex-1 min-h-0 overflow-y-auto tg-scroll"
        @scroll="onListScroll"
      >
        <div v-if="loading && !tracks.length" class="py-12 flex items-center justify-center">
          <span class="playlist-spinner" />
        </div>

        <div v-else-if="!loading && !tracks.length" class="py-12 px-6 text-center text-sm text-[#707579] dark:text-[#8b98a5]">
          {{ $t('messenger.sharedMediaEmptyMusic') }}
        </div>

        <div
          v-for="(track, idx) in tracks"
          :key="track.id"
          class="playlist-row relative flex items-center gap-3 px-3.5 py-2.5 cursor-pointer transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
          :class="{
            'is-active bg-[rgba(var(--tg-blue-rgb),0.08)] dark:bg-[rgba(var(--tg-blue-rgb),0.14)]': isActiveTrack(track),
            'has-divider': idx < tracks.length - 1,
          }"
          @click="onRowClick(track)"
        >
          <!-- Cover + Play/Pause/Download button -->
          <button
            type="button"
            class="playlist-cover-btn relative w-11 h-11 rounded-full flex-shrink-0 flex items-center justify-center overflow-visible border-0 p-0 cursor-pointer bg-transparent"
            :aria-label="isTrackPlaying(track) ? 'pause' : 'play'"
            @click.stop="onRowClick(track)"
          >
            <span class="w-11 h-11 rounded-full overflow-hidden flex items-center justify-center bg-[#1c2733] text-[#fde68a] ring-1 ring-black/10 dark:ring-white/10 relative">
              <img
                v-if="trackCover(track)"
                :src="trackCover(track)"
                alt=""
                class="w-full h-full object-cover"
                draggable="false"
                @error="onCoverError(trackCover(track))"
              />
              <span v-if="isTrackDownloading(track)" class="absolute inset-0 flex items-center justify-center">
                <UploadProgressRing
                  size="sm"
                  :percent="trackDownloadPercent(track)"
                  cancelable
                  :cancel-label="$t('messenger.cancel')"
                  @cancel="cancelTrackDownload(track)"
                />
              </span>
              <span v-else class="absolute inset-0 bg-black/35 flex items-center justify-center text-white">
                <SolarIcon v-if="isTrackPlaying(track)" name="pause" class="w-4 h-4" />
                <SolarIcon v-else name="play" class="w-4 h-4 ms-0.5" />
              </span>
            </span>
          </button>

          <!-- Title + Artist/Album -->
          <div class="flex-1 min-w-0">
            <div
              class="text-[13.5px] font-semibold truncate"
              :class="isActiveTrack(track) ? 'text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)]' : 'text-gray-900 dark:text-gray-100'"
            >
              {{ trackTitle(track) }}
            </div>
            <div class="text-[12px] text-[#707579] dark:text-[#8b98a5] truncate mt-0.5">
              {{ trackSubtitle(track) }}
            </div>
          </div>

          <!-- 3-dots menu trigger -->
          <button
            type="button"
            class="p-2 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/10 text-[#707579] dark:text-[#8b98a5] flex-shrink-0 transition"
            :aria-label="$t('messenger.more')"
            @click.stop="openTrackMenu(track, $event)"
          >
            <SolarIcon name="moreDotsVertical" class="w-4 h-4" />
          </button>
        </div>

        <div v-if="loadingMore" class="py-3 flex items-center justify-center">
          <span class="playlist-spinner playlist-spinner--sm" />
        </div>
      </div>

      <!-- Fixed bottom player (never scrolls with list) -->
      <div
        v-if="activeDisplayTrack || snap.active"
        class="playlist-footer flex-shrink-0 border-t border-black/[0.06] dark:border-white/[0.07] px-4 pt-3 pb-4"
      >
        <!-- Top row: cover + 2-row title/artist + playback speed -->
        <div class="flex items-center gap-3">
          <div class="w-11 h-11 rounded-full overflow-hidden flex-shrink-0 bg-[#1c2733] text-[#fde68a] flex items-center justify-center ring-1 ring-black/10 dark:ring-white/10">
            <img
              v-if="bottomCover"
              :src="bottomCover"
              alt=""
              class="w-full h-full object-cover"
              draggable="false"
              @error="onCoverError(bottomCover)"
            />
            <SolarIcon v-else name="audioLinear" class="w-5 h-5" />
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-[13.5px] font-bold text-gray-900 dark:text-gray-100 truncate">
              {{ bottomTitle }}
            </div>
            <div class="text-[12px] text-[#707579] dark:text-[#8b98a5] truncate mt-0.5">
              {{ bottomSubtitle }}
            </div>
          </div>
          <button
            type="button"
            class="px-2 py-1 rounded-lg text-xs font-bold text-[#707579] dark:text-[#8b98a5] hover:bg-black/[0.06] dark:hover:bg-white/10 tabular-nums flex-shrink-0 transition"
            :title="$t('messenger.playbackSpeed')"
            @click.stop="cycleSpeed"
          >
            {{ speedLabel }}
          </button>
        </div>

        <!-- Scrubber + time labels -->
        <div class="mt-2.5" dir="ltr">
          <div
            ref="scrubEl"
            class="playlist-scrub relative h-5 flex items-center cursor-pointer touch-none select-none"
            @pointerdown.stop.prevent="onScrubDown"
          >
            <div class="playlist-scrub-track relative w-full h-[3.5px] rounded-full bg-black/15 dark:bg-white/20">
              <div class="h-full rounded-full bg-[var(--tg-blue)]" :style="{ width: `${bottomProgress * 100}%` }" />
              <span
                class="playlist-scrub-thumb absolute top-1/2 w-3 h-3 rounded-full bg-[var(--tg-blue)] shadow -translate-x-1/2 -translate-y-1/2"
                :style="{ left: `${bottomProgress * 100}%` }"
              />
            </div>
          </div>
          <div class="flex items-center justify-between text-[11px] font-semibold text-[#707579] dark:text-[#8b98a5] tabular-nums -mt-0.5">
            <span>{{ currentLabel }}</span>
            <span>{{ durationLabel }}</span>
          </div>
        </div>

        <!-- Bottom transport controls: [PlayMode] --- [Prev][Play/Pause][Next] --- [3-Dots] -->
        <div class="mt-2 flex items-center justify-between" dir="ltr">
          <button
            type="button"
            class="p-2 rounded-full transition"
            :class="playMode !== 'none'
              ? 'text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] bg-[rgba(var(--tg-blue-rgb),0.1)]'
              : 'text-[#707579] dark:text-[#8b98a5] hover:bg-black/[0.06] dark:hover:bg-white/10'"
            :title="$t('messenger.shuffle')"
            :aria-label="$t('messenger.shuffle')"
            @click.stop="cyclePlayMode"
          >
            <SolarIcon :name="playModeIcon" class="w-5 h-5" />
          </button>

          <div class="flex items-center gap-3">
            <button
              type="button"
              class="p-2 rounded-full text-gray-700 dark:text-gray-200 hover:bg-black/[0.06] dark:hover:bg-white/10 disabled:opacity-30 transition"
              :disabled="!canSkipPrev"
              :title="$t('messenger.previousTrack')"
              :aria-label="$t('messenger.previousTrack')"
              @click.stop="playAdjacent(-1)"
            >
              <SolarIcon name="skipPrev" class="w-6 h-6" />
            </button>

            <button
              v-if="isActiveDownloading"
              type="button"
              class="w-11 h-11 rounded-full flex items-center justify-center"
              :aria-label="$t('messenger.cancel')"
              @click.stop="cancelTrackDownload(activeDisplayTrack || currentFallbackTrack)"
            >
              <UploadProgressRing
                size="md"
                :percent="activeDownloadPercent"
                cancelable
                :cancel-label="$t('messenger.cancel')"
                @cancel="cancelTrackDownload(activeDisplayTrack || currentFallbackTrack)"
              />
            </button>
            <button
              v-else
              type="button"
              class="w-11 h-11 rounded-full bg-[var(--tg-blue)] hover:bg-[var(--tg-blue-active)] text-[var(--tg-on-accent,#fff)] flex items-center justify-center shadow-md active:scale-95 transition"
              :aria-label="snap.playing ? 'pause' : 'play'"
              @click.stop="toggleBottomPlay"
            >
              <SolarIcon v-if="snap.playing" name="pause" class="w-5 h-5" />
              <SolarIcon v-else name="play" class="w-5 h-5 ms-0.5" />
            </button>

            <button
              type="button"
              class="p-2 rounded-full text-gray-700 dark:text-gray-200 hover:bg-black/[0.06] dark:hover:bg-white/10 disabled:opacity-30 transition"
              :disabled="!canSkipNext"
              :title="$t('messenger.nextTrack')"
              :aria-label="$t('messenger.nextTrack')"
              @click.stop="playAdjacent(1)"
            >
              <SolarIcon name="skipNext" class="w-6 h-6" />
            </button>
          </div>

          <button
            type="button"
            class="p-2 rounded-full text-[#707579] dark:text-[#8b98a5] hover:bg-black/[0.06] dark:hover:bg-white/10 transition"
            :aria-label="$t('messenger.more')"
            @click.stop="openTrackMenu(activeDisplayTrack || currentFallbackTrack, $event)"
          >
            <SolarIcon name="moreDotsVertical" class="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>

    <!-- Frosted-glass dropdown menu teleported to body so BottomSheetDrawer overflow/backdrop-filter never clips it -->
    <Teleport to="body">
      <div
        v-if="open && menu.open"
        class="fixed inset-0 z-[2000000100]"
        @click.stop="closeMenu"
      >
        <div
          class="playlist-glass-menu fixed min-w-[196px] rounded-xl py-1.5 shadow-xl"
          :style="menuStyle"
          :dir="isRtl ? 'rtl' : 'ltr'"
          @click.stop
        >
          <template v-if="menu.view === 'main'">
            <button type="button" class="playlist-menu-item" @click="menu.view = 'save'">
              <SolarIcon name="bookmark" class="w-4 h-4 flex-shrink-0" />
              <span class="flex-1 text-start">{{ $t('messenger.saveIn') }}</span>
              <SolarIcon name="chevronRight" class="w-4 h-4 opacity-60 rtl:rotate-180" />
            </button>
            <button type="button" class="playlist-menu-item" @click="onMenuForward">
              <SolarIcon name="forward" class="w-4 h-4 flex-shrink-0" />
              <span class="flex-1 text-start">{{ $t('messenger.forward') }}</span>
            </button>
            <button type="button" class="playlist-menu-item" @click="onMenuShare">
              <SolarIcon name="share" class="w-4 h-4 flex-shrink-0" />
              <span class="flex-1 text-start">{{ $t('messenger.share') }}</span>
            </button>
            <button type="button" class="playlist-menu-item" @click="onMenuShowInChat">
              <SolarIcon name="eye" class="w-4 h-4 flex-shrink-0" />
              <span class="flex-1 text-start">{{ $t('messenger.showInChat') }}</span>
            </button>
          </template>

          <template v-else>
            <button type="button" class="playlist-menu-item" @click="menu.view = 'main'">
              <SolarIcon name="back" class="w-4 h-4 flex-shrink-0 rtl:rotate-180" />
              <span class="flex-1 text-start">{{ $t('messenger.back') }}</span>
            </button>
            <div class="my-1 h-px bg-black/[0.06] dark:bg-white/[0.08]" />
            <button type="button" class="playlist-menu-item" @click="onMenuSaveToSaved">
              <SolarIcon name="bookmark" class="w-4 h-4 flex-shrink-0" />
              <span class="flex-1 text-start">{{ $t('messenger.savedMessages') }}</span>
            </button>
            <button type="button" class="playlist-menu-item" @click="onMenuSaveToDownloads">
              <SolarIcon name="download" class="w-4 h-4 flex-shrink-0" />
              <span class="flex-1 text-start">{{ $t('messenger.saveInDownloads') }}</span>
            </button>
          </template>
        </div>
      </div>
    </Teleport>
  </BottomSheetDrawer>
</template>

<script>
import { useMessengerStore } from '@/stores/messenger';
import { getSharedMedia } from '@/services/messenger';
import BottomSheetDrawer from '@/views/components/common/BottomSheetDrawer.vue';
import { MESSENGER_SHEET_PANEL, MESSENGER_SHEET_BACKDROP } from './sheetStyles';
import {
  subscribeMediaPlayer,
  toggleMediaPlayer,
  playMediaTrack,
  seekMediaPlayerRatio,
  cycleMediaPlaybackRate,
  getMediaPlaybackRate,
  setMediaPlayerEndedHook,
  setMediaPlayerBuffering,
  updateMediaPlayerCover,
} from './mediaPlayer';
import { formatBytes, formatDuration, parseAudioTitle, extractAudioArtwork } from './mediaHelpers';
import { downloadMedia, getCachedBlobUrl, isMediaDownloaded, markMediaDownloaded } from './mediaCache';
import { subscribeMediaManager, getMediaTaskState, cancelMediaDownload } from './mediaManager';
import UploadProgressRing from './UploadProgressRing.vue';
import SolarIcon from './SolarIcon.vue';

const PAGE_SIZE = 20;
const PLAY_MODES = ['none', 'repeat_all', 'repeat_one', 'shuffle'];

export default {
  name: 'MediaPlaylistSheet',
  components: { BottomSheetDrawer, SolarIcon, UploadProgressRing },
  setup() {
    return { messengerStore: useMessengerStore() };
  },
  props: {
    open: { type: Boolean, default: false },
    conversationId: { type: [Number, String], default: null },
  },
  emits: ['close', 'jump-to-message', 'forward', 'save-to-saved'],
  data() {
    return {
      tracks: [],
      loading: false,
      loadingMore: false,
      hasMore: false,
      downloadingId: null,
      dlTick: 0,
      unsubMgr: null,
      failedCovers: {},
      extractedCovers: {},
      playMode: 'none',
      isDesktop: false,
      isMobileFullscreen: false,
      scrubbing: false,
      scrubRatio: null,
      snap: {
        active: false,
        playing: false,
        buffering: false,
        title: '',
        subtitle: '',
        coverUrl: null,
        current: 0,
        duration: 0,
        messageId: null,
        conversationId: null,
        playbackRate: 1,
      },
      unsub: null,
      menu: {
        open: false,
        view: 'main',
        track: null,
        x: 0,
        y: 0,
      },
    };
  },
  computed: {
    panelClass() {
      return `${MESSENGER_SHEET_PANEL} rounded-t-2xl md:rounded-b-2xl`;
    },
    backdropClass() {
      return MESSENGER_SHEET_BACKDROP;
    },
    isRtl() {
      const loc = String(this.$i18n?.locale || 'fa');
      return loc.startsWith('fa') || loc.startsWith('ar');
    },
    playModeIcon() {
      if (this.playMode === 'shuffle') return 'shuffle';
      if (this.playMode === 'repeat_one') return 'repeatOne';
      return 'repeat';
    },
    activeIndex() {
      const mid = this.snap?.messageId;
      if (mid == null) return -1;
      return this.tracks.findIndex((t) => String(t.id) === String(mid));
    },
    activeDisplayTrack() {
      if (this.activeIndex >= 0) return this.tracks[this.activeIndex];
      return null;
    },
    currentFallbackTrack() {
      if (!this.snap?.messageId) return null;
      return {
        id: this.snap.messageId,
        conversation_id: this.snap.conversationId ?? this.conversationId,
        type: 'audio',
        meta: {
          title: this.snap.title,
          artist: this.snap.subtitle,
          cover_url: this.snap.coverUrl,
          url: this.snap.src,
          duration: this.snap.duration,
        },
      };
    },
    canSkipPrev() {
      if (this.tracks.length <= 1) return this.playMode === 'repeat_all' && this.tracks.length === 1;
      return this.playMode !== 'none' || this.activeIndex > 0;
    },
    canSkipNext() {
      if (this.tracks.length <= 1) return this.playMode === 'repeat_all' && this.tracks.length === 1;
      return this.playMode !== 'none' || (this.activeIndex >= 0 && this.activeIndex < this.tracks.length - 1);
    },
    bottomCover() {
      const url = this.snap.coverUrl || (this.activeDisplayTrack ? this.trackCover(this.activeDisplayTrack) : null);
      return url && !this.failedCovers[url] ? url : null;
    },
    bottomTitle() {
      if (this.snap.title) return this.snap.title;
      if (this.activeDisplayTrack) return this.trackTitle(this.activeDisplayTrack);
      return this.$t('messenger.mediaAudio');
    },
    bottomSubtitle() {
      if (this.snap.subtitle) return this.snap.subtitle;
      if (this.activeDisplayTrack) return this.trackSubtitle(this.activeDisplayTrack);
      return '';
    },
    bottomProgress() {
      if (this.scrubRatio != null) return this.scrubRatio;
      const d = Number(this.snap.duration) || 0;
      if (!d) return 0;
      return Math.max(0, Math.min(1, (Number(this.snap.current) || 0) / d));
    },
    currentLabel() {
      const d = Number(this.snap.duration) || 0;
      const sec = this.scrubRatio != null ? this.scrubRatio * d : (Number(this.snap.current) || 0);
      return formatDuration(sec);
    },
    durationLabel() {
      return formatDuration(this.snap.duration);
    },
    speedLabel() {
      const rate = this.snap.playbackRate || getMediaPlaybackRate() || 1;
      return `${rate}x`;
    },
    isActiveDownloading() {
      const t = this.activeDisplayTrack || this.currentFallbackTrack;
      return !!this.snap.buffering || (t ? this.isTrackDownloading(t) : false);
    },
    activeDownloadPercent() {
      const t = this.activeDisplayTrack || this.currentFallbackTrack;
      if (t) {
        const p = this.trackDownloadPercent(t);
        if (p > 0) return p;
      }
      const dp = Number(this.snap.downloadProgress);
      return Number.isFinite(dp) && dp < 1 ? Math.round(dp * 100) : 0;
    },
    storePlaylistMessages() {
      const cid = this.conversationId ?? this.snap?.conversationId;
      if (cid == null) return [];
      const msgs = this.messengerStore?.messages || {};
      return msgs[cid] || msgs[String(cid)] || [];
    },
    menuStyle() {
      const vw = typeof window !== 'undefined' ? window.innerWidth : 400;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 700;
      const left = Math.max(12, Math.min(this.menu.x, vw - 212));
      const top = Math.max(12, Math.min(this.menu.y, vh - 196));
      return { left: `${left}px`, top: `${top}px` };
    },
  },
  watch: {
    open(val) {
      if (val) {
        this.menu.open = false;
        this.isMobileFullscreen = false;
        this.syncViewport();
        this.seedFromStore();
        this.loadInitial();
      } else {
        this.menu.open = false;
        this.isMobileFullscreen = false;
      }
    },
    conversationId() {
      if (this.open) {
        this.seedFromStore();
        this.loadInitial();
      }
    },
    storePlaylistMessages: {
      deep: true,
      handler(list) {
        if (!Array.isArray(list)) return;
        const cleared = list.some((m) => m?.type === 'system' && (m.system_kind === 'cleared' || m.meta?.event === 'history_cleared'));
        if (!cleared) return;
        const audio = list.filter((m) => m && m.type === 'audio' && !m.deleted && (m.meta?.url || m.meta?.local_url));
        if (!audio.length) {
          this.tracks = [];
          this.hasMore = false;
          this.menu.open = false;
        }
      },
    },
  },
  mounted() {
    this.syncViewport();
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this.syncViewport);
    }
    this.unsub = subscribeMediaPlayer((s) => {
      this.snap = s;
    });
    this.unsubMgr = subscribeMediaManager(() => {
      this.dlTick += 1;
    });
    setMediaPlayerEndedHook(() => {
      if (!this.tracks.length && !this.snap.active) return;
      if (this.playMode === 'repeat_one') {
        seekMediaPlayerRatio(0);
        toggleMediaPlayer().catch(() => {});
        return;
      }
      if (this.tracks.length) {
        this.playAdjacent(1, true);
      }
    });
  },
  beforeUnmount() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.syncViewport);
    }
    if (this.unsub) this.unsub();
    if (this.unsubMgr) this.unsubMgr();
    this.unbindScrub();
  },
  methods: {
    syncViewport() {
      if (typeof window !== 'undefined') {
        this.isDesktop = window.innerWidth >= 768;
      }
    },
    close() {
      this.menu.open = false;
      this.isMobileFullscreen = false;
      this.$emit('close');
    },
    cycleSpeed() {
      cycleMediaPlaybackRate();
    },
    closeMenu() {
      this.menu.open = false;
    },
    cyclePlayMode() {
      const i = PLAY_MODES.indexOf(this.playMode);
      this.playMode = PLAY_MODES[(i + 1) % PLAY_MODES.length];
    },
    seedFromStore() {
      const cid = this.conversationId ?? this.snap.conversationId;
      if (!cid) return;
      const cached = this.messengerStore?.messages?.[cid] || [];
      const audio = cached
        .filter((m) => m && m.type === 'audio' && !m.deleted)
        .slice()
        .sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
      if (audio.length) {
        this.tracks = audio;
      } else if (this.snap.active && this.snap.messageId != null && String(this.snap.conversationId) === String(cid)) {
        this.tracks = [this.currentFallbackTrack].filter(Boolean);
      }
    },
    metaOf(track) {
      if (!track?.meta) return {};
      if (typeof track.meta === 'string') {
        try { return JSON.parse(track.meta); } catch { return {}; }
      }
      return track.meta;
    },
    onCoverError(url) {
      if (!url) return;
      this.failedCovers = { ...this.failedCovers, [url]: true };
    },
    trackCover(track) {
      if (track?.id != null && this.extractedCovers[track.id]) {
        const ex = this.extractedCovers[track.id];
        return !this.failedCovers[ex] ? ex : null;
      }
      if (this.isActiveTrack(track) && this.snap?.coverUrl && !this.failedCovers[this.snap.coverUrl]) {
        return this.snap.coverUrl;
      }
      const m = this.metaOf(track);
      const url = m.cover_url || m.local_cover || null;
      return url && !this.failedCovers[url] ? url : null;
    },
    trackTitle(track) {
      const m = this.metaOf(track);
      if (m.title) return m.title;
      const parsed = parseAudioTitle(m.name || '');
      return parsed.title || m.name || this.$t('messenger.mediaAudio');
    },
    trackSubtitle(track) {
      const m = this.metaOf(track);
      const parsed = parseAudioTitle(m.name || '');
      const artist = m.artist || parsed.artist || '';
      const album = m.album || '';
      const dur = m.duration != null ? formatDuration(m.duration) : '';
      const size = m.size ? formatBytes(m.size) : '';
      return [artist, album, dur || size].filter(Boolean).join(' · ') || this.$t('messenger.mediaAudio');
    },
    isActiveTrack(track) {
      return this.snap.active && String(this.snap.messageId) === String(track?.id);
    },
    isTrackPlaying(track) {
      return this.isActiveTrack(track) && !!this.snap.playing;
    },
    isTrackDownloaded(track) {
      void this.dlTick;
      const m = this.metaOf(track);
      const url = m.local_url || m.url || '';
      if (!url) return false;
      if (String(url).startsWith('blob:')) return true;
      return isMediaDownloaded(url, track);
    },
    isTrackDownloading(track) {
      void this.dlTick;
      if (!track) return false;
      if (this.downloadingId === track.id) return true;
      if (this.isActiveTrack(track) && this.snap.buffering) return true;
      const m = this.metaOf(track);
      const url = m.url || m.local_url || '';
      if (!url) return false;
      return getMediaTaskState(url)?.status === 'downloading';
    },
    trackDownloadPercent(track) {
      void this.dlTick;
      const m = this.metaOf(track);
      const url = m.url || m.local_url || '';
      if (!url) return 0;
      const task = getMediaTaskState(url);
      return task?.status === 'downloading' ? Math.round(task.progress || 0) : 0;
    },
    cancelTrackDownload(track) {
      if (!track) return;
      const m = this.metaOf(track);
      const url = m.url || m.local_url || '';
      if (url) cancelMediaDownload(url, { persist: true });
      if (this.downloadingId === track.id) this.downloadingId = null;
      if (this.isActiveTrack(track) || !track.id) setMediaPlayerBuffering(false);
    },
    async loadInitial() {
      const cid = this.conversationId ?? this.snap.conversationId;
      if (!cid) {
        this.tracks = [];
        this.hasMore = false;
        return;
      }
      this.loading = !this.tracks.length;
      this.hasMore = false;
      try {
        const res = await getSharedMedia(cid, 'audio', null, PAGE_SIZE);
        const rows = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
        const storeList = this.messengerStore?.messages?.[cid] || this.messengerStore?.messages?.[String(cid)] || [];
        const storeMap = new Map(storeList.map((m) => [String(m?.id), m]));
        const remote = rows
          .filter((r) => r && r.type === 'audio' && !r.deleted)
          .map((r) => storeMap.get(String(r.id)) || r);
        if (remote.length) {
          this.tracks = remote;
        }
        this.hasMore = !!res?.meta?.has_more || rows.length >= PAGE_SIZE;
      } catch {
        // Keep seeded tracks on transient failure
      } finally {
        this.loading = false;
      }
    },
    async loadMore() {
      const cid = this.conversationId ?? this.snap.conversationId;
      if (!cid || this.loadingMore || this.loading || !this.hasMore || !this.tracks.length) return;
      this.loadingMore = true;
      try {
        const lastId = this.tracks[this.tracks.length - 1]?.id;
        const res = await getSharedMedia(cid, 'audio', lastId, PAGE_SIZE);
        const rows = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
        const existing = new Set(this.tracks.map((t) => String(t.id)));
        const fresh = rows.filter((r) => r && r.type === 'audio' && !r.deleted && !existing.has(String(r.id)));
        this.tracks = [...this.tracks, ...fresh];
        this.hasMore = !!res?.meta?.has_more && fresh.length > 0;
      } finally {
        this.loadingMore = false;
      }
    },
    onListScroll() {
      const el = this.$refs.listEl;
      if (!el) return;
      if (el.scrollHeight - el.scrollTop - el.clientHeight < 140) {
        this.loadMore();
      }
    },
    async resolveSrc(track) {
      const m = this.metaOf(track);
      const url = m.local_url || m.url || null;
      if (!url) return null;
      if (String(url).startsWith('blob:')) return url;
      const cached = await getCachedBlobUrl(url, track);
      if (cached) return cached;
      this.downloadingId = track.id;
      try {
        const res = await downloadMedia(url, { message: track });
        if (getMediaTaskState(url)?.cancelled) return null;
        markMediaDownloaded(url, track);
        return res.blobUrl || res.remoteUrl || url;
      } catch (e) {
        if (e?.name === 'AbortError' || getMediaTaskState(url)?.cancelled) return null;
        return url;
      } finally {
        if (this.downloadingId === track.id) this.downloadingId = null;
      }
    },
    async onRowClick(track) {
      if (this.isTrackDownloading(track)) {
        this.cancelTrackDownload(track);
        return;
      }
      if (this.isActiveTrack(track)) {
        await toggleMediaPlayer().catch(() => {});
        return;
      }
      await this.playTrack(track);
    },
    async playTrack(track) {
      const src = await this.resolveSrc(track);
      if (!src) return;
      const m = this.metaOf(track);
      const parsed = parseAudioTitle(m.name || '');
      const cid = track.conversation_id ?? this.conversationId ?? this.snap.conversationId;
      const cover = this.trackCover(track);
      const p = playMediaTrack({
        src,
        title: this.trackTitle(track),
        subtitle: m.artist || parsed.artist || (m.duration != null ? formatDuration(m.duration) : ''),
        coverUrl: cover || null,
        messageId: track.id,
        conversationId: cid,
        type: 'audio',
        duration: Number(m.duration) || 0,
      });
      if (!cover) {
        extractAudioArtwork(src).then((art) => {
          if (!art || track?.id == null) return;
          this.extractedCovers = { ...this.extractedCovers, [track.id]: art };
          updateMediaPlayerCover(track.id, art);
        }).catch(() => {});
      }
      await p;
    },
    async playAdjacent(dir, fromEnded = false) {
      if (!this.tracks.length) return;
      let nextIdx = -1;
      if (this.playMode === 'shuffle' && this.tracks.length > 1) {
        do {
          nextIdx = Math.floor(Math.random() * this.tracks.length);
        } while (nextIdx === this.activeIndex);
      } else {
        const cur = this.activeIndex;
        if (cur < 0) {
          nextIdx = 0;
        } else {
          nextIdx = cur + dir;
          if (nextIdx < 0) {
            if (this.playMode === 'repeat_all') nextIdx = this.tracks.length - 1;
            else return;
          } else if (nextIdx >= this.tracks.length) {
            if (this.playMode === 'repeat_all') nextIdx = 0;
            else if (fromEnded) return;
            else return;
          }
        }
      }
      await this.playTrack(this.tracks[nextIdx]);
    },
    toggleBottomPlay() {
      toggleMediaPlayer().catch(() => {});
    },
    onScrubDown(e) {
      const el = this.$refs.scrubEl;
      if (!el) return;
      this.scrubbing = true;
      this.updateScrub(e);
      window.addEventListener('pointermove', this.onScrubMove);
      window.addEventListener('pointerup', this.onScrubUp);
      window.addEventListener('pointercancel', this.onScrubUp);
    },
    onScrubMove(e) {
      if (!this.scrubbing) return;
      this.updateScrub(e);
    },
    onScrubUp(e) {
      if (!this.scrubbing) return;
      this.updateScrub(e);
      const r = this.scrubRatio;
      this.unbindScrub();
      if (r != null) seekMediaPlayerRatio(r);
      this.scrubRatio = null;
    },
    updateScrub(e) {
      const el = this.$refs.scrubEl;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = (e.clientX ?? 0) - rect.left;
      this.scrubRatio = Math.max(0, Math.min(1, x / Math.max(1, rect.width)));
    },
    unbindScrub() {
      this.scrubbing = false;
      window.removeEventListener('pointermove', this.onScrubMove);
      window.removeEventListener('pointerup', this.onScrubUp);
      window.removeEventListener('pointercancel', this.onScrubUp);
    },
    openTrackMenu(track, e) {
      if (!track) return;
      const rect = e.currentTarget?.getBoundingClientRect?.();
      const vh = typeof window !== 'undefined' ? window.innerHeight : 700;
      const menuH = 180;
      let y = e.clientY || 120;
      if (rect) {
        y = (rect.bottom + menuH + 16 <= vh) ? rect.bottom + 6 : Math.max(12, rect.top - menuH - 6);
      }
      this.menu = {
        open: true,
        view: 'main',
        track,
        x: rect ? rect.left : (e.clientX || 120),
        y,
      };
    },
    onMenuForward() {
      const track = this.menu.track;
      this.closeMenu();
      if (!track) return;
      this.$emit('forward', track);
      this.close();
    },
    async onMenuShare() {
      const track = this.menu.track;
      this.closeMenu();
      if (!track) return;
      const title = this.trackTitle(track);
      const m = this.metaOf(track);
      const url = m.url || m.local_url || '';
      try {
        if (typeof navigator !== 'undefined' && navigator.share) {
          const src = await this.resolveSrc(track);
          if (src && src.startsWith('blob:') && navigator.canShare) {
            const resp = await fetch(src);
            const blob = await resp.blob();
            const ext = m.ext || 'mp3';
            const file = new File([blob], `${title}.${ext}`, { type: blob.type || 'audio/mpeg' });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({ title, files: [file] });
              return;
            }
          }
          await navigator.share({ title, url: url || window.location.href });
          return;
        }
      } catch {
        /* user cancelled or unsupported */
      }
      await this.triggerDownload(track);
    },
    onMenuShowInChat() {
      const track = this.menu.track;
      this.closeMenu();
      if (!track) return;
      const cid = track.conversation_id ?? this.conversationId ?? this.snap.conversationId;
      this.close();
      this.$emit('jump-to-message', { conversationId: cid, messageId: track.id });
    },
    onMenuSaveToSaved() {
      const track = this.menu.track;
      this.closeMenu();
      if (!track) return;
      this.$emit('save-to-saved', track);
    },
    async onMenuSaveToDownloads() {
      const track = this.menu.track;
      this.closeMenu();
      if (!track) return;
      await this.triggerDownload(track);
    },
    async triggerDownload(track) {
      const m = this.metaOf(track);
      const src = await this.resolveSrc(track);
      if (!src) return;
      const ext = m.ext || 'mp3';
      const name = m.name || `${this.trackTitle(track)}.${ext}`;
      const a = document.createElement('a');
      a.href = src;
      a.download = name;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
    },
  },
};
</script>

<style scoped>
/* Inset divider starting after the cover art, never under it */
.playlist-row.has-divider::after {
  content: '';
  position: absolute;
  bottom: 0;
  inset-inline-start: 70px;
  inset-inline-end: 14px;
  height: 1px;
  background: rgba(0, 0, 0, 0.06);
  pointer-events: none;
}
.dark .playlist-row.has-divider::after {
  background: rgba(255, 255, 255, 0.07);
}
.playlist-glass-menu {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}
.dark .playlist-glass-menu {
  background: rgba(23, 33, 43, 0.92);
}
.playlist-menu-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  font-size: 13.5px;
  font-weight: 500;
  color: #1c2733;
  background: transparent;
  border: 0;
  cursor: pointer;
  transition: background-color 0.12s ease;
}
.playlist-menu-item:hover {
  background: rgba(15, 23, 42, 0.06);
}
.dark .playlist-menu-item {
  color: #e2e8f0;
}
.dark .playlist-menu-item:hover {
  background: rgba(255, 255, 255, 0.08);
}
.playlist-spinner {
  display: inline-block;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  border: 2.5px solid rgba(var(--tg-blue-rgb, 51, 144, 236), 0.25);
  border-top-color: var(--tg-blue, #3390ec);
  animation: playlist-spin 0.7s linear infinite;
}
.playlist-spinner--sm {
  width: 16px;
  height: 16px;
  border-width: 2px;
}
.playlist-spinner--white {
  width: 18px;
  height: 18px;
  border-width: 2px;
  border-color: rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
}
@keyframes playlist-spin {
  to { transform: rotate(360deg); }
}
</style>

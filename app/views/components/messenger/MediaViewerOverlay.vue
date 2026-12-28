<template>
  <teleport to="body" :disabled="docked">
    <transition name="mv-fade">
      <div
        v-if="open"
        ref="root"
        class="mv-root flex flex-col bg-black/92 text-white"
        :class="{
          'chrome-hidden': !chromeVisible,
          'is-dismissing': dismissDragY > 0,
          'mv-root--docked': docked,
          'fixed inset-0 z-[2000000060]': !docked,
          'absolute inset-0 z-[80]': docked,
        }"
        :style="rootDismissStyle"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        @mousemove="onMouseActivity"
        @keydown.esc.prevent="close"
      >
        <!-- Gallery floating gradient header (Telegram-style, non-profileMode) -->
        <header
          v-if="!profileMode"
          class="mv-header mv-header--gallery mv-chrome absolute top-0 inset-x-0 z-30 flex items-center gap-2 px-2.5 pt-[max(0.55rem,env(safe-area-inset-top))] pb-3 flex-shrink-0"
          @pointerdown.stop
        >
          <button type="button" class="mv-btn mv-btn--bare" :aria-label="$t('messenger.back')" @click.stop="close">
            <SolarIcon name="back" class="w-5 h-5 rtl:rotate-180" />
          </button>
          <div class="min-w-0 text-start flex-1 px-1">
            <div class="text-[15px] font-semibold text-white truncate leading-tight drop-shadow-sm">
              {{ galleryHeaderTitle }}
            </div>
            <div v-if="dateTimeLabel" class="text-[11.5px] text-white/75 truncate leading-tight mt-0.5 drop-shadow-sm">
              {{ dateTimeLabel }}
            </div>
          </div>
          <div class="flex items-center gap-0.5 flex-shrink-0">
            <button
              v-if="canForward && currentMessage"
              type="button"
              class="mv-btn mv-btn--bare"
              :aria-label="$t('messenger.share') || $t('messenger.forward')"
              :title="$t('messenger.share') || $t('messenger.forward')"
              @click.stop="onShareAction"
            >
              <SolarIcon name="forward" class="w-5 h-5" />
            </button>

            <!-- Video settings gear (Speed + Loop) -->
            <div v-if="currentType === 'video' && !isAnimation" ref="videoSettingsWrap" class="relative">
              <button
                type="button"
                class="mv-btn mv-btn--bare"
                :class="{ 'text-[var(--tg-blue-dark,#6ab2f2)]': videoSettingsOpen || videoSpeed !== 1 || videoLoop }"
                :aria-label="$t('messenger.settings') || 'تنظیمات'"
                @click.stop="toggleVideoSettings"
              >
                <SolarIcon name="settings" class="w-5 h-5" />
              </button>
              <transition name="mv-pop">
                <div
                  v-if="videoSettingsOpen"
                  class="mv-glass-menu absolute top-full mt-1.5 end-0 z-40 w-[200px]"
                  @click.stop
                >
                  <!-- Segmented draggable Telegram Speed bar (min 0.5x, 1px gap) -->
                  <div
                    ref="speedSliderEl"
                    class="relative h-10 bg-black/30 select-none touch-none cursor-ew-resize overflow-hidden border-b border-white/10"
                    dir="ltr"
                    @pointerdown="onSpeedSliderDown"
                  >
                    <div class="absolute inset-0 flex gap-[1px]">
                      <div
                        v-for="sp in videoSpeedOptions"
                        :key="'seg-' + sp.value"
                        class="flex-1 h-full transition-colors duration-100"
                        :class="videoSpeed >= sp.value ? 'bg-[var(--tg-blue,#3390ec)]' : 'bg-white/10'"
                      />
                    </div>
                    <div class="relative z-10 h-full flex items-center justify-between px-3 text-[12.5px] font-semibold pointer-events-none">
                      <span class="text-white drop-shadow-sm">{{ $t('messenger.speed') || 'سرعت' }}</span>
                      <span class="mc-latin-num text-white font-bold drop-shadow-sm">{{ videoSpeed }}x</span>
                    </div>
                  </div>

                  <div class="py-0.5">
                    <button
                      v-for="sp in videoSpeedOptions"
                      :key="sp.value"
                      type="button"
                      class="mv-glass-menu-item mv-glass-menu-item--compact"
                      :class="{ 'is-active': videoSpeed === sp.value }"
                      @click="setVideoSpeed(sp.value)"
                    >
                      <span
                        class="mc-latin-num w-7 h-5 rounded-md text-[11px] font-bold inline-flex items-center justify-center flex-shrink-0 transition-colors"
                        :class="videoSpeed === sp.value ? 'bg-[rgba(var(--tg-blue-rgb,51,144,236),0.22)] text-[var(--tg-blue-dark,#6ab2f2)]' : 'bg-white/10 text-white/90'"
                      >{{ sp.value }}x</span>
                      <span class="flex-1 text-start">{{ $t(sp.labelKey) || sp.fallback }}</span>
                    </button>
                  </div>

                  <div class="border-t border-white/10 py-0.5">
                    <button
                      type="button"
                      class="mv-glass-menu-item mv-glass-menu-item--compact"
                      :class="{ 'is-active': videoLoop }"
                      @click="videoLoop = !videoLoop"
                    >
                      <span class="w-7 h-5 inline-flex items-center justify-center flex-shrink-0">
                        <svg class="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="M17 2l4 4-4 4" />
                          <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
                          <path d="M7 22l-4-4 4-4" />
                          <path d="M21 13v1a4 4 0 0 1-4 4H3" />
                        </svg>
                      </span>
                      <span class="flex-1 text-start">{{ $t('messenger.loop') || 'تکرار' }}</span>
                      <span
                        class="w-7 h-4 rounded-full p-0.5 transition-colors flex items-center flex-shrink-0"
                        :class="videoLoop ? 'bg-[var(--tg-blue,#3390ec)] justify-end' : 'bg-white/20 justify-start'"
                      >
                        <span class="w-3 h-3 rounded-full bg-white shadow-sm" />
                      </span>
                    </button>
                  </div>
                </div>
              </transition>
            </div>

            <!-- 3-dot vertical menu -->
            <div ref="moreMenuWrap" class="relative">
              <button
                type="button"
                class="mv-btn mv-btn--bare"
                :aria-label="$t('messenger.more')"
                @click.stop="toggleMoreMenu"
              >
                <SolarIcon name="moreDotsVertical" class="w-5 h-5" />
              </button>
              <transition name="mv-pop">
                <div
                  v-if="moreMenuOpen"
                  class="mv-glass-menu absolute top-full mt-1.5 end-0 z-40 min-w-[204px] py-1.5"
                  @pointerdown.stop
                  @click.stop
                >
                  <button
                    v-if="currentSrc || remoteMediaUrl"
                    type="button"
                    class="mv-glass-menu-item"
                    @click="onSaveToGalleryAction"
                  >
                    <SolarIcon name="download" class="w-[18px] h-[18px] shrink-0" />
                    <span class="flex-1 text-start">{{ $t('messenger.saveToGallery') }}</span>
                  </button>
                  <button
                    v-if="canGoToMessage"
                    type="button"
                    class="mv-glass-menu-item"
                    @click="onShowInChatAction"
                  >
                    <SolarIcon name="eye" class="w-[18px] h-[18px] shrink-0" />
                    <span class="flex-1 text-start">{{ $t('messenger.showInChat') || $t('messenger.goToMessage') }}</span>
                  </button>
                  <button
                    v-if="currentMessage"
                    type="button"
                    class="mv-glass-menu-item"
                    @click="onReplyAction"
                  >
                    <SolarIcon name="reply" class="w-[18px] h-[18px] shrink-0" />
                    <span class="flex-1 text-start">{{ $t('messenger.reply') }}</span>
                  </button>
                  <button
                    v-if="canForward && currentMessage"
                    type="button"
                    class="mv-glass-menu-item"
                    @click="onShareAction"
                  >
                    <SolarIcon name="forward" class="w-[18px] h-[18px] shrink-0" />
                    <span class="flex-1 text-start">{{ $t('messenger.share') || $t('messenger.forward') }}</span>
                  </button>
                  <button
                    v-if="currentMessage"
                    type="button"
                    class="mv-glass-menu-item text-red-400"
                    @click="onDeleteAction"
                  >
                    <SolarIcon name="trash" class="w-[18px] h-[18px] shrink-0" />
                    <span class="flex-1 text-start">{{ $t('messenger.delete') }}</span>
                  </button>
                </div>
              </transition>
            </div>
          </div>
        </header>

        <!-- Floating counter pill (e.g. 426 از 431) -->
        <div
          v-if="!profileMode && items && items.length > 1"
          class="mv-counter-pill mv-chrome pointer-events-none"
        >
          {{ simpleCounterLabel }}
        </div>

        <!-- Profile / avatar header (Telegram-like) -->
        <header
          v-if="profileMode"
          class="mv-header mv-chrome relative z-30 flex items-center justify-between gap-2 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 flex-shrink-0"
        >
          <button type="button" class="mv-btn mv-glass" :aria-label="$t('messenger.back')" @click="close">
            <SolarIcon name="back" class="w-5 h-5 rtl:rotate-180" />
          </button>
          <div class="min-w-0 text-start flex-1 px-1">
            <div class="text-[14px] font-semibold truncate leading-tight">{{ headerTitle }}</div>
            <div v-if="headerSubtitle || timeLabel" class="text-[11px] text-white/55 truncate leading-tight mt-0.5">
              {{ headerSubtitle || timeLabel }}
            </div>
          </div>
          <div class="flex items-center gap-0.5 flex-shrink-0">
            <button
              v-if="showChangePhoto"
              type="button"
              class="mv-btn mv-glass"
              :aria-label="$t('messenger.changePhoto')"
              @click.stop="$emit('change-photo')"
            >
              <SolarIcon name="cameraLinear" class="w-5 h-5" />
            </button>
            <button
              v-if="showDelete"
              type="button"
              class="mv-btn mv-glass text-red-400"
              :aria-label="$t('messenger.deletePhoto')"
              @click.stop="$emit('delete')"
            >
              <SolarIcon name="trash" class="w-5 h-5" />
            </button>
            <div v-if="hasProfileMenu" ref="profileMenuWrap" class="relative">
              <button
                type="button"
                class="mv-btn mv-glass"
                :aria-label="$t('messenger.more')"
                @click.stop="profileMenuOpen = !profileMenuOpen"
              >
                <SolarIcon name="moreDotsVertical" class="w-5 h-5" />
              </button>
              <div
                v-if="profileMenuOpen"
                class="mv-menu absolute top-full mt-1 end-0 z-10"
                @click.stop
              >
                <button
                  v-if="showSave"
                  type="button"
                  class="mv-menu-item"
                  @click="onProfileMenuAction('save')"
                >
                  {{ $t('messenger.saveToGallery') }}
                </button>
                <template v-for="(action, idx) in menuActions" :key="action.id || idx">
                  <div v-if="action.divider" class="mv-menu-divider" />
                  <button
                    v-else
                    type="button"
                    :class="['mv-menu-item', { 'is-danger': action.danger }]"
                    @click="onProfileMenuAction(action.id)"
                  >
                    {{ action.label }}
                  </button>
                </template>
              </div>
            </div>
          </div>
        </header>

        <div
          class="mv-stage absolute inset-0 z-10 flex items-center justify-center overflow-hidden touch-none"
          :class="{ 'is-zoomed': scale > 1.02, 'has-filmstrip': !profileMode && filmstripItems.length > 1 }"
          dir="ltr"
          :style="stageDismissStyle"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="onPointerUp"
          @wheel.prevent="onWheel"
        >
          <button
            v-if="hasPrevious"
            type="button"
            class="mv-nav mv-nav--prev mv-chrome"
            :aria-label="$t('messenger.previous')"
            @pointerdown.stop
            @click.stop.prevent="previous"
          >
            <SolarIcon name="chevronLeft" class="w-7 h-7" />
          </button>
          <button
            v-if="hasNext"
            type="button"
            class="mv-nav mv-nav--next mv-chrome"
            :aria-label="$t('messenger.next')"
            @pointerdown.stop
            @click.stop.prevent="next"
          >
            <SolarIcon name="chevronRight" class="w-7 h-7" />
          </button>

          <div class="mv-carousel-track" :style="carouselTrackStyle">
            <div v-if="hasPrevious && !profileMode" v-show="isSliding" class="mv-slide-adj mv-slide-adj--prev" aria-hidden="true">
              <img
                v-if="prevSlidePreview?.previewSrc"
                :src="prevSlidePreview.previewSrc"
                alt=""
                class="mv-media select-none"
                loading="eager"
                decoding="async"
                draggable="false"
              />
              <video
                v-else-if="prevSlidePreview?.videoSrc"
                :src="prevSlidePreview.videoSrc"
                class="mv-media"
                muted
                playsinline
                preload="metadata"
              />
            </div>

            <div
              class="mv-frame"
              :class="{ 'has-caption': !!caption, 'is-video': currentType === 'video' && !isAnimation, 'is-photo': currentType === 'photo' || isAnimation, 'is-zoomed': scale > 1.02 }"
              :style="frameBoxStyle"
            >
            <!-- Photo -->
            <img
              v-if="currentType === 'photo' && displayPhotoSrc"
              ref="img"
              :src="displayPhotoSrc"
              alt=""
              class="mv-media select-none"
              :style="mediaTransform"
              draggable="false"
              @load="onMediaLoad"
            />
            <div
              v-else-if="currentType === 'photo' && !displayPhotoSrc"
              class="mv-locked relative w-full h-full flex items-center justify-center"
            >
              <img
                v-if="posterSrc"
                :src="posterSrc"
                alt=""
                class="absolute inset-0 w-full h-full object-contain blur-md opacity-45 scale-105 pointer-events-none select-none"
                draggable="false"
              />
              <button
                type="button"
                class="relative z-10 w-16 h-16 rounded-full bg-[rgba(20,24,30,0.62)] backdrop-blur-xl text-white flex items-center justify-center shadow-[0_8px_28px_rgba(0,0,0,0.42)] hover:bg-[rgba(20,24,30,0.78)] active:scale-95 transition pointer-events-auto"
                :aria-label="$t('messenger.download')"
                :title="$t('messenger.download')"
                @pointerdown.stop
                @click.stop="requestDownload"
              >
                <SolarIcon name="download" class="w-7 h-7" />
              </button>
            </div>

            <!-- GIF / animation -->
            <video
              v-else-if="currentType === 'video' && isAnimation && currentSrc"
              ref="video"
              :src="currentSrc"
              class="mv-media"
              :style="mediaTransform"
              muted
              loop
              playsinline
              preload="auto"
              autoplay
              @loadedmetadata="onMediaLoad"
              @click.stop
            />

            <!-- Telegram-style video player (progressive) -->
            <div
              v-else-if="currentType === 'video' && !isAnimation"
              class="mv-player-wrap"
            >
              <MessengerMediaPlayer
                :key="playerKey"
                ref="tgPlayer"
                :src="blobOrLocalSrc"
                :remote-url="remoteMediaUrl"
                :poster="posterSrc"
                :message="currentMessage"
                :autoplay="true"
                :download-request="downloadTick"
                :playback-speed="videoSpeed"
                :loop="videoLoop"
                :chrome-hidden="!chromeVisible"
                :bottom-inset="0"
                @download-state="onPlayerDownloadState"
                @ready="onPlayerReady"
                @ended="onPlayerEnded"
              />
            </div>

            <span
              v-if="currentSrc && isAnimation"
              class="absolute top-3 inset-inline-end-3 text-[11px] font-black tracking-wide px-2 py-0.5 rounded-md bg-black/55 z-10"
            >GIF</span>
            </div>

            <div v-if="hasNext && !profileMode" v-show="isSliding" class="mv-slide-adj mv-slide-adj--next" aria-hidden="true">
              <img
                v-if="nextSlidePreview?.previewSrc"
                :src="nextSlidePreview.previewSrc"
                alt=""
                class="mv-media select-none"
                loading="eager"
                decoding="async"
                draggable="false"
              />
              <video
                v-else-if="nextSlidePreview?.videoSrc"
                :src="nextSlidePreview.videoSrc"
                class="mv-media"
                muted
                playsinline
                preload="metadata"
              />
            </div>
          </div>
        </div>

        <div
          v-if="!profileMode && (caption || filmstripItems.length > 1)"
          class="mv-bottom-bars mv-chrome relative z-30 mt-auto flex flex-col flex-shrink-0 pointer-events-none"
          :class="{
            'is-video-pad': currentType === 'video' && !isAnimation,
            'is-caption-expanded': captionExpanded,
          }"
        >
          <!-- Shadow-integrated caption (part of bottom panel, no separate box) -->
          <div
            v-if="caption"
            class="mv-caption-wrap pointer-events-auto"
            :class="{ 'is-expanded': captionExpanded, 'is-clamped': captionClamped && !captionExpanded }"
            @pointerdown.stop
            @click.stop="onCaptionClick"
          >
            <div
              ref="captionBody"
              class="mv-caption chat-messages-scroll"
              dir="auto"
            >{{ caption }}</div>
          </div>

          <!-- Nearby media filmstrip (desktop only, >=10 before & after) -->
          <div
            v-if="filmstripItems.length > 1"
            ref="filmstripEl"
            class="mv-filmstrip pointer-events-auto"
            dir="ltr"
            @pointerdown.stop="onFilmstripPointerDown"
            @wheel.stop.prevent="onFilmstripWheel"
          >
          <button
            v-for="entry in filmstripItems"
            :key="entry.key"
            :ref="entry.index === activeIndex ? 'activeThumbEl' : undefined"
            type="button"
            class="mv-thumb"
            :class="{ 'is-active': entry.index === activeIndex }"
            @click.stop="onFilmstripThumbClick(entry.index)"
          >
            <img v-if="entry.thumb" :src="entry.thumb" alt="" draggable="false" @error="onFilmstripThumbError(entry)" />
            <span v-else class="mv-thumb-fallback" />
            <span v-if="entry.isVideo" class="mv-thumb-play" aria-hidden="true">
              <SolarIcon name="play" class="w-3 h-3" />
            </span>
          </button>
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<script>
import { useMessengerStore } from '@/stores/messenger'
import { formatDuration, mediaTypeLabelKey } from './mediaHelpers';
import MessengerMediaPlayer from './MessengerMediaPlayer.vue';
import SolarIcon from './SolarIcon.vue';
import { peerDisplayName, contactNameMap } from '@/utils/messengerPeerName';
import { registerOverlay, OVERLAY_PRIORITY } from './interactionManagers';

const CHROME_HIDE_MS = 2400;
const SWIPE_THRESHOLD = 56;
const DISMISS_THRESHOLD = 88;
const FILMSTRIP_RADIUS = 12;
const MIN_ZOOM = 1;
const MAX_ZOOM = 12;
const DOUBLE_TAP_ZOOM = 3.2;
const DOUBLE_TAP_MS = 300;
const WHEEL_STEP = 0.18;
const INERTIA_FRICTION = 0.92;
const INERTIA_MIN = 0.15;

export default {
		setup() { return { messengerStore: useMessengerStore() } },
  name: 'MediaViewerOverlay',
  components: { MessengerMediaPlayer, SolarIcon },
  props: {
    open: { type: Boolean, default: false },
    src: { type: String, default: '' },
    mediaType: { type: String, default: 'photo' },
    message: { type: Object, default: null },
    items: { type: Array, default: () => [] },
    index: { type: Number, default: 0 },
    showDelete: { type: Boolean, default: false },
    showChangePhoto: { type: Boolean, default: false },
    profileMode: { type: Boolean, default: false },
    /** Render inside parent (profile sidebar width) instead of full-viewport teleport. */
    docked: { type: Boolean, default: false },
    showSave: { type: Boolean, default: false },
    menuActions: { type: Array, default: () => [] },
    headerTitleOverride: { type: String, default: '' },
    headerSubtitle: { type: String, default: '' },
    canForward: { type: Boolean, default: true },
    senderName: { type: String, default: '' },
  },
  emits: ['close', 'delete', 'delete-message', 'reply', 'change-photo', 'menu-action', 'navigate', 'need-download', 'forward', 'need-more', 'go-to-message'],
  data() {
    return {
      scale: 1,
      tx: 0,
      ty: 0,
      profileMenuOpen: false,
      moreMenuOpen: false,
      videoSettingsOpen: false,
      videoSpeed: 1,
      videoLoop: false,
      videoSpeedOptions: [
        { value: 0.5, labelKey: 'messenger.speedSlow', fallback: 'آهسته' },
        { value: 1, labelKey: 'messenger.speedNormal', fallback: 'عادی' },
        { value: 1.5, labelKey: 'messenger.speedFast', fallback: 'سریع' },
        { value: 2, labelKey: 'messenger.speedVeryFast', fallback: 'خیلی سریع' },
      ],
      activeIndex: 0,
      pointers: new Map(),
      pinch: null,
      panVelocity: { x: 0, y: 0 },
      inertiaRaf: 0,
      lastTap: null,
      captionExpanded: false,
      captionClamped: false,
      chromeVisible: true,
      chromeTimer: null,
      isCoarse: false,
      downloadTick: 0,
      playerState: {
        downloading: false,
        percent: 0,
        complete: false,
        playSrc: '',
      },
      brokenThumbs: {},
      stageSize: { w: 0, h: 0 },
      dismissDragY: 0,
      dismissAxis: null,
      slideDragX: 0,
      slideAnimating: false,
      slideSettleTimer: null,
      slideTargetIndex: null,
    };
  },
  computed: {
    rootDismissStyle() {
      if (this.dismissDragY <= 0) return undefined;
      const opacity = Math.max(0.22, 0.92 * (1 - this.dismissDragY / 380));
      return { backgroundColor: `rgba(0, 0, 0, ${opacity})` };
    },
    stageDismissStyle() {
      if (this.dismissDragY <= 0) return undefined;
      return {
        transform: `translate3d(0, ${this.dismissDragY}px, 0)`,
        transition: this.pointers.size ? 'none' : 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
      };
    },
    meta() {
      return this.currentMessage?.meta || {};
    },
    currentItem() {
      return this.items?.length ? (this.items[this.activeIndex] || {}) : null;
    },
    currentSrc() {
      return this.currentItem ? (this.currentItem.src || '') : this.src;
    },
    currentType() {
      return this.currentItem ? (this.currentItem.type || 'photo') : this.mediaType;
    },
    currentMessage() {
      return this.currentItem ? (this.currentItem.message || null) : this.message;
    },
    remoteMediaUrl() {
      const u = this.meta.url;
      if (u && !String(u).startsWith('blob:') && !String(u).startsWith('data:')) return u;
      return '';
    },
    blobOrLocalSrc() {
      const s = this.currentSrc || this.playerState.playSrc || '';
      if (s && (String(s).startsWith('blob:') || String(s).startsWith('data:'))) return s;
      if (s && !String(s).includes('/messenger/media/')) return s;
      return '';
    },
    displayPhotoSrc() {
      return this.currentSrc || '';
    },
    posterSrc() {
      const candidates = [
        this.currentItem?.thumb,
        this.currentItem?.poster,
        this.meta.thumb_url,
        this.meta.cover_url,
        this.meta.local_url,
      ].filter(Boolean);
      for (const c of candidates) {
        const s = String(c);
        if (!s || s.includes('/messenger/media/')) continue;
        return s;
      }
      return '';
    },
    playerKey() {
      const id = this.currentMessage?.id || this.currentMessage?.client_id || this.activeIndex;
      return `tg-vid-${id}`;
    },
    showHeaderDownload() {
      if (this.profileMode) return false;
      if (this.currentType === 'video' && !this.isAnimation) {
        return false;
      }
      return !!(this.currentSrc || this.remoteMediaUrl);
    },
    hasPrevious() {
      return !!this.items?.length && this.activeIndex > 0;
    },
    hasNext() {
      return !!this.items?.length && this.activeIndex < this.items.length - 1;
    },
    isSliding() {
      return Math.abs(this.slideDragX) > 0.5 || this.slideAnimating;
    },
    carouselTrackStyle() {
      const x = this.slideDragX || 0;
      return {
        transform: `translate3d(${x}px, 0, 0)`,
        transition: this.slideAnimating ? 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
      };
    },
    prevSlidePreview() {
      if (!this.hasPrevious) return null;
      return this.previewDataForItem(this.items[this.activeIndex - 1]);
    },
    nextSlidePreview() {
      if (!this.hasNext) return null;
      return this.previewDataForItem(this.items[this.activeIndex + 1]);
    },
    isAnimation() {
      return !!(this.meta.animation || this.meta.silent);
    },
    caption() {
      return (this.currentMessage?.body || '').trim();
    },
    headerTitle() {
      if (this.headerTitleOverride) return this.headerTitleOverride;
      if (this.profileMode) return this.$t('messenger.profilePhoto');
      if (this.isAnimation) return this.$t('messenger.mediaGif');
      return this.$t(mediaTypeLabelKey(this.currentType));
    },
    galleryHeaderTitle() {
      return this.senderLabel || this.headerTitleOverride || this.headerTitle;
    },
    videoSpeedPct() {
      const min = 0.2;
      const max = 2.0;
      return Math.max(0, Math.min(100, ((this.videoSpeed - min) / (max - min)) * 100));
    },
    simpleCounterLabel() {
      if (!this.items?.length) return '';
      const tpl = this.$t('messenger.mediaCounterSimple', {
        current: this.activeIndex + 1,
        total: this.items.length,
      });
      if (tpl && tpl !== 'messenger.mediaCounterSimple') return tpl;
      return `${this.activeIndex + 1} از ${this.items.length}`;
    },
    counterLabel() {
      if (!this.items?.length) return '';
      const label = this.isAnimation
        ? this.$t('messenger.mediaGif')
        : this.$t(mediaTypeLabelKey(this.currentType === 'video' ? 'video' : 'photo'));
      return this.$t('messenger.mediaCounter', {
        label,
        current: this.activeIndex + 1,
        total: this.items.length,
      });
    },
    senderLabel() {
      if (this.senderName) return this.senderName;
      if (this.currentItem?.senderName) return this.currentItem.senderName;
      const m = this.currentMessage;
      if (!m) return '';
      const contactMap = contactNameMap(this.messengerStore?.contacts);
      const u = m.user || m.forwarded_from || null;
      if (u) {
        const nick = u.id != null ? contactMap[u.id] : '';
        return peerDisplayName(u, nick, this.$t('messenger.user'));
      }
      return '';
    },
    timeLabel() {
      const t = this.currentMessage?.created_at;
      if (!t) return '';
      try {
        return new Date(t).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
      } catch (e) {
        return '';
      }
    },
    dateTimeLabel() {
      const t = this.currentMessage?.created_at;
      if (!t) return '';
      try {
        const d = new Date(t);
        const date = d.toLocaleDateString(undefined);
        const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
        return this.$t('messenger.mediaDateAt', { date, time });
      } catch (e) {
        return '';
      }
    },
    metaLine() {
      const parts = [this.senderLabel, this.dateTimeLabel].filter(Boolean);
      return parts.join(' · ');
    },
    downloadName() {
      const raw = String(this.meta.name || this.meta.original_name || this.meta.file_name || '').trim();
      const extFallback = String(this.meta.ext || '').replace(/^\./, '').toLowerCase()
        || (this.currentType === 'video' ? 'mp4' : 'jpg');
      if (!raw) return `${this.currentType === 'video' ? 'video' : 'photo'}.${extFallback}`;
      return /\.[a-z0-9]{2,6}$/i.test(raw) ? raw : `${raw}.${extFallback}`;
    },
    mediaTransform() {
      const animating = !this.pinch && !this.pointers.size && !this.inertiaRaf;
      return {
        transform: `translate3d(${this.tx}px, ${this.ty}px, 0) scale(${this.scale})`,
        transition: animating ? 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
      };
    },
    canGoToMessage() {
      if (this.profileMode) return false;
      const id = this.currentMessage?.id;
      return id != null && Number.isFinite(Number(id));
    },
    canZoomMedia() {
      return this.currentType === 'photo' && !!this.displayPhotoSrc;
    },
    hasProfileMenu() {
      return this.showSave || (this.menuActions && this.menuActions.length > 0);
    },
    filmstripItems() {
      if (!this.items?.length) return [];
      const start = Math.max(0, this.activeIndex - FILMSTRIP_RADIUS);
      const end = Math.min(this.items.length - 1, this.activeIndex + FILMSTRIP_RADIUS);
      const out = [];
      for (let i = start; i <= end; i += 1) {
        const item = this.items[i];
        const m = item?.message;
        const meta = m?.meta || {};
        const isVideo = (item?.type || m?.type) === 'video';
        const candidates = (!isVideo && (item?.src || meta.local_url))
          ? [
            item?.src,
            meta.local_url,
            item?.thumb,
            item?.poster,
            meta.thumb_url,
            meta.cover_url,
          ].filter(Boolean)
          : [
            item?.thumb,
            item?.poster,
            meta.thumb_url,
            meta.cover_url,
            (!isVideo ? item?.src : ''),
            meta.local_url,
          ].filter(Boolean);
        let thumb = '';
        for (const c of candidates) {
          const s = String(c);
          if (!s || this.brokenThumbs[s]) continue;
          if (s.includes('/messenger/media/')) continue;
          thumb = s;
          break;
        }
        out.push({
          key: m?.id != null ? `id:${m.id}` : `i:${i}`,
          index: i,
          thumb,
          isVideo: isVideo && !(meta.animation || meta.silent),
        });
      }
      return out;
    },
    /** Fullscreen on mobile & photos; compact aspect-fitted frame for video on desktop. */
    frameBoxStyle() {
      const stageW = this.stageSize.w || (typeof window !== 'undefined' ? window.innerWidth : 800);
      const stageH = this.stageSize.h || (typeof window !== 'undefined' ? window.innerHeight : 600);
      if (this.currentType === 'video' && !this.isAnimation && stageW >= 768) {
        const maxW = Math.min(Math.round(stageW * 0.8), 960);
        const maxH = Math.min(Math.round(stageH * 0.72), 680);
        const w = Number(this.meta.width) || 16;
        const h = Number(this.meta.height) || 9;
        const scale = Math.min(maxW / w, maxH / h);
        return {
          width: `${Math.max(240, Math.round(w * scale))}px`,
          height: `${Math.max(180, Math.round(h * scale))}px`,
          borderRadius: '12px',
        };
      }
      return {
        width: '100%',
        height: '100%',
      };
    },
  },
  watch: {
    open(v) {
      if (v) {
        this.syncIndexFromProp();
        this.resetTransform();
        this.pointers = new Map();
        this.pinch = null;
        this.lastTap = null;
        this.profileMenuOpen = false;
        this.moreMenuOpen = false;
        this.videoSettingsOpen = false;
        this.captionExpanded = false;
        this.chromeVisible = true;
        this.isCoarse = this.detectCoarse();
        this.brokenThumbs = {};
        this.dismissDragY = 0;
        this.dismissAxis = null;
        this.clearSlideSettle();
        this.slideDragX = 0;
        this.slideAnimating = false;
        this.playerState = { downloading: false, percent: 0, complete: false, playSrc: '' };
        this.$nextTick(() => {
          this.$refs.root?.focus?.({ preventScroll: true });
          this.measureStage();
          this.measureCaption();
          this.ensureCurrentMedia();
          this.scrollFilmstripToActive(false);
          const vEl = this.$refs.video;
          if (!vEl || !this.isAnimation || !this.currentSrc) return;
          vEl.muted = true;
          vEl.loop = true;
          vEl.play().catch(() => {});
        });
        this.armChromeTimer();
        this.registerViewerOverlay();
        window.addEventListener('keydown', this.onKey);
        window.addEventListener('resize', this.measureStage);
        document.addEventListener('click', this.onDocClick, true);
      } else {
        this.unregisterViewerOverlay();
        this.pauseVideo();
        this.clearChromeTimer();
        window.removeEventListener('keydown', this.onKey);
        window.removeEventListener('resize', this.measureStage);
        document.removeEventListener('click', this.onDocClick, true);
      }
    },
    index() {
      this.syncIndexFromProp();
    },
    items() {
      this.syncIndexFromProp();
      this.$nextTick(() => this.measureCaption());
    },
    activeIndex() {
      this.resetTransform();
      this.captionExpanded = false;
      this.playerState = { downloading: false, percent: 0, complete: false, playSrc: '' };
      this.$nextTick(() => {
        this.measureCaption();
        this.ensureCurrentMedia();
        this.scrollFilmstripToActive(true);
      });
      this.emitNeedMoreIfNearEdge();
    },
    caption() {
      this.captionExpanded = false;
      this.$nextTick(() => this.measureCaption());
    },
  },
  mounted() {
    if (this.open) this.registerViewerOverlay();
  },
  beforeUnmount() {
    this.unregisterViewerOverlay();
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('resize', this.measureStage);
    document.removeEventListener('click', this.onDocClick, true);
    this.clearChromeTimer();
    this.stopInertia();
    this.pauseVideo();
  },
  methods: {
    formatDuration,
    measureStage() {
      const stage = this.$el?.querySelector?.('.mv-stage') || this.$refs.root?.querySelector?.('.mv-stage');
      if (stage) {
        this.stageSize = { w: stage.clientWidth || 0, h: stage.clientHeight || 0 };
        return;
      }
      if (typeof window !== 'undefined') {
        this.stageSize = { w: window.innerWidth, h: Math.round(window.innerHeight * 0.72) };
      }
    },
    onFilmstripThumbError(entry) {
      const src = entry?.thumb;
      if (!src) return;
      this.brokenThumbs = { ...this.brokenThumbs, [String(src)]: true };
    },
    onFilmstripWheel(e) {
      const el = this.$refs.filmstripEl;
      if (!el) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      el.scrollLeft += delta;
    },
    onFilmstripPointerDown(e) {
      if (e.button != null && e.button !== 0) return;
      const el = this.$refs.filmstripEl;
      if (!el) return;
      const startX = e.clientX || 0;
      const startLeft = el.scrollLeft;
      this._filmstripDragged = false;
      const onMove = (ev) => {
        const dx = (ev.clientX || 0) - startX;
        if (Math.abs(dx) > 5) this._filmstripDragged = true;
        if (this._filmstripDragged) el.scrollLeft = startLeft - dx;
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        setTimeout(() => { this._filmstripDragged = false; }, 50);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    onFilmstripThumbClick(index) {
      if (this._filmstripDragged) return;
      this.goTo(index);
    },
    scrollFilmstripToActive(smooth = true) {
      const el = this.$refs.filmstripEl;
      const activeRaw = this.$refs.activeThumbEl;
      const active = Array.isArray(activeRaw) ? activeRaw[0] : activeRaw;
      if (!el || !active) return;
      try {
        active.scrollIntoView({
          behavior: smooth ? 'smooth' : 'auto',
          inline: 'center',
          block: 'nearest',
        });
      } catch (e) { /* noop */ }
    },
    detectCoarse() {
      try {
        return !!(typeof window !== 'undefined'
          && (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 1024));
      } catch (e) {
        return false;
      }
    },
    syncIndexFromProp() {
      if (!this.items?.length) {
        this.activeIndex = 0;
        return;
      }
      this.activeIndex = Math.max(0, Math.min(Number(this.index) || 0, this.items.length - 1));
    },
    close() {
      this.pauseVideo();
      this.profileMenuOpen = false;
      this.$emit('close');
    },
    onGoToMessage() {
      const m = this.currentMessage;
      if (!m?.id) return;
      this.$emit('go-to-message', m);
    },
    onMouseActivity() {
      if (this.isCoarse) return;
      this.showChrome();
      this.armChromeTimer();
    },
    showChrome() {
      this.chromeVisible = true;
    },
    hideChrome() {
      if (this.captionExpanded || this.profileMenuOpen || this.moreMenuOpen || this.videoSettingsOpen) return;
      this.chromeVisible = false;
    },
    armChromeTimer() {
      this.clearChromeTimer();
      if (this.isCoarse || this.captionExpanded) return;
      this.chromeTimer = setTimeout(() => this.hideChrome(), CHROME_HIDE_MS);
    },
    clearChromeTimer() {
      if (this.chromeTimer) {
        clearTimeout(this.chromeTimer);
        this.chromeTimer = null;
      }
    },
    toggleChrome() {
      this.chromeVisible = !this.chromeVisible;
      if (this.chromeVisible && !this.isCoarse) this.armChromeTimer();
    },
    onCaptionClick() {
      if (!this.captionClamped && !this.captionExpanded) return;
      this.captionExpanded = !this.captionExpanded;
      this.chromeVisible = true;
      this.clearChromeTimer();
      this.$nextTick(() => this.measureCaption());
    },
    measureCaption() {
      const el = this.$refs.captionBody;
      if (!el || !this.caption) {
        this.captionClamped = false;
        return;
      }
      if (this.captionExpanded) {
        this.captionClamped = true;
        return;
      }
      // 3-line clamp: overflow means more text is available.
      this.captionClamped = el.scrollHeight > el.clientHeight + 2;
    },
    onHeaderDownload() {
      if (this.currentType === 'video' && !this.isAnimation) {
        const readySrc = (this.playerState?.complete && this.playerState?.playSrc) || this.currentSrc;
        if (readySrc) {
          const a = document.createElement('a');
          a.href = readySrc;
          a.download = this.downloadName;
          a.rel = 'noopener';
          document.body.appendChild(a);
          a.click();
          a.remove();
          return;
        }
        this.downloadTick += 1;
        return;
      }
      if (this.currentSrc) {
        const a = document.createElement('a');
        a.href = this.currentSrc;
        a.download = this.downloadName;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        a.remove();
        return;
      }
      this.requestDownload();
    },
    onPlayerDownloadState(state) {
      this.playerState = { ...this.playerState, ...state };
    },
    onPlayerReady({ src, complete }) {
      if (!src) return;
      this.playerState = { ...this.playerState, playSrc: src, complete: !!complete };
      if (this.currentItem && complete) {
        this.$emit('navigate', {
          index: this.activeIndex,
          item: { ...this.currentItem, src, downloaded: true },
          patchOnly: true,
        });
      }
    },
    onPlayerEnded() {},
    onDocClick(e) {
      if (this.profileMenuOpen) {
        const wrap = this.$refs.profileMenuWrap;
        if (!wrap || !wrap.contains(e.target)) this.profileMenuOpen = false;
      }
      if (this.moreMenuOpen) {
        const wrap = this.$refs.moreMenuWrap;
        if (!wrap || !wrap.contains(e.target)) this.moreMenuOpen = false;
      }
      if (this.videoSettingsOpen) {
        const wrap = this.$refs.videoSettingsWrap;
        if (!wrap || !wrap.contains(e.target)) this.videoSettingsOpen = false;
      }
    },
    registerViewerOverlay() {
      this.unregisterViewerOverlay();
      this._unregisterOverlay = registerOverlay({
        kind: 'sheet',
        priority: OVERLAY_PRIORITY.mediaViewer,
        close: () => {
          if (this.handleBack()) return 'keep';
          this.close();
          return true;
        },
      });
    },
    unregisterViewerOverlay() {
      if (this._unregisterOverlay) {
        this._unregisterOverlay();
        this._unregisterOverlay = null;
      }
    },
    toggleMoreMenu() {
      this.videoSettingsOpen = false;
      this.moreMenuOpen = !this.moreMenuOpen;
      if (this.moreMenuOpen) {
        this.chromeVisible = true;
        this.clearChromeTimer();
      }
    },
    toggleVideoSettings() {
      this.moreMenuOpen = false;
      this.videoSettingsOpen = !this.videoSettingsOpen;
      if (this.videoSettingsOpen) {
        this.chromeVisible = true;
        this.clearChromeTimer();
      }
    },
    setVideoSpeed(val) {
      this.videoSpeed = Number(val) || 1;
      this.videoSettingsOpen = false;
    },
    onSpeedSliderDown(e) {
      const el = this.$refs.speedSliderEl;
      if (!el) return;
      const update = (ev) => {
        const rect = el.getBoundingClientRect();
        if (!rect.width) return;
        const ratio = Math.max(0, Math.min(0.9999, (ev.clientX - rect.left) / rect.width));
        const idx = Math.floor(ratio * this.videoSpeedOptions.length);
        const picked = this.videoSpeedOptions[idx];
        if (picked) this.videoSpeed = picked.value;
      };
      update(e);
      const onMove = (ev) => update(ev);
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    onSaveToGalleryAction() {
      this.moreMenuOpen = false;
      this.onHeaderDownload();
    },
    onShowInChatAction() {
      this.moreMenuOpen = false;
      this.onGoToMessage();
    },
    onReplyAction() {
      this.moreMenuOpen = false;
      if (this.currentMessage) this.$emit('reply', this.currentMessage);
    },
    onShareAction() {
      this.moreMenuOpen = false;
      if (this.currentMessage) this.$emit('forward', this.currentMessage);
    },
    onDeleteAction() {
      this.moreMenuOpen = false;
      if (this.currentMessage) this.$emit('delete-message', this.currentMessage);
    },
    onProfileMenuAction(id) {
      this.profileMenuOpen = false;
      if (id === 'save') {
        this.saveProfilePhoto();
        return;
      }
      this.$emit('menu-action', id);
    },
    async saveProfilePhoto() {
      if (!this.src) return;
      try {
        const res = await fetch(this.src, { mode: 'cors' });
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = this.downloadName || 'profile-photo.jpg';
        a.click();
        URL.revokeObjectURL(url);
      } catch (e) {
        const a = document.createElement('a');
        a.href = this.src;
        a.download = this.downloadName || 'profile-photo.jpg';
        a.target = '_blank';
        a.rel = 'noopener';
        a.click();
      }
    },
    onKey(e) {
      if (e.key === 'Escape') this.close();
      else if (e.key === 'ArrowLeft') this.previous();
      else if (e.key === 'ArrowRight') this.next();
    },
    handleBack() {
      if (this.videoSettingsOpen) {
        this.videoSettingsOpen = false;
        return true;
      }
      if (this.moreMenuOpen) {
        this.moreMenuOpen = false;
        return true;
      }
      if (this.profileMenuOpen) {
        this.profileMenuOpen = false;
        return true;
      }
      if (this.captionExpanded) {
        this.captionExpanded = false;
        return true;
      }
      if (this.scale > 1.05) {
        this.resetTransform();
        return true;
      }
      return false;
    },
    pauseVideo() {
      const v = this.$refs.video;
      if (v) {
        try { v.pause(); } catch (e) { /* noop */ }
      }
    },
    resetTransform() {
      this.stopInertia();
      this.scale = 1;
      this.tx = 0;
      this.ty = 0;
      this.panVelocity = { x: 0, y: 0 };
      this.pinch = null;
    },
    onMediaLoad() {
      this.resetTransform();
    },
    clampScale(v) {
      return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, v));
    },
    /** Keep panned image edges from leaving a huge empty gap. */
    clampPan() {
      if (this.scale <= 1.01) {
        this.tx = 0;
        this.ty = 0;
        return;
      }
      const stageW = this.stageSize.w || window.innerWidth || 1;
      const stageH = this.stageSize.h || window.innerHeight || 1;
      const maxX = (stageW * (this.scale - 1)) / 2 + stageW * 0.15;
      const maxY = (stageH * (this.scale - 1)) / 2 + stageH * 0.15;
      this.tx = Math.max(-maxX, Math.min(maxX, this.tx));
      this.ty = Math.max(-maxY, Math.min(maxY, this.ty));
    },
    zoomAt(nextScale, clientX, clientY) {
      const prev = this.scale;
      const next = this.clampScale(nextScale);
      if (next === prev) {
        if (next === MIN_ZOOM) {
          this.tx = 0;
          this.ty = 0;
        }
        return;
      }
      const stage = this.$el?.querySelector?.('.mv-stage') || this.$refs.root?.querySelector?.('.mv-stage');
      const rect = stage?.getBoundingClientRect?.();
      const cx = clientX != null && rect ? (clientX - rect.left - rect.width / 2) : 0;
      const cy = clientY != null && rect ? (clientY - rect.top - rect.height / 2) : 0;
      const ratio = next / prev;
      this.tx = cx - (cx - this.tx) * ratio;
      this.ty = cy - (cy - this.ty) * ratio;
      this.scale = next;
      if (this.scale <= 1.01) {
        this.scale = 1;
        this.tx = 0;
        this.ty = 0;
      } else {
        this.clampPan();
      }
    },
    toggleZoom(clientX, clientY) {
      if (!this.canZoomMedia) return;
      this.stopInertia();
      if (this.scale > 1.08) this.resetTransform();
      else this.zoomAt(DOUBLE_TAP_ZOOM, clientX, clientY);
    },
    onDblClick(e) {
      this.toggleZoom(e.clientX, e.clientY);
    },
    onWheel(e) {
      if (!this.canZoomMedia) return;
      this.stopInertia();
      const delta = e.deltaY < 0 ? WHEEL_STEP : -WHEEL_STEP;
      this.zoomAt(this.scale + delta * Math.max(1, this.scale * 0.35), e.clientX, e.clientY);
    },
    pointerList() {
      return Array.from(this.pointers.values());
    },
    pinchDistance(a, b) {
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      return Math.hypot(dx, dy) || 1;
    },
    pinchCenter(a, b) {
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    },
    stopInertia() {
      if (this.inertiaRaf) {
        cancelAnimationFrame(this.inertiaRaf);
        this.inertiaRaf = 0;
      }
    },
    startInertia() {
      this.stopInertia();
      if (this.scale <= 1.01) return;
      const step = () => {
        this.panVelocity.x *= INERTIA_FRICTION;
        this.panVelocity.y *= INERTIA_FRICTION;
        if (
          Math.abs(this.panVelocity.x) < INERTIA_MIN
          && Math.abs(this.panVelocity.y) < INERTIA_MIN
        ) {
          this.inertiaRaf = 0;
          this.clampPan();
          return;
        }
        this.tx += this.panVelocity.x;
        this.ty += this.panVelocity.y;
        this.clampPan();
        this.inertiaRaf = requestAnimationFrame(step);
      };
      this.inertiaRaf = requestAnimationFrame(step);
    },
    onPointerDown(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (this.moreMenuOpen || this.profileMenuOpen || this.videoSettingsOpen) return;
      if (e.target?.closest?.('button, a, .mv-nav, .mv-download, .mv-caption-wrap, .tg-chrome, .tg-center-btn, .tg-corner-dl, .mv-filmstrip, .mv-glass-menu, .mv-header')) return;
      this.stopInertia();
      this.flushPendingSlide();
      this.pointers.set(e.pointerId, {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        type: e.pointerType || 'mouse',
        moved: false,
        captured: false,
        downTarget: e.target,
        t: performance.now?.() || Date.now(),
      });

      const pts = this.pointerList();
      if (pts.length === 2 && this.canZoomMedia) {
        const [a, b] = pts;
        this.pinch = {
          startDist: this.pinchDistance(a, b),
          startScale: this.scale,
          startTx: this.tx,
          startTy: this.ty,
          center: this.pinchCenter(a, b),
        };
      }
    },
    onPointerMove(e) {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const prevX = p.x;
      const prevY = p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (Math.abs(e.clientX - p.startX) > 6 || Math.abs(e.clientY - p.startY) > 6) {
        p.moved = true;
        if (!p.captured) {
          p.captured = true;
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
        }
      }

      const pts = this.pointerList();
      if (pts.length >= 2 && this.pinch && this.canZoomMedia) {
        const [a, b] = pts;
        const dist = this.pinchDistance(a, b);
        const center = this.pinchCenter(a, b);
        const nextScale = this.clampScale(this.pinch.startScale * (dist / this.pinch.startDist));
        this.zoomAt(nextScale, center.x, center.y);
        // Pan with pinch midpoint drift.
        this.tx += center.x - this.pinch.center.x;
        this.ty += center.y - this.pinch.center.y;
        this.pinch.center = center;
        this.clampPan();
        return;
      }

      if (pts.length === 1 && this.scale > 1.01 && this.canZoomMedia) {
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        this.tx += dx;
        this.ty += dy;
        this.panVelocity = { x: dx, y: dy };
        this.clampPan();
        return;
      }

      // Telegram-style vertical drag to dismiss or horizontal carousel swipe when not zoomed.
      if (pts.length === 1 && this.scale <= 1.01 && !this.pinch) {
        const totalDx = e.clientX - p.startX;
        const totalDy = e.clientY - p.startY;
        if (!this.dismissAxis) {
          if (Math.abs(totalDx) < 8 && Math.abs(totalDy) < 8) return;
          this.dismissAxis = Math.abs(totalDy) > Math.abs(totalDx) * 1.15 ? 'y' : 'x';
        }
        if (this.dismissAxis === 'y') {
          this.dismissDragY = Math.max(0, totalDy);
          if (this.slideDragX !== 0) this.slideDragX = 0;
        } else if (this.dismissAxis === 'x' && !this.profileMode && this.items.length > 1) {
          this.slideAnimating = false;
          if ((totalDx > 0 && !this.hasPrevious) || (totalDx < 0 && !this.hasNext)) {
            this.slideDragX = totalDx * 0.24;
          } else {
            this.slideDragX = totalDx;
          }
        }
      }
    },
    onPointerUp(e) {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      this.pointers.delete(e.pointerId);
      const now = performance.now?.() || Date.now();
      const dx = e.clientX - p.startX;
      const dy = e.clientY - p.startY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      const dismissY = this.dismissDragY;
      const axis = this.dismissAxis;

      if (this.pointers.size < 2) this.pinch = null;

      if (this.pointers.size === 0) {
        this.dismissAxis = null;

        // Vertical swipe-down closes the viewer (Telegram mobile & desktop).
        if (this.scale <= 1.01 && (axis === 'y' || (absY > SWIPE_THRESHOLD && absY > absX * 1.2 && dy > 0))) {
          if (dismissY >= DISMISS_THRESHOLD || (dy > DISMISS_THRESHOLD && absY > absX * 1.2)) {
            this.dismissDragY = 0;
            this.close();
            return;
          }
          this.dismissDragY = 0;
        } else {
          this.dismissDragY = 0;
        }

        // Double-tap / double-click zoom toward tap point (Telegram).
        if (!p.moved && this.canZoomMedia) {
          const tap = this.lastTap;
          if (tap && (now - tap.t) < DOUBLE_TAP_MS && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 36) {
            this.lastTap = null;
            this.toggleZoom(e.clientX, e.clientY);
            return;
          }
          this.lastTap = { t: now, x: e.clientX, y: e.clientY };
        }

        // Inertial pan after flick while zoomed.
        if (this.scale > 1.01 && p.moved && this.canZoomMedia) {
          this.startInertia();
        }

        // Interactive slider release when swiping horizontally between gallery items.
        if (this.scale <= 1.01 && (axis === 'x' || (absX > SWIPE_THRESHOLD && absX > absY * 1.2)) && !this.profileMode && this.items.length > 1) {
          const elapsed = Math.max(16, now - (p.t || now));
          const vx = dx / elapsed;
          const stageW = this.stageSize.w || (typeof window !== 'undefined' ? window.innerWidth : 360) || 360;
          const goNext = this.hasNext && (dx < -(stageW * 0.22) || (dx < -36 && vx < -0.35));
          const goPrev = this.hasPrevious && (dx > (stageW * 0.22) || (dx > 36 && vx > 0.35));
          if (goNext) {
            this.animateSlideTo(this.activeIndex + 1, -(stageW + 20));
          } else if (goPrev) {
            this.animateSlideTo(this.activeIndex - 1, stageW + 20);
          } else {
            this.animateSlideTo(null, 0);
          }
          return;
        }

        // Single tap / click on stage collapses expanded caption or toggles chrome.
        if (!p.moved && !e.target?.closest?.('.mv-header, .mv-bottom-bars, .mv-glass-menu, .mv-caption-wrap, button, a')) {
          if (this.captionExpanded) {
            this.captionExpanded = false;
            return;
          }
          if (this.canZoomMedia) {
            const scheduled = this.lastTap;
            setTimeout(() => {
              if (this.lastTap !== scheduled) return;
              this.toggleChrome();
            }, DOUBLE_TAP_MS + 20);
          } else {
            this.toggleChrome();
          }
        }
      }
    },
    emitNeedMoreIfNearEdge() {
      if (!this.items?.length) return;
      if (this.activeIndex <= 10) {
        this.$emit('need-more', { direction: 'older', index: this.activeIndex });
      }
      if (this.activeIndex >= this.items.length - 11) {
        this.$emit('need-more', { direction: 'newer', index: this.activeIndex });
      }
    },
    goTo(index) {
      if (!this.items?.length) return;
      if (index < 0 || index >= this.items.length) return;
      this.pauseVideo();
      this.activeIndex = index;
      this.$emit('navigate', { index, item: this.items[index] });
      this.showChrome();
      this.armChromeTimer();
      this.$nextTick(() => {
        this.ensureCurrentMedia();
        const vEl = this.$refs.video;
        if (!vEl || !this.isAnimation || !this.currentSrc) return;
        vEl.muted = true;
        vEl.loop = true;
        vEl.play().catch(() => {});
      });
    },
    clearSlideSettle() {
      if (this.slideSettleTimer) {
        clearTimeout(this.slideSettleTimer);
        this.slideSettleTimer = null;
      }
      this.slideTargetIndex = null;
    },
    flushPendingSlide() {
      if (!this.slideSettleTimer) return;
      const target = this.slideTargetIndex;
      this.clearSlideSettle();
      this.slideAnimating = false;
      this.slideDragX = 0;
      if (target != null && target >= 0 && target < (this.items?.length || 0)) {
        this.goTo(target);
      }
    },
    animateSlideTo(targetIndex, targetX) {
      this.clearSlideSettle();
      this.slideTargetIndex = targetIndex;
      this.slideAnimating = true;
      this.slideDragX = targetX;
      this.slideSettleTimer = setTimeout(() => {
        this.slideSettleTimer = null;
        const target = this.slideTargetIndex;
        this.slideTargetIndex = null;
        this.slideAnimating = false;
        this.slideDragX = 0;
        if (target != null && target >= 0 && target < (this.items?.length || 0)) {
          this.goTo(target);
        }
      }, 260);
    },
    previewDataForItem(item) {
      if (!item) return null;
      const m = item.message || {};
      const meta = m.meta || {};
      const type = item.type || m.type || 'photo';
      const isAnim = !!(meta.animation || meta.silent);
      const videoUrl = item.src || meta.local_url || '';
      const candidates = [
        item.src,
        meta.local_url,
        item.thumb,
        item.poster,
        meta.thumb_url,
        meta.cover_url,
      ].filter(Boolean);
      let previewSrc = '';
      for (const c of candidates) {
        const s = String(c);
        if (!s || s.includes('/messenger/media/')) continue;
        if (type === 'video' && s === String(videoUrl)) continue;
        previewSrc = s;
        break;
      }
      const videoSrc = !previewSrc && type === 'video' && videoUrl && !String(videoUrl).includes('/messenger/media/')
        ? String(videoUrl)
        : '';
      return { type, isAnim, previewSrc, videoSrc };
    },
    previous() {
      if (!this.hasPrevious) return;
      if (this.scale <= 1.01 && !this.profileMode) {
        const stageW = this.stageSize.w || (typeof window !== 'undefined' ? window.innerWidth : 360) || 360;
        this.animateSlideTo(this.activeIndex - 1, stageW + 20);
      } else {
        this.goTo(this.activeIndex - 1);
      }
    },
    next() {
      if (!this.hasNext) return;
      if (this.scale <= 1.01 && !this.profileMode) {
        const stageW = this.stageSize.w || (typeof window !== 'undefined' ? window.innerWidth : 360) || 360;
        this.animateSlideTo(this.activeIndex + 1, -(stageW + 20));
      } else {
        this.goTo(this.activeIndex + 1);
      }
    },
    /** Auto-fetch missing photo/video blobs (Telegram opens media immediately). */
    ensureCurrentMedia() {
      if (this.profileMode) return;
      const item = this.currentItem;
      if (!item?.message) return;
      if (this.currentType === 'video' && !this.isAnimation) {
        // Progressive player fetches via remote url; only nudge if nothing is available.
        if (this.currentSrc || this.remoteMediaUrl) return;
      }
      if (this.currentSrc) return;
      this.requestDownload();
    },
    requestDownload() {
      if (this.currentItem) this.$emit('need-download', { index: this.activeIndex, item: this.currentItem });
    },
  },
};
</script>

<style scoped>
.mv-fade-enter-active,
.mv-fade-leave-active {
  transition: opacity 0.18s ease;
}
.mv-fade-enter-from,
.mv-fade-leave-to {
  opacity: 0;
}
.mv-root {
  outline: none;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  background-color: rgba(0, 0, 0, 0.92);
}
.mv-root--docked {
  border-radius: 0;
  /* Fill the profile panel column (mobile = full screen panel already). */
  width: 100%;
  height: 100%;
  max-width: 100%;
}
.mv-root.is-dismissing {
  background-color: rgba(0, 0, 0, calc(0.92 * var(--mv-dismiss-opacity, 1)));
  transition: none;
}
.mv-chrome {
  transition: opacity 0.22s ease, visibility 0.22s ease;
  opacity: 1;
  visibility: visible;
}
.mv-root.chrome-hidden .mv-chrome {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}
.mv-glass {
  background: rgba(28, 28, 30, 0.42) !important;
  border: 1px solid rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(14px) saturate(1.2);
  -webkit-backdrop-filter: blur(14px) saturate(1.2);
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.22);
}
.mv-btn {
  width: 40px;
  height: 40px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  flex-shrink: 0;
}
.mv-btn--bare {
  background: transparent;
  transition: background-color 0.15s ease, transform 0.12s ease;
}
.mv-btn--bare:hover {
  background: rgba(255, 255, 255, 0.12);
}
.mv-btn--bare:active {
  transform: scale(0.92);
}
.mv-header--gallery {
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.88) 0%, rgba(0, 0, 0, 0.52) 60%, rgba(0, 0, 0, 0) 100%);
}
.mv-counter-pill {
  position: absolute;
  top: calc(max(0.55rem, env(safe-area-inset-top)) + 54px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 25;
  padding: 3px 11px;
  border-radius: 999px;
  background: rgba(20, 24, 30, 0.56);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  color: rgba(255, 255, 255, 0.94);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}
.mv-glass-menu {
  border-radius: 16px;
  background: rgba(24, 28, 36, 0.84);
  backdrop-filter: blur(22px) saturate(1.4);
  -webkit-backdrop-filter: blur(22px) saturate(1.4);
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.48);
  color: #fff;
  overflow: hidden;
}
.mv-glass-menu-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  font-size: 14px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.94);
  transition: background-color 0.14s ease;
}
.mv-glass-menu-item:hover {
  background: rgba(255, 255, 255, 0.1);
}
.mv-glass-menu-item.is-active {
  color: var(--tg-blue-dark, #6ab2f2);
}
.mv-glass-menu-item--compact {
  gap: 10px;
  padding: 6px 10px;
  font-size: 12.5px;
}
.mv-pop-enter-active,
.mv-pop-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.mv-pop-enter-from,
.mv-pop-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.96);
}
.mv-frame {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  flex-shrink: 1;
  overflow: hidden;
}
.mv-frame.is-video {
  background: #000;
  border-radius: 2px;
}
.mv-frame.is-photo,
.mv-frame.is-zoomed {
  overflow: visible;
}
.mv-media {
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  transform-origin: center center;
  will-change: transform;
  /* High-quality scaling while zoomed (Telegram-like sharpness). */
  image-rendering: -webkit-optimize-contrast;
  image-rendering: high-quality;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
.mv-frame.is-photo .mv-media {
  /* Prefer crisp resampling for photos when browsers support it. */
  image-rendering: auto;
}
.mv-player-wrap {
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
}
.mv-locked {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 40vh;
}
.mv-nav,
.mv-download {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  color: #fff;
  background: rgba(20, 20, 20, 0.62);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}
.mv-stage {
  padding: 0;
}
.mv-stage.has-filmstrip {
  padding: 0;
}
.mv-stage.is-zoomed {
  padding: 0;
}
.mv-carousel-track {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  will-change: transform;
}
.mv-slide-adj {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}
.mv-slide-adj--prev {
  transform: translate3d(calc(-100% - 20px), 0, 0);
}
.mv-slide-adj--next {
  transform: translate3d(calc(100% + 20px), 0, 0);
}
.mv-nav {
  position: absolute;
  z-index: 30;
  top: 50%;
  width: 52px;
  height: 52px;
  margin-top: -26px;
  border-radius: 999px;
  display: none;
  pointer-events: auto;
}
@media (min-width: 640px) {
  .mv-nav { display: inline-flex; }
}
.mv-nav--prev { left: 18px; }
.mv-nav--next { right: 18px; }
.mv-download {
  min-height: 42px;
  padding: 0 18px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 700;
}

/* Caption integrated into bottom shadow panel (Telegram-style, no box) */
.mv-caption-wrap {
  width: 100%;
  max-width: 100%;
  margin: 0 auto;
  background: transparent;
  border: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
  box-shadow: none;
  cursor: pointer;
  pointer-events: auto;
}
@media (min-width: 768px) {
  .mv-caption-wrap {
    max-width: min(620px, calc(100% - 48px));
  }
  .mv-caption,
  .mv-caption-wrap.is-expanded .mv-caption {
    text-align: center;
  }
}
.mv-caption {
  margin: 0;
  padding: 6px 16px 12px;
  font-size: 14px;
  line-height: 1.52;
  color: rgba(255, 255, 255, 0.96);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.55);
  white-space: pre-wrap;
  word-break: break-word;
  text-align: start;
  max-height: calc(1.52em * 3 + 18px);
  overflow: hidden;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}
.mv-caption-wrap.is-expanded {
  cursor: default;
}
.mv-caption-wrap.is-expanded .mv-caption {
  display: block;
  -webkit-line-clamp: unset;
  line-clamp: unset;
  max-height: calc(100dvh - 190px);
  overflow-y: auto;
  text-align: start;
  padding-inline-end: 14px;
}

/* Custom scrollbar (same language as chat-messages-scroll) */
.mv-caption.chat-messages-scroll {
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
  transition: scrollbar-color 0.25s ease;
}
.mv-caption.chat-messages-scroll:hover {
  scrollbar-color: rgba(180, 180, 180, 0.5) transparent;
}
.mv-caption.chat-messages-scroll::-webkit-scrollbar {
  width: 10px;
}
.mv-caption.chat-messages-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.mv-caption.chat-messages-scroll::-webkit-scrollbar-button {
  display: none;
  width: 0;
  height: 0;
}
.mv-caption.chat-messages-scroll::-webkit-scrollbar-thumb {
  background-color: transparent;
  border: 3px solid transparent;
  background-clip: padding-box;
  border-radius: 999px;
}
.mv-caption.chat-messages-scroll:hover::-webkit-scrollbar-thumb {
  background-color: rgba(180, 180, 180, 0.45);
}
.mv-caption.chat-messages-scroll::-webkit-scrollbar-thumb:hover {
  background-color: rgba(200, 200, 200, 0.7);
  border-width: 2px;
}

.mv-filmstrip {
  display: none;
  justify-content: flex-start;
  gap: 6px;
  padding: 2px 16px 10px;
  flex-shrink: 0;
  overflow-x: auto;
  max-width: 100%;
  margin: 0 auto;
  cursor: grab;
  user-select: none;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.mv-filmstrip:active {
  cursor: grabbing;
}
@media (min-width: 768px) {
  .mv-filmstrip {
    display: flex;
  }
}
.mv-filmstrip::-webkit-scrollbar {
  display: none;
}
.mv-thumb {
  position: relative;
  width: 48px;
  height: 48px;
  border-radius: 9px;
  overflow: hidden;
  border: 2px solid transparent;
  background: rgba(255, 255, 255, 0.08);
  flex-shrink: 0;
  padding: 0;
  transition: border-color 140ms ease, transform 140ms ease;
}
.mv-bottom-bars {
  background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.68) 32%, rgba(0, 0, 0, 0.92) 100%);
  padding-top: 28px;
  padding-bottom: max(0.35rem, env(safe-area-inset-bottom));
}
.mv-bottom-bars.is-video-pad {
  margin-bottom: calc(50px + env(safe-area-inset-bottom, 0px));
  padding-bottom: 4px;
}
.mv-bottom-bars.is-video-pad .mv-caption-wrap {
  margin-bottom: 0;
}
.mv-bottom-bars.is-caption-expanded {
  background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.78) 16%, rgba(0, 0, 0, 0.94) 100%);
  padding-top: 40px;
}
.mv-thumb.is-active {
  border-color: var(--tg-blue, #3390ec);
  transform: scale(1.06);
}
.mv-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.mv-thumb-fallback {
  display: block;
  width: 100%;
  height: 100%;
  background: linear-gradient(145deg, #2a3648 0%, #1a2433 100%);
}
.mv-thumb-play {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.28);
  color: #fff;
  pointer-events: none;
}
.mv-thumb-play svg {
  width: 16px;
  height: 16px;
  filter: drop-shadow(0 1px 2px rgba(0,0,0,0.45));
}

.mv-footer {
  background: linear-gradient(to top, rgba(0, 0, 0, 0.55), transparent);
}

.mv-menu {
  width: max-content;
  min-width: 0;
  max-width: min(260px, calc(100vw - 1.5rem));
  background: rgba(28, 28, 30, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 12px;
  backdrop-filter: blur(40px) saturate(1.8);
  -webkit-backdrop-filter: blur(40px) saturate(1.8);
  box-shadow: 0 10px 32px rgba(0, 0, 0, 0.35), 0 1px 0 rgba(255, 255, 255, 0.08) inset;
  overflow: hidden;
  padding: 4px;
}
.mv-menu-item {
  display: block;
  width: 100%;
  text-align: start;
  padding: 0.45rem 0.75rem;
  font-size: 13.5px;
  font-weight: 500;
  color: #fff;
  background: transparent;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  white-space: nowrap;
}
.mv-menu-item:hover { background: rgba(255, 255, 255, 0.08); }
.mv-menu-item.is-danger { color: #f87171; }
.mv-menu-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.08);
  margin: 0.2rem 0;
}
</style>

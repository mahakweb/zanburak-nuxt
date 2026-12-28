<template>
  <div
    class="reply-quote flex items-stretch gap-1.5 min-w-0"
    :class="embedded ? 'reply-quote--embedded' : 'reply-quote--bar'"
  >
    <div
      class="flex-shrink-0 self-stretch w-[3px] rounded-full"
      :class="kind === 'call_log' ? (callIsDanger ? 'bg-rose-500' : 'bg-emerald-500') : 'bg-[var(--tg-blue)] dark:bg-[var(--tg-blue-dark)]'"
      aria-hidden="true"
    />
    <div class="min-w-0 flex-1 flex items-center gap-2">
      <div
        v-if="showThumb"
        class="relative flex-shrink-0 w-[34px] h-[34px] overflow-hidden rounded-[4px] bg-black/10 dark:bg-white/10"
      >
        <img
          v-if="effectiveImageThumbSrc"
          :src="effectiveImageThumbSrc"
          alt=""
          class="w-full h-full object-cover"
          draggable="false"
          @error="onThumbError"
        />
        <video
          v-else-if="effectiveVideoThumbSrc"
          :src="effectiveVideoThumbSrc"
          muted
          playsinline
          preload="metadata"
          class="w-full h-full object-cover pointer-events-none"
          @error="onThumbError"
        />
        <span
          v-if="kind === 'video'"
          class="absolute inset-0 flex items-center justify-center pointer-events-none"
          aria-hidden="true"
        >
          <span class="w-4 h-4 rounded-full bg-black/55 flex items-center justify-center">
            <SolarIcon name="play" class="w-2.5 h-2.5 text-white ms-px" />
          </span>
        </span>
      </div>

      <div class="min-w-0 flex-1 leading-tight">
        <div
          v-if="showTitleRow"
          class="flex items-center gap-1 min-w-0 font-bold text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)]"
          :class="embedded ? 'text-[12px]' : 'text-[11px]'"
        >
          <span v-if="showTitleIcon" class="flex-shrink-0 inline-flex" aria-hidden="true">
            <SolarIcon v-if="kind === 'location'" name="locationLinear" class="w-3.5 h-3.5" />
            <SolarIcon v-else-if="kind === 'audio'" name="audioLinear" class="w-3.5 h-3.5" />
            <SolarIcon v-else-if="kind === 'voice'" name="voiceLinear" class="w-3.5 h-3.5" />
            <SolarIcon v-else-if="kind === 'photo'" name="photoLinear" class="w-3.5 h-3.5" />
            <SolarIcon v-else-if="kind === 'video'" name="videoLinear" class="w-3.5 h-3.5" />
            <SolarIcon v-else-if="kind === 'file'" name="fileLinear" class="w-3.5 h-3.5" />
          </span>
          <span class="truncate" :class="embedded ? 'max-w-[200px] sm:max-w-[240px]' : ''">{{ titleText }}</span>
        </div>
        <div class="flex items-center gap-1 min-w-0">
          <span
            v-if="kind === 'call_log'"
            class="flex-shrink-0 inline-flex items-center gap-0.5"
            :class="callIsDanger ? 'text-rose-500' : 'text-emerald-500'"
            aria-hidden="true"
          >
            <SolarIcon :name="callLogData?.call_type === 'video' ? 'videoLinear' : 'phoneBold'" class="w-3.5 h-3.5" />
            <span class="text-[11px] font-bold leading-none">{{ callLogIsMine ? '↗' : '↙' }}</span>
          </span>
          <span v-else-if="showBodyIcon" class="flex-shrink-0 inline-flex text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)]" aria-hidden="true">
            <SolarIcon v-if="kind === 'location'" name="locationLinear" class="w-3.5 h-3.5" />
            <SolarIcon v-else-if="kind === 'audio'" name="audioLinear" class="w-3.5 h-3.5" />
            <SolarIcon v-else-if="kind === 'voice'" name="voiceLinear" class="w-3.5 h-3.5" />
            <SolarIcon v-else-if="kind === 'photo'" name="photoLinear" class="w-3.5 h-3.5" />
            <SolarIcon v-else-if="kind === 'video'" name="videoLinear" class="w-3.5 h-3.5" />
            <SolarIcon v-else-if="kind === 'file'" name="fileLinear" class="w-3.5 h-3.5" />
          </span>
          <span
            class="truncate"
            :class="embedded ? 'text-[13px] opacity-75 max-w-[220px] sm:max-w-[260px]' : 'text-xs text-gray-500 dark:text-gray-300'"
          >{{ bodyText }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { useMessengerStore } from '@/stores/messenger'
import { useAuthStore } from '@/stores/auth'
import { mapState } from 'pinia'
import { formatDuration, isMediaType, mediaTypeLabelKey, parseAudioTitle } from './mediaHelpers';
import {
  parseCallLogData,
  isCallLogMine,
  isCallLogFailedOrMissed,
  getCallLogSummary,
} from './callLogHelpers';
import { stripFormatMarkers } from './messageFormat';
import { peerDisplayName } from '@/utils/messengerPeerName';
import SolarIcon from './SolarIcon.vue';
import { downloadMedia, getCachedBlobUrl, getCachedPosterUrl, requiresBlobPlayback } from './mediaCache';

function parseMeta(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
      return {};
    }
  }
  return {};
}

const LOCKED_PLACEHOLDER = '🔒 پیام رمزنگاری‌شده';

/** Opaque E2E / media envelope — never show as a human caption. */
function looksLikeCiphertext(body) {
  const s = String(body || '').trim();
  if (!s) return false;
  if (s === LOCKED_PLACEHOLDER) return true;
  if (/\s/.test(s)) return false;
  return /^[A-Za-z0-9+/=]{32,}$/.test(s);
}

function isLockedMsg(m) {
  if (!m) return true;
  if (m._e2e_locked && !m._e2e_decrypted) return true;
  if (m.is_encrypted && !m._e2e_decrypted) return true;
  if (looksLikeCiphertext(m.body)) return true;
  return false;
}

export default {
  name: 'ReplyQuotePreview',
  components: { SolarIcon },
  props: {
    message: { type: Object, default: null },
    showTitle: { type: Boolean, default: true },
    titlePrefix: { type: String, default: '' },
    embedded: { type: Boolean, default: true },
    meId: { type: [Number, String], default: null },
  },
  setup() {
    let authStore = null;
    try { authStore = useAuthStore(); } catch (e) { /* optional in isolated tests */ }
    return { authStore };
  },
  data() {
    return {
      thumbFailed: false,
      resolvedBlobThumb: null,
      resolvedThumbKind: null,
    };
  },
  watch: {
    message: {
      deep: true,
      immediate: true,
      handler() {
        this.thumbFailed = false;
        this.resolveProtectedThumb();
      },
    },
  },
  computed: {
    ...mapState(useMessengerStore, ['contactNameByUserId']),
    ...mapState(useMessengerStore, ['messages', 'activeConversationId']),
    /** Prefer decrypted bubble from the open chat over a locked reply snapshot. */
    resolvedMessage() {
      const m = this.message;
      if (!m) return null;
      if (!isLockedMsg(m)) return m;
      const cid = m.conversation_id || this.activeConversationId;
      if (cid == null || m.id == null) return m;
      const list = this.messages?.[cid] || [];
      const local = list.find((x) => Number(x.id) === Number(m.id));
      if (local && !isLockedMsg(local)) {
        return {
          ...m,
          body: local.body,
          type: local.type || m.type,
          meta: local.meta || m.meta,
          user: local.user || m.user,
          is_encrypted: local.is_encrypted ?? m.is_encrypted,
          _e2e_decrypted: true,
          _e2e_locked: false,
          _decryptFailed: false,
          _mediaKey: local._mediaKey || m._mediaKey,
          _mediaIv: local._mediaIv || m._mediaIv,
        };
      }
      return m;
    },
    currentUserId() {
      return this.meId ?? this.authStore?.user?.id ?? null;
    },
    callLogData() {
      return parseCallLogData(this.resolvedMessage);
    },
    callLogIsMine() {
      return isCallLogMine(this.resolvedMessage, this.currentUserId, this.callLogData);
    },
    callIsDanger() {
      return isCallLogFailedOrMissed(this.callLogData);
    },
    kind() {
      const m = this.resolvedMessage;
      if (!m || m.deleted) return 'deleted';
      if (this.callLogData) return 'call_log';
      const meta = this.meta;
      if (m.type === 'location' || (meta.lat != null && meta.lng != null)) return 'location';
      if (isMediaType(m.type)) return m.type;
      return 'text';
    },
    meta() {
      const m = this.resolvedMessage;
      const parsed = parseMeta(m?.meta);
      if (m?.media && typeof m.media === 'object') {
        return { ...m.media, ...parsed };
      }
      return parsed;
    },
    senderName() {
      const u = this.resolvedMessage?.user;
      if (!u) return '';
      const nick = u.id != null ? this.contactNameByUserId?.[Number(u.id)] : '';
      return peerDisplayName(u, nick);
    },
    titleText() {
      const name = this.senderName;
      const prefix = (this.titlePrefix || '').trim();
      if (prefix && name) return `${prefix} ${name}`;
      if (prefix) return prefix;
      return name;
    },
    showTitleRow() {
      return this.showTitle && !!this.titleText;
    },
    needsTypeIcon() {
      if (this.kind === 'deleted' || this.kind === 'text' || this.kind === 'call_log') return false;
      if (this.kind === 'location' || this.kind === 'voice') return true;
      return !this.showThumb;
    },
    showTitleIcon() {
      if (this.kind === 'voice') return false;
      return this.showTitleRow && this.needsTypeIcon;
    },
    showBodyIcon() {
      if (this.kind === 'voice') return true;
      return !this.showTitleRow && this.needsTypeIcon;
    },
    /** Human caption only — never ciphertext / locked placeholders. */
    caption() {
      const m = this.resolvedMessage;
      if (!m) return '';
      // Voice has no text caption in Telegram-style UX.
      if (m.type === 'voice') return '';
      if (isLockedMsg(m)) return '';
      const raw = stripFormatMarkers(m.body || '').trim();
      if (!raw || raw === LOCKED_PLACEHOLDER || looksLikeCiphertext(raw)) return '';
      return raw;
    },
    bodyText() {
      const m = this.resolvedMessage;
      if (!m) return '';
      if (m.deleted || this.kind === 'deleted') return this.$t('messenger.messageDeleted');
      if (this.kind === 'call_log') {
        return getCallLogSummary(this.$t.bind(this), this.callLogData, this.callLogIsMine);
      }
      if (this.kind === 'location') {
        return this.caption || this.$t('messenger.location');
      }
      if (this.kind === 'audio') {
        if (this.caption) return this.caption;
        const fromMeta = this.meta.title || parseAudioTitle(this.meta.name).title;
        return fromMeta || this.$t('messenger.mediaAudio');
      }
      if (this.kind === 'voice') {
        const dur = this.meta.duration != null ? formatDuration(this.meta.duration) : '';
        const label = this.$t('messenger.mediaVoice');
        return dur ? `${label} · ${dur}` : label;
      }
      if (this.kind === 'file') {
        if (this.caption) return this.caption;
        return this.meta.name || this.$t('messenger.mediaFile');
      }
      if (isMediaType(this.kind)) {
        return this.caption || this.$t(mediaTypeLabelKey(this.kind));
      }
      // Plain text: still hide raw ciphertext envelopes — but never show the
      // locked placeholder when we can resolve plaintext from the chat cache.
      if (isLockedMsg(m)) {
        return '…';
      }
      return this.caption;
    },
    effectiveImageThumbSrc() {
      if (this.thumbFailed) return null;
      if (this.resolvedBlobThumb && this.resolvedThumbKind === 'image') return this.resolvedBlobThumb;
      const raw = this.imageThumbSrc;
      if (!raw) return null;
      if (requiresBlobPlayback(raw, this.resolvedMessage)) return null;
      return raw;
    },
    effectiveVideoThumbSrc() {
      if (this.thumbFailed) return null;
      if (this.resolvedBlobThumb && this.resolvedThumbKind === 'video') return this.resolvedBlobThumb;
      const raw = this.videoThumbSrc;
      if (!raw) return null;
      if (requiresBlobPlayback(raw, this.resolvedMessage)) return null;
      return raw;
    },
    imageThumbSrc() {
      if (this.thumbFailed) return null;
      if (this.kind === 'photo') {
        return this.meta.thumb_url || this.meta.local_url || this.meta.url || null;
      }
      if (this.kind === 'video' && this.meta.thumb_url) {
        return this.meta.thumb_url;
      }
      if (this.kind === 'audio') {
        return this.meta.cover_url || this.meta.local_cover || this.meta.thumb_url || null;
      }
      return null;
    },
    videoThumbSrc() {
      if (this.thumbFailed || this.kind !== 'video' || this.imageThumbSrc) return null;
      const raw = this.meta.local_url || this.meta.url || null;
      if (!raw) return null;
      if (String(raw).startsWith('blob:') || String(raw).includes('#')) return raw;
      return `${raw}#t=0.1`;
    },
    showThumb() {
      if (this.thumbFailed) return false;
      // imageThumbSrc/videoThumbSrc already null when thumbFailed, but keep explicit.
      if (this.kind === 'photo') {
        return !!(this.meta.thumb_url || this.meta.local_url || this.meta.url);
      }
      if (this.kind === 'video') {
        return !!(this.meta.thumb_url || this.meta.local_url || this.meta.url);
      }
      if (this.kind === 'audio') {
        return !!(this.meta.cover_url || this.meta.local_cover || this.meta.thumb_url);
      }
      return false;
    },
  },
  methods: {
    onThumbError() {
      this.thumbFailed = true;
    },
    async resolveProtectedThumb() {
      this.resolvedBlobThumb = null;
      this.resolvedThumbKind = null;
      const m = this.resolvedMessage;
      if (!m) return;
      const imgRaw = this.imageThumbSrc;
      if (imgRaw && requiresBlobPlayback(imgRaw, m)) {
        try {
          let url = await getCachedPosterUrl(imgRaw);
          if (!url) url = await getCachedBlobUrl(imgRaw);
          if (!url) {
            const dl = await downloadMedia(imgRaw, { message: m, background: true });
            url = dl?.blobUrl || dl?.remoteUrl || null;
          }
          if (url && this.resolvedMessage?.id === m.id) {
            this.resolvedBlobThumb = url;
            this.resolvedThumbKind = 'image';
            return;
          }
        } catch (e) { /* fall through */ }
      }
      const vidRaw = this.videoThumbSrc;
      if (vidRaw && requiresBlobPlayback(vidRaw, m)) {
        try {
          const cleanVid = String(vidRaw).split('#')[0];
          let url = await getCachedBlobUrl(cleanVid);
          if (!url) {
            const dl = await downloadMedia(cleanVid, { message: m, background: true });
            url = dl?.blobUrl || dl?.remoteUrl || null;
          }
          if (url && this.resolvedMessage?.id === m.id) {
            this.resolvedBlobThumb = url;
            this.resolvedThumbKind = 'video';
          }
        } catch (e) { /* noop */ }
      }
    },
  },
};
</script>

<style scoped>
.reply-quote--embedded {
  margin-inline: -4px;
  padding: 3px 7px;
  border-radius: 6px;
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.08);
  cursor: pointer;
  transition: background-color 0.15s ease;
}
:global(html.dark) .reply-quote--embedded,
:global(.dark) .reply-quote--embedded {
  background: rgba(var(--tg-blue-rgb, 106, 178, 242), 0.14);
}
.reply-quote--embedded:hover {
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.14);
}
:global(html.dark) .reply-quote--embedded:hover,
:global(.dark) .reply-quote--embedded:hover {
  background: rgba(var(--tg-blue-rgb, 106, 178, 242), 0.2);
}
</style>

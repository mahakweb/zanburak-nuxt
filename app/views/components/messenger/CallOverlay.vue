<template>
  <Teleport to="body">
    <!-- Persistent remote audio element so minimizing the call never cuts off incoming audio -->
    <audio v-if="call && !isEnded" ref="remoteAudio" autoplay playsinline class="hidden" />

    <!-- Minimized floating call pill (draggable anywhere on screen) -->
    <div
      v-if="call && minimized && !isEnded"
      ref="minimizedPill"
      class="fixed z-[1200] flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-[#17212b]/85 text-white shadow-2xl backdrop-blur-sm cursor-grab active:cursor-grabbing select-none touch-none max-w-[94vw]"
      :class="minimizedPos.x === null ? 'top-16 left-1/2 -translate-x-1/2' : ''"
      :style="minimizedPillStyle"
      @pointerdown="onPillPointerDown"
      @click="onMinimizedPillClick"
    >
      <span class="relative flex h-2.5 w-2.5 shrink-0">
        <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
      </span>
      <MessengerAvatar :user="peer" size="xs" />
      <div class="min-w-0">
        <div class="text-[13px] font-semibold truncate max-w-[130px]">{{ peerName }}</div>
        <div class="text-[11px] text-emerald-300 tabular-nums">{{ statusText }}</div>
      </div>
      <div class="flex items-center gap-1.5 ms-1" @pointerdown.stop @click.stop>
        <button
          v-if="call.type === 'audio'"
          type="button"
          class="w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer"
          :class="speakerEnabled ? 'bg-white text-gray-900' : 'bg-white/15 hover:bg-white/25 text-white'"
          :title="speakerEnabled ? $t('messenger.callSpeakerOff') : $t('messenger.callSpeaker')"
          :aria-pressed="speakerEnabled"
          @click="toggleSpeaker"
        >
          <SolarIcon name="volumeLoud" class="w-4 h-4" />
        </button>
        <button
          type="button"
          class="w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer"
          :class="muted ? 'bg-white text-gray-900' : 'bg-white/15 hover:bg-white/25 text-white'"
          :title="muted ? $t('messenger.callUnmute') : $t('messenger.callMute')"
          @click="toggleMute"
        >
          <SolarIcon :name="muted ? 'micOff' : 'micLinear'" class="w-4 h-4" />
        </button>
        <button
          type="button"
          class="w-8 h-8 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center transition cursor-pointer"
          :title="$t('messenger.callEnd')"
          @click="handleEnd"
        >
          <SolarIcon name="phoneHangup" class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- Full-screen Telegram-style Call Overlay -->
    <div
      v-if="call && !minimized"
      class="fixed inset-0 z-[1200] flex flex-col justify-between bg-[#0f1923] text-white select-none overflow-hidden"
    >
      <!-- Ambient blurred background -->
      <div class="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          class="absolute inset-0 opacity-45 scale-110 blur-3xl"
          style="background: radial-gradient(circle at 30% 25%, #2b5278 0%, #0f1923 60%, #091017 100%);"
        />
      </div>

      <!-- Main full-screen video (remote by default, or local when swapped) -->
      <video
        v-show="showMainVideo"
        ref="mainVideo"
        autoplay
        playsinline
        muted
        class="absolute inset-0 w-full h-full object-cover z-[1] bg-black cursor-pointer"
        :class="mainVideoIsLocal && cameraFacing === 'user' ? 'scale-x-[-1]' : ''"
        @click="toggleControlsHidden"
      />

      <!-- Dark gradient scrims for readability over video -->
      <div
        v-if="showMainVideo"
        class="absolute inset-0 pointer-events-none z-[2] bg-gradient-to-b from-black/55 via-transparent to-black/70 transition-opacity duration-200"
        :class="uiHidden ? 'opacity-0' : 'opacity-100'"
      />

      <!-- Top bar -->
      <header
        class="relative z-[10] flex items-center justify-between px-4 sm:px-6 pt-4 pb-2 transition-opacity duration-200"
        :class="uiHidden ? 'opacity-0 pointer-events-none' : 'opacity-100'"
      >
        <button
          v-if="!isEnded"
          type="button"
          class="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
          :title="$t('messenger.callMinimize')"
          @click="messengerStore.setCallMinimized(true)"
        >
          <SolarIcon name="chevronDown" class="w-5 h-5" />
        </button>
        <div v-else class="w-10" />

        <div class="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-[12px] text-white/85">
          <SolarIcon name="lockBold" class="w-3.5 h-3.5 text-emerald-400" />
          <span>{{ $t('messenger.callEncrypted') }}</span>
        </div>

        <div class="w-10" />
      </header>

      <!-- Center peer card (shown for audio calls, ringing, or when main video is off) -->
      <div
        v-if="!showMainVideo"
        class="relative z-[10] flex-1 flex flex-col items-center justify-center px-6 text-center"
      >
        <div class="relative mb-5">
          <span
            v-if="isRinging"
            class="absolute -inset-4 rounded-full bg-[var(--tg-blue,#3390ec)]/25 animate-ping"
          />
          <span
            v-if="isRinging"
            class="absolute -inset-2 rounded-full bg-[var(--tg-blue,#3390ec)]/20 animate-pulse"
          />
          <div class="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden ring-4 ring-white/15 shadow-2xl bg-[#1e2c3a] flex items-center justify-center">
            <MessengerAvatar :user="peer" size="xl" />
          </div>
        </div>

        <h2 class="text-2xl font-bold tracking-tight text-white max-w-xs truncate">{{ peerName }}</h2>
        <p class="mt-1.5 text-[14px] text-white/75 tabular-nums flex items-center gap-2">
          <span>{{ statusText }}</span>
          <span v-if="call.peer_muted && isActive" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 text-[11px] text-amber-300">
            {{ $t('messenger.callPeerMuted') }}
          </span>
        </p>
      </div>

      <!-- Video overlay name/status when main video IS active -->
      <div
        v-else
        class="relative z-[10] flex-1 pointer-events-none flex flex-col justify-between p-4 transition-opacity duration-200"
        :class="uiHidden ? 'opacity-0' : 'opacity-100'"
      >
        <div class="text-center mt-1">
          <div class="text-[16px] font-semibold drop-shadow">{{ peerName }}</div>
          <div class="text-[12px] text-white/80 tabular-nums drop-shadow">{{ statusText }}</div>
        </div>
      </div>

      <!-- Telegram-style frosted glass notice card -->
      <Transition name="call-notice">
        <div
          v-if="errorMsg"
          class="relative z-[12] mx-auto w-[min(92vw,344px)] mb-2 pointer-events-auto"
        >
          <div class="call-glass-notice rounded-[24px] px-4 py-3.5 text-start">
            <div class="flex items-start gap-3">
              <div
                class="w-9 h-9 rounded-full flex items-center justify-center shrink-0 ring-1"
                :class="mediaPermissionError
                  ? 'bg-amber-400/15 text-amber-300 ring-amber-300/30'
                  : 'bg-rose-500/20 text-rose-300 ring-rose-400/30'"
              >
                <SolarIcon
                  :name="mediaPermissionError ? (call.type === 'video' ? 'videoOff' : 'micOff') : 'phoneHangup'"
                  class="w-[18px] h-[18px]"
                />
              </div>
              <div class="min-w-0 flex-1 pt-0.5">
                <p class="text-[13px] font-semibold text-white/95 leading-snug">
                  {{ errorMsg }}
                </p>
                <p
                  v-if="mediaPermissionError && permissionBrowserBlocked"
                  class="mt-1 text-[11px] text-white/65 leading-relaxed"
                >
                  {{ $t('messenger.callPermissionBlockedHint') }}
                </p>
              </div>
              <button
                type="button"
                class="w-7 h-7 -m-1 rounded-full text-white/50 hover:text-white hover:bg-white/10 flex items-center justify-center transition shrink-0 cursor-pointer"
                :aria-label="$t('messenger.cancel')"
                @click.stop="errorMsg = ''"
              >
                <SolarIcon name="close" class="w-4 h-4" />
              </button>
            </div>
            <button
              v-if="mediaPermissionError"
              type="button"
              class="mt-3 w-full h-9 rounded-full bg-white/15 hover:bg-white/25 text-white text-[12px] font-semibold border border-white/15 backdrop-blur-md transition active:scale-[0.98] flex items-center justify-center gap-1.5 cursor-pointer"
              @click.stop="retryMediaPermission"
            >
              <SolarIcon :name="call.type === 'video' ? 'videoLinear' : 'micLinear'" class="w-4 h-4" />
              <span>{{ $t('messenger.callGrantPermission') }}</span>
            </button>
          </div>
        </div>
      </Transition>

      <!-- Corner PiP preview (tap to swap local & remote video) -->
      <div
        v-show="showPipVideo"
        role="button"
        tabindex="0"
        class="absolute z-[15] rtl:left-4 ltr:right-4 w-28 h-40 sm:w-36 sm:h-48 rounded-xl overflow-hidden shadow-2xl border-2 border-white/25 bg-black cursor-pointer transition-all duration-200 active:scale-95"
        :class="uiHidden ? 'bottom-6' : 'bottom-32 sm:bottom-36'"
        @click.stop="toggleSwap"
        @keydown.enter.prevent="toggleSwap"
      >
        <video
          ref="pipVideo"
          autoplay
          playsinline
          muted
          class="w-full h-full object-cover"
          :class="pipVideoIsLocal && cameraFacing === 'user' ? 'scale-x-[-1]' : ''"
        />
      </div>

      <!-- Bottom action dock -->
      <footer
        class="relative z-[10] pb-8 pt-4 px-4 flex items-center justify-center transition-opacity duration-200"
        :class="uiHidden ? 'opacity-0 pointer-events-none' : 'opacity-100'"
      >
        <!-- Incoming ringing controls -->
        <div
          v-if="isIncomingRinging"
          class="flex items-center justify-center gap-3.5 sm:gap-6 px-4 sm:px-7 py-3 sm:py-3.5 rounded-[28px] bg-[#101822]/55 backdrop-blur-sm shadow-2xl"
        >
          <div class="flex flex-col items-center gap-1.5">
            <button
              type="button"
              class="w-12 h-12 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center shadow-lg shadow-rose-500/30 transition active:scale-95 cursor-pointer"
              :disabled="ending || accepting"
              @click="handleReject"
            >
              <SolarIcon name="phoneHangup" class="w-5 h-5" />
            </button>
            <span class="text-[11px] font-medium text-white/85">{{ $t('messenger.callDecline') }}</span>
          </div>

          <div class="flex flex-col items-center gap-1.5">
            <div class="relative flex items-center justify-center">
              <span class="call-accept-halo pointer-events-none" aria-hidden="true" />
              <button
                type="button"
                class="relative z-[1] w-12 h-12 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/35 transition active:scale-95 cursor-pointer touch-none"
                :style="acceptDragY ? { transform: `translateY(${acceptDragY}px)` } : undefined"
                :disabled="accepting || ending"
                @pointerdown="onAcceptPointerDown"
                @pointermove="onAcceptPointerMove"
                @pointerup="onAcceptPointerUp"
                @pointercancel="onAcceptPointerCancel"
                @click="handleAccept"
              >
                <SolarIcon
                  :name="call.type === 'video' ? 'videoLinear' : 'phoneBold'"
                  class="w-6 h-6 call-ring-wiggle"
                />
              </button>
            </div>
            <span class="text-[11px] font-medium text-white/85">{{ $t('messenger.callAccept') }}</span>
          </div>
        </div>

        <!-- Active / Outgoing controls -->
        <div
          v-else-if="!isEnded"
          class="flex items-center justify-center gap-3.5 sm:gap-6 px-4 sm:px-7 py-3 sm:py-3.5 rounded-[28px] bg-[#101822]/55 backdrop-blur-sm shadow-2xl"
        >
          <!-- Mute -->
          <div class="flex flex-col items-center sm:gap-1.5">
            <button
              type="button"
              class="w-12 h-12 rounded-2xl flex items-center justify-center transition active:scale-95 cursor-pointer"
              :class="muted ? 'bg-white text-gray-900 shadow-lg' : 'bg-white/15 hover:bg-white/25 text-white'"
              :title="muted ? $t('messenger.callUnmute') : $t('messenger.callMute')"
              :aria-label="muted ? $t('messenger.callUnmute') : $t('messenger.callMute')"
              @click="toggleMute"
            >
              <SolarIcon :name="muted ? 'micOff' : 'micLinear'" class="w-5 h-5" />
            </button>
            <!-- <span class="hidden sm:inline text-[11px] font-medium text-white/80">{{ muted ? $t('messenger.callUnmute') : $t('messenger.callMute') }}</span> -->
          </div>

          <!-- Toggle speaker (audio calls) -->
          <div v-if="call.type === 'audio'" class="flex flex-col items-center sm:gap-1.5">
            <button
              type="button"
              class="w-12 h-12 rounded-2xl flex items-center justify-center transition active:scale-95 cursor-pointer"
              :class="speakerEnabled ? 'bg-white text-gray-900 shadow-lg' : 'bg-white/15 hover:bg-white/25 text-white'"
              :title="speakerEnabled ? $t('messenger.callSpeakerOff') : $t('messenger.callSpeaker')"
              :aria-label="speakerEnabled ? $t('messenger.callSpeakerOff') : $t('messenger.callSpeaker')"
              :aria-pressed="speakerEnabled"
              @click="toggleSpeaker"
            >
              <SolarIcon name="volumeLoud" class="w-5 h-5" />
            </button>
            <!-- <span class="hidden sm:inline text-[11px] font-medium text-white/80">{{ $t('messenger.callSpeaker') }}</span> -->
          </div>

          <!-- Toggle camera (video calls) -->
          <div v-if="call.type === 'video'" class="flex flex-col items-center sm:gap-1.5">
            <button
              type="button"
              class="w-12 h-12 rounded-2xl flex items-center justify-center transition active:scale-95 cursor-pointer"
              :class="!videoEnabled ? 'bg-white text-gray-900 shadow-lg' : 'bg-white/15 hover:bg-white/25 text-white'"
              :title="videoEnabled ? $t('messenger.callCameraOff') : $t('messenger.callCameraOn')"
              :aria-label="videoEnabled ? $t('messenger.callCameraOff') : $t('messenger.callCameraOn')"
              @click="toggleVideo"
            >
              <SolarIcon :name="videoEnabled ? 'videoLinear' : 'videoOff'" class="w-5 h-5" />
            </button>
            <!-- <span class="hidden sm:inline text-[11px] font-medium text-white/80">{{ videoEnabled ? $t('messenger.callCameraOff') : $t('messenger.callCameraOn') }}</span> -->
          </div>

          <!-- Flip camera -->
          <div v-if="call.type === 'video'" class="flex flex-col items-center sm:gap-1.5">
            <button
              type="button"
              :disabled="!videoEnabled"
              class="w-12 h-12 rounded-2xl flex items-center justify-center transition"
              :class="videoEnabled ? 'bg-white/15 hover:bg-white/25 text-white cursor-pointer active:scale-95' : 'bg-white/5 text-white/35 cursor-not-allowed'"
              :title="$t('messenger.callSwitchCamera')"
              :aria-label="$t('messenger.callSwitchCamera')"
              @click="switchCamera"
            >
              <SolarIcon name="refresh" class="w-5 h-5" />
            </button>
            <!-- <span class="hidden sm:inline text-[11px] font-medium text-white/80" :class="!videoEnabled ? 'opacity-45' : ''">{{ $t('messenger.callSwitchCamera') }}</span> -->
          </div>

          <!-- End call -->
          <div class="flex flex-col items-center sm:gap-1.5">
            <button
              type="button"
              class="w-12 h-12 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center shadow-lg shadow-rose-500/30 transition active:scale-95 cursor-pointer"
              :title="$t('messenger.callEnd')"
              :aria-label="$t('messenger.callEnd')"
              :disabled="ending"
              @click="handleEnd"
            >
              <SolarIcon name="phoneHangup" class="w-5 h-5" />
            </button>
            <!-- <span class="hidden sm:inline text-[11px] font-medium text-white/80">{{ $t('messenger.callEnd') }}</span> -->
          </div>
        </div>
      </footer>
    </div>
  </Teleport>
</template>

<script>
import { useMessengerStore } from '@/stores/messenger';
import MessengerAvatar from './MessengerAvatar.vue';
import SolarIcon from './SolarIcon.vue';
import {
  requestCallMediaStream,
  consumePrimedCallMedia,
  clearPrimedCallMedia,
  queryMediaPermissionStates,
} from './callMedia';
import {
  acceptCall,
  rejectCall,
  endCall,
  sendCallSignal,
  sendCallMediaState,
} from '@/services/messenger';

export default {
  name: 'CallOverlay',
  components: { MessengerAvatar, SolarIcon },
  setup() {
    return { messengerStore: useMessengerStore() };
  },
  data() {
    return {
      pc: null,
      localStream: null,
      remoteStream: null,
      iceQueue: [],
      remoteDescSet: false,
      muted: false,
      speakerEnabled: false,
      videoEnabled: true,
      cameraFacing: 'user',
      elapsedSeconds: 0,
      durationTimer: null,
      ringTimeoutTimer: null,
      toneTimer: null,
      audioCtx: null,
      errorMsg: '',
      accepting: false,
      ending: false,
      activeUuid: null,
      signalChain: Promise.resolve(),
      acceptDragStartY: null,
      acceptDragY: 0,
      swapped: false,
      controlsHidden: false,
      mediaTick: 0,
      localMediaPromise: null,
      signalsPaused: false,
      iceRestartAttempted: false,
      iceDisconnectTimer: null,
      mediaPermissionError: false,
      permissionBrowserBlocked: false,
      permissionWatchCleanup: [],
      minimizedPos: { x: null, y: null },
      pillDrag: { active: false, startX: 0, startY: 0, origX: 0, origY: 0, moved: false },
      ignoreNextPillClick: false,
    };
  },
  computed: {
    call() {
      return this.messengerStore.activeCall;
    },
    minimized() {
      return !!this.messengerStore.callMinimized;
    },
    minimizedPillStyle() {
      if (this.minimizedPos.x === null || this.minimizedPos.y === null) return undefined;
      return {
        left: `${this.minimizedPos.x}px`,
        top: `${this.minimizedPos.y}px`,
        transform: 'none',
      };
    },
    peer() {
      return this.call?.peer || null;
    },
    peerName() {
      const p = this.peer;
      if (!p) return this.$t('messenger.unknownUser');
      return `${p.first_name || ''} ${p.last_name || ''}`.trim() || p.username || this.$t('messenger.unknownUser');
    },
    isRinging() {
      return this.call?.status === 'ringing';
    },
    isIncomingRinging() {
      return this.call?.status === 'ringing' && this.call?.direction === 'incoming';
    },
    isActive() {
      return this.call?.status === 'active';
    },
    isEnded() {
      return !!this.call && !['ringing', 'active'].includes(this.call.status);
    },
    hasRemoteVideo() {
      void this.mediaTick;
      return !!(
        this.call?.type === 'video'
        && this.isActive
        && this.call?.peer_video_enabled !== false
        && this.remoteStream?.getVideoTracks()?.some((t) => t.readyState !== 'ended')
      );
    },
    hasLocalVideo() {
      void this.mediaTick;
      return !!(
        this.call?.type === 'video'
        && this.videoEnabled
        && !this.isEnded
        && this.localStream?.getVideoTracks()?.some((t) => t.readyState !== 'ended')
      );
    },
    mainVideoIsLocal() {
      return !!(this.swapped && this.hasLocalVideo);
    },
    pipVideoIsLocal() {
      return !this.mainVideoIsLocal;
    },
    showMainVideo() {
      return this.mainVideoIsLocal ? this.hasLocalVideo : this.hasRemoteVideo;
    },
    showPipVideo() {
      return this.mainVideoIsLocal ? this.hasRemoteVideo : this.hasLocalVideo;
    },
    uiHidden() {
      return !!(this.controlsHidden && this.showMainVideo);
    },
    statusText() {
      if (!this.call) return '';
      if (this.call.status === 'ringing') {
        return this.call.direction === 'incoming'
          ? (this.call.type === 'video' ? this.$t('messenger.incomingVideoCall') : this.$t('messenger.incomingAudioCall'))
          : this.$t('messenger.callRinging');
      }
      if (this.call.status === 'active') {
        return this.formatDuration(this.elapsedSeconds);
      }
      if (this.call.status === 'rejected') return this.$t('messenger.callDeclined');
      if (this.call.status === 'missed') return this.$t('messenger.callMissed');
      if (this.call.status === 'cancelled') return this.$t('messenger.callCancelled');
      return this.$t('messenger.callEnded');
    },
  },
  watch: {
    'call.call_uuid': {
      immediate: true,
      async handler(uuid) {
        if (!uuid) {
          this.teardown();
          this.activeUuid = null;
          return;
        }
        if (uuid === this.activeUuid) return;
        if (this.activeUuid && String(this.activeUuid).startsWith('pending-') && !String(uuid).startsWith('pending-')) {
          this.activeUuid = uuid;
          this.drainPendingSignals();
          return;
        }
        this.teardown();
        this.activeUuid = uuid;
        this.errorMsg = '';
        this.muted = false;
        this.speakerEnabled = this.call?.type === 'video';
        this.videoEnabled = this.call?.type === 'video';
        this.elapsedSeconds = 0;

        if (this.call?.status === 'ringing') {
          this.startTone(this.call.direction === 'incoming' ? 'incoming' : 'outgoing');
          this.startRingTimeout();
          if (this.call.direction === 'outgoing') {
            await this.prepareLocalMedia();
          }
        }
      },
    },
    'call.status': {
      async handler(status, prev) {
        if (!this.call) return;
        if (status === 'active' && prev !== 'active') {
          this.stopTone();
          this.clearRingTimeout();
          this.startDurationTimer();
          this.$nextTick(() => this.attachVideoStreams());
          if (this.call.direction === 'outgoing') {
            await this.startCallerWebRTC();
          }
        } else if (!['ringing', 'active'].includes(status)) {
          this.stopTone();
          this.clearRingTimeout();
          this.stopDurationTimer();
          this.teardownMediaAndPeer();
          setTimeout(() => {
            if (this.messengerStore.activeCall?.call_uuid === this.activeUuid && this.isEnded) {
              this.messengerStore.clearActiveCall();
            }
          }, 500);
        }
      },
    },
    'messengerStore.pendingCallSignals': {
      deep: true,
      handler() {
        this.drainPendingSignals();
      },
    },
    minimized() {
      this.$nextTick(() => {
        this.attachVideoStreams();
        this.clampMinimizedPos();
      });
    },
    showMainVideo() {
      this.$nextTick(() => this.attachVideoStreams());
    },
    showPipVideo() {
      this.$nextTick(() => this.attachVideoStreams());
    },
    mainVideoIsLocal() {
      this.$nextTick(() => this.attachVideoStreams());
    },
  },
  mounted() {
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this.clampMinimizedPos);
    }
  },
  beforeUnmount() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.clampMinimizedPos);
    }
    this.stopPillDragListeners();
    this.teardown();
  },
  methods: {
    normalizeSdp(rawSdp) {
      const lines = String(rawSdp || '')
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .split('\n')
        .map((line) => line.replace(/\s+$/g, ''))
        .filter((line) => line.length > 0);
      return lines.length ? `${lines.join('\r\n')}\r\n` : '';
    },
    formatDuration(sec) {
      const s = Math.max(0, Math.floor(sec || 0));
      const m = Math.floor(s / 60);
      const rem = s % 60;
      return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
    },
    mediaConstraints() {
      const constraints = {
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      };
      if (this.call?.type === 'video') {
        constraints.video = {
          width: { ideal: 854 },
          height: { ideal: 480 },
          frameRate: { ideal: 24, max: 30 },
          facingMode: this.cameraFacing,
        };
      }
      return constraints;
    },
    async prepareLocalMedia({ fresh = false } = {}) {
      if (!fresh && this.localStream) return this.localStream;
      if (!fresh && this.localMediaPromise) return this.localMediaPromise;
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        this.mediaPermissionError = true;
        this.errorMsg = this.$t('messenger.callMediaPermissionDenied');
        return null;
      }
      const runPromise = (async () => {
        try {
          const callType = this.call?.type || 'audio';
          const primed = fresh ? null : consumePrimedCallMedia(callType);
          const { stream, videoFallback, error } = primed
            ? await primed
            : await requestCallMediaStream(callType, this.cameraFacing);

          if (!stream) {
            throw error || new Error('PermissionDenied');
          }
          if (!this.activeUuid) {
            stream.getTracks().forEach((t) => { try { t.stop(); } catch (e) { /* noop */ } });
            return null;
          }
          if (videoFallback) {
            this.videoEnabled = false;
            if (this.activeUuid && !String(this.activeUuid).startsWith('pending-') && this.isActive) {
              sendCallMediaState(this.activeUuid, { muted: this.muted, video_enabled: false }).catch(() => {});
            }
          }
          this.localStream = stream;
          this.mediaPermissionError = false;
          this.permissionBrowserBlocked = false;
          this.errorMsg = '';
          this.stopPermissionWatchers();
          if (this.pc) {
            const added = this.syncLocalTracksToPeer(this.pc);
            if (added && this.pc.remoteDescription && this.pc.signalingState === 'stable' && !String(this.activeUuid).startsWith('pending-')) {
              try {
                const offer = await this.pc.createOffer();
                await this.pc.setLocalDescription(offer);
                await sendCallSignal(this.activeUuid, 'renegotiate', {
                  type: offer.type,
                  sdp: this.normalizeSdp(offer.sdp),
                });
              } catch (e) { /* ignore renegotiation error */ }
            }
          }
          this.mediaTick += 1;
          this.$nextTick(() => this.attachVideoStreams());
          return stream;
        } catch (e) {
          this.mediaPermissionError = true;
          this.errorMsg = this.$t('messenger.callMediaPermissionDenied');
          const states = await queryMediaPermissionStates(this.call?.type === 'video');
          this.permissionBrowserBlocked = !!states.anyDenied;
          this.watchMediaPermissions();
          return null;
        } finally {
          this.localMediaPromise = null;
        }
      })();
      this.localMediaPromise = runPromise;
      return runPromise;
    },
    retryMediaPermission() {
      this.errorMsg = '';
      this.mediaPermissionError = false;
      this.permissionBrowserBlocked = false;
      return this.prepareLocalMedia({ fresh: true });
    },
    async watchMediaPermissions() {
      this.stopPermissionWatchers();
      if (typeof navigator === 'undefined' || !navigator.permissions?.query) return;
      const names = this.call?.type === 'video' ? ['microphone', 'camera'] : ['microphone'];
      for (const name of names) {
        try {
          const status = await navigator.permissions.query({ name });
          if (!status) continue;
          const onChange = () => {
            if (!this.activeUuid || this.isEnded || this.localStream) return;
            if (status.state === 'granted' || status.state === 'prompt') {
              this.prepareLocalMedia({ fresh: true });
            }
          };
          status.addEventListener?.('change', onChange);
          this.permissionWatchCleanup.push(() => {
            status.removeEventListener?.('change', onChange);
          });
        } catch (e) { /* unsupported permission name */ }
      }
    },
    stopPermissionWatchers() {
      if (Array.isArray(this.permissionWatchCleanup)) {
        for (const fn of this.permissionWatchCleanup) {
          try { fn(); } catch (e) { /* noop */ }
        }
        this.permissionWatchCleanup = [];
      }
    },
    syncLocalTracksToPeer(pc) {
      if (!pc || !this.localStream) return false;
      const existingIds = new Set(
        pc.getSenders()
          .map((s) => s.track?.id)
          .filter(Boolean)
      );
      let added = false;
      for (const track of this.localStream.getTracks()) {
        if (existingIds.has(track.id)) continue;
        const sender = pc.addTrack(track, this.localStream);
        this.capSenderBitrate(sender, track.kind);
        added = true;
      }
      return added;
    },
    normalizeIceServers(rawList) {
      const fallback = [{ urls: ['stun:stun.l.google.com:19302'] }];
      if (!Array.isArray(rawList) || !rawList.length) return fallback;
      const out = [];
      for (const entry of rawList) {
        if (!entry || typeof entry !== 'object') continue;
        const rawUrls = Array.isArray(entry.urls) ? entry.urls : (entry.urls || entry.url ? [entry.urls || entry.url] : []);
        const defaultScheme = (entry.credential || entry.username) ? 'turn' : 'stun';
        const urls = [];
        for (const item of rawUrls) {
          let u = String(item || '').trim().replace(/^['"]+|['"]+$/g, '');
          if (!u) continue;
          if (!/^(stuns?|turns?):/i.test(u)) {
            u = u.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
            if (!u) continue;
            u = `${defaultScheme}:${u}`;
          }
          urls.push(u);
        }
        if (!urls.length) continue;
        const normalized = { ...entry, urls };
        delete normalized.url;
        out.push(normalized);
      }
      return out.length ? out : fallback;
    },
    createPeerConnection() {
      if (this.pc) return this.pc;
      const iceServers = this.normalizeIceServers(this.call?.ice_servers);
      let pc;
      try {
        pc = new RTCPeerConnection({ iceServers });
      } catch (e) {
        pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302'] }] });
      }
      this.remoteStream = new MediaStream();
      this.remoteDescSet = false;
      this.iceQueue = [];

      pc.onicecandidate = (event) => {
        if (event.candidate && this.activeUuid && !String(this.activeUuid).startsWith('pending-')) {
          sendCallSignal(this.activeUuid, 'ice', {
            candidate: event.candidate.candidate,
            sdpMid: event.candidate.sdpMid,
            sdpMLineIndex: event.candidate.sdpMLineIndex,
          }).catch(() => {});
        }
      };

      pc.ontrack = (event) => {
        if (!this.remoteStream) this.remoteStream = new MediaStream();
        const incomingTracks = event.streams?.[0]?.getTracks?.() || (event.track ? [event.track] : []);
        let updated = false;
        for (const t of incomingTracks) {
          if (!t) continue;
          if (!this.remoteStream.getTracks().some((x) => x.id === t.id)) {
            this.remoteStream.addTrack(t);
            updated = true;
            const onTrackChange = () => {
              this.mediaTick += 1;
              this.$nextTick(() => this.attachVideoStreams());
            };
            t.addEventListener?.('unmute', onTrackChange);
            t.addEventListener?.('mute', onTrackChange);
            t.addEventListener?.('ended', onTrackChange);
          }
        }
        if (updated || incomingTracks.length) {
          this.mediaTick += 1;
        }
        this.$nextTick(() => this.attachVideoStreams());
      };

      pc.onconnectionstatechange = () => {
        if (this.pc !== pc) return;
        if (pc.connectionState === 'connected') {
          if (this.iceDisconnectTimer) {
            clearTimeout(this.iceDisconnectTimer);
            this.iceDisconnectTimer = null;
          }
          this.errorMsg = '';
          this.iceRestartAttempted = false;
        } else if (pc.connectionState === 'disconnected') {
          if (!this.iceDisconnectTimer) {
            this.iceDisconnectTimer = setTimeout(() => {
              this.iceDisconnectTimer = null;
              if (this.pc === pc && (pc.connectionState === 'disconnected' || pc.connectionState === 'failed')) {
                this.triggerIceRestartOrFail(pc);
              }
            }, 3500);
          }
        } else if (pc.connectionState === 'failed') {
          if (this.iceDisconnectTimer) {
            clearTimeout(this.iceDisconnectTimer);
            this.iceDisconnectTimer = null;
          }
          this.triggerIceRestartOrFail(pc);
        }
      };

      this.syncLocalTracksToPeer(pc);

      this.pc = pc;
      return pc;
    },
    async triggerIceRestartOrFail(pc) {
      if (!pc || this.pc !== pc || this.isEnded) return;
      if (this.call?.direction === 'outgoing' && !this.iceRestartAttempted && pc.signalingState === 'stable') {
        this.iceRestartAttempted = true;
        try {
          const offer = await pc.createOffer({ iceRestart: true });
          await pc.setLocalDescription(offer);
          await sendCallSignal(this.activeUuid, 'renegotiate', {
            type: offer.type,
            sdp: this.normalizeSdp(offer.sdp),
          });
          return;
        } catch (e) { /* fall through to error state */ }
      }
      this.errorMsg = this.$t('messenger.callConnectionFailed');
    },
    drainPendingSignals() {
      if (!this.activeUuid || String(this.activeUuid).startsWith('pending-') || this.signalsPaused) return;
      const signals = this.messengerStore.consumeCallSignals(this.activeUuid);
      if (!signals.length) return;
      for (const sig of signals) {
        this.signalChain = this.signalChain
          .then(() => this.handleIncomingSignal(sig))
          .catch((err) => {
            console.error('[call] signal error', err);
          });
      }
    },
    async capSenderBitrate(sender, kind) {
      try {
        const params = sender.getParameters();
        if (!params.encodings || !params.encodings.length) {
          params.encodings = [{}];
        }
        params.encodings[0].maxBitrate = kind === 'video' ? 800000 : 48000;
        if (kind === 'video') {
          params.degradationPreference = 'maintain-framerate';
        }
        await sender.setParameters(params);
      } catch (e) { /* browser may disallow changing parameters */ }
    },
    async startCallerWebRTC() {
      try {
        await this.prepareLocalMedia();
        if (!this.activeUuid || String(this.activeUuid).startsWith('pending-') || this.isEnded) return;
        const pc = this.createPeerConnection();
        this.syncLocalTracksToPeer(pc);
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: this.call?.type === 'video',
        });
        await pc.setLocalDescription(offer);
        await sendCallSignal(this.activeUuid, 'offer', {
          type: offer.type,
          sdp: this.normalizeSdp(offer.sdp),
        });
        this.drainPendingSignals();
      } catch (e) {
        console.error('[call] startCallerWebRTC failed', e);
        this.errorMsg = e?.response?.data?.message || this.$t('messenger.callConnectionFailed');
      }
    },
    onAcceptPointerDown(e) {
      if (this.accepting || this.ending) return;
      this.acceptDragStartY = e.clientY;
      this.acceptDragY = 0;
    },
    onAcceptPointerMove(e) {
      if (this.acceptDragStartY == null) return;
      const dy = Math.min(0, Math.max(-64, e.clientY - this.acceptDragStartY));
      this.acceptDragY = dy;
      if (dy <= -36) {
        this.acceptDragStartY = null;
        this.acceptDragY = 0;
        this.handleAccept();
      }
    },
    onAcceptPointerUp() {
      this.acceptDragStartY = null;
      this.acceptDragY = 0;
    },
    onAcceptPointerCancel() {
      this.acceptDragStartY = null;
      this.acceptDragY = 0;
    },
    async handleAccept() {
      if (!this.activeUuid || this.accepting || this.ending) return;
      this.accepting = true;
      this.signalsPaused = true;
      this.errorMsg = '';
      this.acceptDragStartY = null;
      this.acceptDragY = 0;
      this.stopTone();
      this.clearRingTimeout();
      try {
        await this.prepareLocalMedia();
        if (!this.activeUuid || this.ending || this.isEnded) return;
        this.createPeerConnection();
        const res = await acceptCall(this.activeUuid);
        if (res?.call) {
          this.messengerStore.setActiveCall({
            ...this.call,
            status: 'active',
            answered_at: res.call.answered_at || new Date().toISOString(),
          });
        }
        if (this.call?.type === 'video' && !this.videoEnabled) {
          sendCallMediaState(this.activeUuid, { muted: this.muted, video_enabled: false }).catch(() => {});
        }
        this.signalsPaused = false;
        this.drainPendingSignals();
        this.$nextTick(() => {
          this.attachVideoStreams();
          this.$refs.remoteAudio?.play?.().catch(() => {});
        });
      } catch (e) {
        this.signalsPaused = false;
        this.errorMsg = e?.response?.data?.message || this.$t('messenger.callConnectionFailed');
      } finally {
        this.accepting = false;
      }
    },
    handleReject() {
      const uuid = this.activeUuid;
      if (!uuid || this.ending) return;
      this.ending = true;
      this.teardown();
      this.messengerStore.clearActiveCall();
      if (!String(uuid).startsWith('pending-')) {
        rejectCall(uuid, 'rejected').catch(() => {});
      }
    },
    handleEnd() {
      const uuid = this.activeUuid;
      if (!uuid || this.ending) return;
      this.ending = true;
      this.teardown();
      this.messengerStore.clearActiveCall();
      if (!String(uuid).startsWith('pending-')) {
        endCall(uuid, 'ended').catch(() => {});
      }
    },
    async handleIncomingSignal(sig) {
      if (!sig || !this.activeUuid || this.isEnded) return;
      const pc = this.createPeerConnection();
      if (sig.signal_type === 'offer' || sig.signal_type === 'renegotiate') {
        const sdp = this.normalizeSdp(sig.payload?.sdp);
        await pc.setRemoteDescription(new RTCSessionDescription({
          type: sig.payload?.type || 'offer',
          sdp,
        }));
        this.remoteDescSet = true;
        await this.flushIceQueue();
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await sendCallSignal(this.activeUuid, 'answer', {
          type: answer.type,
          sdp: this.normalizeSdp(answer.sdp),
        });
      } else if (sig.signal_type === 'answer') {
        const sdp = this.normalizeSdp(sig.payload?.sdp);
        await pc.setRemoteDescription(new RTCSessionDescription({
          type: sig.payload?.type || 'answer',
          sdp,
        }));
        this.remoteDescSet = true;
        await this.flushIceQueue();
      } else if (sig.signal_type === 'ice' && sig.payload?.candidate) {
        const cand = new RTCIceCandidate(sig.payload);
        if (this.remoteDescSet) {
          await pc.addIceCandidate(cand).catch(() => {});
        } else {
          this.iceQueue.push(cand);
        }
      }
    },
    async flushIceQueue() {
      if (!this.pc || !this.iceQueue.length) return;
      for (const c of this.iceQueue) {
        await this.pc.addIceCandidate(c).catch(() => {});
      }
      this.iceQueue = [];
    },
    toggleMute() {
      this.muted = !this.muted;
      if (!this.muted && !this.localStream) {
        this.retryMediaPermission();
      }
      this.localStream?.getAudioTracks().forEach((t) => { t.enabled = !this.muted; });
      if (this.activeUuid && !String(this.activeUuid).startsWith('pending-')) {
        sendCallMediaState(this.activeUuid, {
          muted: this.muted,
          video_enabled: this.videoEnabled,
        }).catch(() => {});
      }
    },
    async toggleSpeaker() {
      this.speakerEnabled = !this.speakerEnabled;
      await this.applyAudioOutputRoute();
    },
    async applyAudioOutputRoute() {
      const audioEl = this.$refs.remoteAudio;
      if (audioEl) {
        audioEl.muted = false;
        audioEl.volume = 1;
      }
      try {
        if (typeof window !== 'undefined') {
          if (typeof window.Android?.setSpeakerphoneOn === 'function') {
            window.Android.setSpeakerphoneOn(!!this.speakerEnabled);
          }
          window.webkit?.messageHandlers?.callAudioRoute?.postMessage?.({
            speaker: !!this.speakerEnabled,
          });
        }
      } catch (e) { /* native bridge optional */ }

      if (!audioEl || typeof audioEl.setSinkId !== 'function' || !navigator.mediaDevices?.enumerateDevices) {
        return;
      }
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const outputs = devices.filter((d) => d.kind === 'audiooutput');
        if (!outputs.length) return;
        let target = null;
        if (this.speakerEnabled) {
          target = outputs.find((d) => /speaker|loudspeaker|بلندگو|اسپیکر/i.test(d.label || ''))
            || outputs.find((d) => d.deviceId !== 'default' && d.deviceId !== 'communications' && !/earpiece|receiver|handset|گوشی/i.test(d.label || ''));
        } else {
          target = outputs.find((d) => /earpiece|receiver|handset|communications|گوشی/i.test(d.label || ''))
            || outputs.find((d) => d.deviceId === 'default');
        }
        if (target?.deviceId) {
          await audioEl.setSinkId(target.deviceId);
        }
      } catch (e) { /* setSinkId may be restricted by browser */ }
    },
    onPillPointerDown(e) {
      if (e.button !== undefined && e.button !== 0) return;
      const el = this.$refs.minimizedPill;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      this.pillDrag = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        origX: rect.left,
        origY: rect.top,
        moved: false,
      };
      this.stopPillDragListeners();
      window.addEventListener('pointermove', this.onPillPointerMove);
      window.addEventListener('pointerup', this.onPillPointerUp);
      window.addEventListener('pointercancel', this.onPillPointerUp);
    },
    onPillPointerMove(e) {
      if (!this.pillDrag.active) return;
      const dx = e.clientX - this.pillDrag.startX;
      const dy = e.clientY - this.pillDrag.startY;
      if (!this.pillDrag.moved && Math.hypot(dx, dy) < 5) return;
      this.pillDrag.moved = true;
      const el = this.$refs.minimizedPill;
      const w = el?.offsetWidth || 260;
      const h = el?.offsetHeight || 52;
      const pad = 8;
      const maxX = Math.max(pad, window.innerWidth - w - pad);
      const maxY = Math.max(pad, window.innerHeight - h - pad);
      this.minimizedPos = {
        x: Math.min(maxX, Math.max(pad, Math.round(this.pillDrag.origX + dx))),
        y: Math.min(maxY, Math.max(pad, Math.round(this.pillDrag.origY + dy))),
      };
    },
    onPillPointerUp() {
      const wasMoved = this.pillDrag.moved;
      this.pillDrag.active = false;
      this.pillDrag.moved = false;
      this.stopPillDragListeners();
      if (wasMoved) {
        this.ignoreNextPillClick = true;
        setTimeout(() => { this.ignoreNextPillClick = false; }, 120);
      }
    },
    stopPillDragListeners() {
      if (typeof window === 'undefined') return;
      window.removeEventListener('pointermove', this.onPillPointerMove);
      window.removeEventListener('pointerup', this.onPillPointerUp);
      window.removeEventListener('pointercancel', this.onPillPointerUp);
    },
    clampMinimizedPos() {
      if (typeof window === 'undefined' || this.minimizedPos.x === null || this.minimizedPos.y === null) return;
      const el = this.$refs.minimizedPill;
      const w = el?.offsetWidth || 260;
      const h = el?.offsetHeight || 52;
      const pad = 8;
      const maxX = Math.max(pad, window.innerWidth - w - pad);
      const maxY = Math.max(pad, window.innerHeight - h - pad);
      this.minimizedPos = {
        x: Math.min(maxX, Math.max(pad, this.minimizedPos.x)),
        y: Math.min(maxY, Math.max(pad, this.minimizedPos.y)),
      };
    },
    onMinimizedPillClick() {
      if (this.ignoreNextPillClick) return;
      this.messengerStore.setCallMinimized(false);
    },
    async toggleVideo() {
      if (this.call?.type !== 'video') return;
      this.videoEnabled = !this.videoEnabled;
      if (this.videoEnabled && !this.localStream) {
        await this.retryMediaPermission();
      } else if (this.videoEnabled && this.localStream && !this.localStream.getVideoTracks().length) {
        try {
          const { stream, videoFallback, error } = await requestCallMediaStream('video', this.cameraFacing);
          if (stream && !videoFallback && stream.getVideoTracks().length) {
            const vidTrack = stream.getVideoTracks()[0];
            stream.getAudioTracks().forEach((t) => { try { t.stop(); } catch (e) { /* noop */ } });
            this.localStream.addTrack(vidTrack);
            this.mediaPermissionError = false;
            this.permissionBrowserBlocked = false;
            this.errorMsg = '';
            if (this.pc) {
              this.syncLocalTracksToPeer(this.pc);
              if (this.pc.remoteDescription && this.pc.signalingState === 'stable' && !String(this.activeUuid).startsWith('pending-')) {
                const offer = await this.pc.createOffer();
                await this.pc.setLocalDescription(offer);
                await sendCallSignal(this.activeUuid, 'renegotiate', {
                  type: offer.type,
                  sdp: this.normalizeSdp(offer.sdp),
                });
              }
            }
          } else {
            this.videoEnabled = false;
            this.mediaPermissionError = true;
            this.errorMsg = this.$t('messenger.callMediaPermissionDenied');
            const states = await queryMediaPermissionStates(true);
            this.permissionBrowserBlocked = !!states.anyDenied;
            if (error) stream?.getTracks?.().forEach((t) => { try { t.stop(); } catch (e) { /* noop */ } });
          }
        } catch (e) {
          this.videoEnabled = false;
        }
      }
      this.localStream?.getVideoTracks().forEach((t) => { t.enabled = this.videoEnabled; });
      this.mediaTick += 1;
      this.$nextTick(() => this.attachVideoStreams());
      if (this.activeUuid && !String(this.activeUuid).startsWith('pending-')) {
        sendCallMediaState(this.activeUuid, {
          muted: this.muted,
          video_enabled: this.videoEnabled,
        }).catch(() => {});
      }
    },
    async switchCamera() {
      if (this.call?.type !== 'video' || !this.videoEnabled || !this.localStream) return;
      const nextFacing = this.cameraFacing === 'user' ? 'environment' : 'user';
      try {
        const newStream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 854 },
            height: { ideal: 480 },
            frameRate: { ideal: 24, max: 30 },
            facingMode: nextFacing,
          },
          audio: false,
        });
        const newTrack = newStream.getVideoTracks()[0];
        if (!newTrack) return;
        const oldTrack = this.localStream.getVideoTracks()[0];
        const sender = this.pc?.getSenders().find((s) => s.track?.kind === 'video');
        if (sender) {
          await sender.replaceTrack(newTrack);
        }
        if (oldTrack) {
          oldTrack.stop();
          this.localStream.removeTrack(oldTrack);
        }
        this.localStream.addTrack(newTrack);
        this.cameraFacing = nextFacing;
        this.mediaTick += 1;
        this.$nextTick(() => this.attachVideoStreams());
      } catch (e) { /* single camera device */ }
    },
    startDurationTimer() {
      this.stopDurationTimer();
      this.elapsedSeconds = 0;
      this.durationTimer = setInterval(() => {
        this.elapsedSeconds += 1;
      }, 1000);
    },
    stopDurationTimer() {
      if (this.durationTimer) {
        clearInterval(this.durationTimer);
        this.durationTimer = null;
      }
    },
    startRingTimeout() {
      this.clearRingTimeout();
      const timeoutSec = Number(this.call?.ring_timeout_seconds) || 45;
      this.ringTimeoutTimer = setTimeout(() => {
        if (this.call?.status === 'ringing' && this.activeUuid) {
          if (this.call.direction === 'outgoing') {
            endCall(this.activeUuid, 'missed').catch(() => {});
          }
          this.messengerStore.clearActiveCall();
        }
      }, timeoutSec * 1000);
    },
    clearRingTimeout() {
      if (this.ringTimeoutTimer) {
        clearTimeout(this.ringTimeoutTimer);
        this.ringTimeoutTimer = null;
      }
    },
    startTone(kind) {
      this.stopTone();
      if (typeof window === 'undefined' || (!window.AudioContext && !window.webkitAudioContext)) return;
      const playBeep = () => {
        try {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!this.audioCtx) this.audioCtx = new Ctx();
          if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume().catch(() => {});
          }
          const ctx = this.audioCtx;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(kind === 'incoming' ? 523.25 : 440, now);
          if (kind === 'incoming') {
            osc.frequency.setValueAtTime(659.25, now + 0.16);
          }
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.exponentialRampToValueAtTime(0.06, now + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'incoming' ? 0.38 : 0.45));
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.48);
        } catch (e) { /* autoplay policy */ }
      };
      playBeep();
      this.toneTimer = setInterval(playBeep, kind === 'incoming' ? 1800 : 2600);
    },
    stopTone() {
      if (this.toneTimer) {
        clearInterval(this.toneTimer);
        this.toneTimer = null;
      }
      if (this.audioCtx) {
        this.audioCtx.close().catch(() => {});
        this.audioCtx = null;
      }
    },
    teardownMediaAndPeer() {
      clearPrimedCallMedia();
      this.stopPermissionWatchers();
      this.mediaPermissionError = false;
      this.permissionBrowserBlocked = false;
      if (this.iceDisconnectTimer) {
        clearTimeout(this.iceDisconnectTimer);
        this.iceDisconnectTimer = null;
      }
      if (this.pc) {
        try { this.pc.close(); } catch (e) { /* noop */ }
        this.pc = null;
      }
      if (this.localStream) {
        this.localStream.getTracks().forEach((t) => { try { t.stop(); } catch (e) { /* noop */ } });
        this.localStream = null;
      }
      this.localMediaPromise = null;
      this.remoteStream = null;
      this.iceQueue = [];
      this.remoteDescSet = false;
      this.signalsPaused = false;
      this.iceRestartAttempted = false;
      this.mediaTick += 1;
    },
    attachVideoStreams() {
      const mainStream = this.mainVideoIsLocal ? this.localStream : this.remoteStream;
      const pipStream = this.pipVideoIsLocal ? this.localStream : this.remoteStream;
      if (this.$refs.mainVideo) {
        if (this.$refs.mainVideo.srcObject !== (mainStream || null)) {
          this.$refs.mainVideo.srcObject = mainStream || null;
        }
        if (mainStream && this.showMainVideo) {
          this.$refs.mainVideo.play?.().catch(() => {});
        }
      }
      if (this.$refs.pipVideo) {
        if (this.$refs.pipVideo.srcObject !== (pipStream || null)) {
          this.$refs.pipVideo.srcObject = pipStream || null;
        }
        if (pipStream && this.showPipVideo) {
          this.$refs.pipVideo.play?.().catch(() => {});
        }
      }
      if (this.$refs.remoteAudio) {
        if (this.$refs.remoteAudio.srcObject !== (this.remoteStream || null)) {
          this.$refs.remoteAudio.srcObject = this.remoteStream || null;
        }
        if (this.remoteStream) {
          this.$refs.remoteAudio.play?.().catch(() => {});
          this.applyAudioOutputRoute();
        }
      }
    },
    toggleSwap() {
      if (!this.hasLocalVideo && !this.hasRemoteVideo) return;
      this.swapped = !this.swapped;
      this.$nextTick(() => this.attachVideoStreams());
    },
    toggleControlsHidden() {
      if (!this.showMainVideo) return;
      this.controlsHidden = !this.controlsHidden;
    },
    teardown() {
      this.stopPillDragListeners();
      this.stopTone();
      this.clearRingTimeout();
      this.stopDurationTimer();
      this.teardownMediaAndPeer();
      this.signalChain = Promise.resolve();
      this.accepting = false;
      this.ending = false;
      this.acceptDragStartY = null;
      this.acceptDragY = 0;
      this.swapped = false;
      this.controlsHidden = false;
      this.speakerEnabled = false;
      this.minimizedPos = { x: null, y: null };
      this.ignoreNextPillClick = false;
    },
  },
};
</script>

<style scoped>
@keyframes call-ring-wiggle {
  0%, 100% { transform: rotate(0deg) scale(1); }
  15% { transform: rotate(-14deg) scale(1.06); }
  30% { transform: rotate(14deg) scale(1.06); }
  45% { transform: rotate(-10deg) scale(1.03); }
  60% { transform: rotate(10deg) scale(1.03); }
  75% { transform: rotate(0deg) scale(1); }
}

@keyframes call-halo-pulse {
  0% { transform: scale(0.95); opacity: 0.65; }
  70% { transform: scale(1.45); opacity: 0; }
  100% { transform: scale(1.45); opacity: 0; }
}

.call-ring-wiggle {
  animation: call-ring-wiggle 1.25s ease-in-out infinite;
  transform-origin: center;
}

.call-accept-halo {
  position: absolute;
  inset: 0;
  border-radius: 9999px;
  background: rgba(16, 185, 129, 0.5);
  animation: call-halo-pulse 1.5s cubic-bezier(0.24, 0, 0.38, 1) infinite;
}

.call-glass-notice {
  background: rgba(16, 24, 34, 0.72);
  backdrop-filter: blur(24px) saturate(150%);
  -webkit-backdrop-filter: blur(24px) saturate(150%);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 18px 42px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.12);
}

.call-notice-enter-active,
.call-notice-leave-active {
  transition: opacity 0.22s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}
.call-notice-enter-from,
.call-notice-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.97);
}
</style>

<template>
  <Teleport to="body">
    <!-- Persistent remote audio element (never display:none or conditional unmount so minimize never cuts audio) -->
    <audio
      ref="remoteAudio"
      autoplay
      playsinline
      class="block fixed top-0 left-0 w-px h-px opacity-0 pointer-events-none"
      style="display: block; position: fixed; top: 0; left: 0; width: 1px; height: 1px; opacity: 0; pointer-events: none;"
      aria-hidden="true"
    />

    <!-- Minimized Video Call floating PiP window (Google Meet / Telegram style, draggable) -->
    <div
      v-if="call && minimized && !osPipActive && !isEnded && call.type === 'video'"
      ref="minimizedPill"
      class="call-glass-pip fixed z-[2147483500] w-[176px] h-[228px] sm:w-[198px] sm:h-[258px] rounded-2xl overflow-hidden text-white cursor-grab active:cursor-grabbing select-none touch-none flex flex-col justify-between"
      :class="minimizedPos.x === null ? 'top-16 ltr:right-4 rtl:left-4' : ''"
      :style="minimizedPillStyle"
      @pointerdown="onPillPointerDown"
      @click="onMinimizedPillClick"
    >
      <!-- Ambient backdrop when peer camera is off / connecting -->
      <div
        class="absolute inset-0 z-0 bg-[#0b1320] pointer-events-none"
        style="background: radial-gradient(circle at 50% 35%, rgba(var(--tg-blue-rgb, 51, 144, 236), 0.34) 0%, #0b1320 72%);"
        aria-hidden="true"
      />

      <!-- Live remote peer video -->
      <video
        v-show="hasRemoteVideo"
        ref="minimizedVideo"
        autoplay
        playsinline
        muted
        class="absolute inset-0 w-full h-full object-cover z-[1]"
      />

      <!-- Peer avatar fallback if remote camera is off or not active yet -->
      <div
        v-if="!hasRemoteVideo"
        class="relative z-[2] flex-1 flex flex-col items-center justify-center p-3"
      >
        <div class="relative flex items-center justify-center">
          <span
            v-if="isRinging"
            class="absolute -inset-2.5 rounded-full bg-[var(--tg-accent,#3390ec)]/30 animate-ping"
          />
          <div class="relative w-16 h-16 rounded-full overflow-hidden ring-2 ring-white/25 shadow-xl bg-[#1a2636] flex items-center justify-center">
            <MessengerAvatar :user="peer" size="lg" />
          </div>
        </div>
      </div>

      <!-- Top gradient scrim with peer name, live pulse, and expand button -->
      <div class="relative z-[3] flex items-start justify-between gap-1.5 px-2.5 pt-2.5 pb-4 bg-gradient-to-b from-black/70 via-black/35 to-transparent pointer-events-none">
        <div class="min-w-0 flex items-center gap-1.5">
          <span class="relative flex h-2 w-2 shrink-0">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
          </span>
          <div class="min-w-0">
            <div class="text-[12px] font-semibold truncate drop-shadow leading-tight">{{ peerName }}</div>
            <div class="text-[10px] text-emerald-300 tabular-nums drop-shadow leading-tight">{{ statusText }}</div>
          </div>
        </div>
        <button
          type="button"
          class="pointer-events-auto w-7 h-7 rounded-full call-glass-btn flex items-center justify-center text-white shrink-0 cursor-pointer transition hover:scale-105"
          :title="$t('messenger.callFullscreen')"
          @pointerdown.stop
          @click.stop="onMinimizedPillClick"
        >
          <SolarIcon name="chevronUp" class="w-3.5 h-3.5" />
        </button>
      </div>

      <!-- Bottom gradient scrim with compact glass controls -->
      <div
        class="relative z-[3] flex items-center justify-center gap-1.5 px-2 pb-2.5 pt-5 bg-gradient-to-t from-black/75 via-black/35 to-transparent"
        @pointerdown.stop
        @click.stop
      >
        <button
          type="button"
          class="w-8 h-8 shrink-0 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer"
          :class="muted ? 'bg-white text-slate-900 shadow-md' : 'call-glass-btn text-white'"
          :title="muted ? $t('messenger.callUnmute') : $t('messenger.callMute')"
          @click="toggleMute"
        >
          <SolarIcon :name="muted ? 'micOffBold' : 'micBold'" class="w-4 h-4" />
        </button>
        <button
          type="button"
          class="w-8 h-8 shrink-0 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer"
          :class="!videoEnabled ? 'bg-white text-slate-900 shadow-md' : 'call-glass-btn text-white'"
          :title="videoEnabled ? $t('messenger.callCameraOff') : $t('messenger.callCameraOn')"
          @click="toggleVideo"
        >
          <SolarIcon :name="videoEnabled ? 'videoBold' : 'videoOffBold'" class="w-4 h-4" />
        </button>
        <button
          v-if="supportsOsPip"
          type="button"
          class="w-8 h-8 shrink-0 rounded-full call-glass-btn flex items-center justify-center text-white transition-all duration-150 cursor-pointer"
          :title="$t('messenger.callFloatingWindow')"
          @click="openOsFloatingCallWindow"
        >
          <SolarIcon name="pip" class="w-4 h-4" />
        </button>
        <button
          type="button"
          class="w-8 h-8 shrink-0 rounded-full call-btn-danger text-white flex items-center justify-center transition-all duration-150 cursor-pointer"
          :title="$t('messenger.callEnd')"
          @click="handleEnd"
        >
          <SolarIcon name="endCallBold" class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- Minimized Audio Call floating pill (draggable anywhere on screen) -->
    <div
      v-else-if="call && minimized && !osPipActive && !isEnded"
      ref="minimizedPill"
      class="call-glass-pill fixed z-[2147483500] flex items-center gap-2.5 px-3.5 py-2 rounded-full text-white cursor-grab active:cursor-grabbing select-none touch-none max-w-[94vw]"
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
      <div class="flex items-center gap-1.5 ms-1 shrink-0" @pointerdown.stop @click.stop>
        <button
          v-if="showSpeakerControl"
          type="button"
          class="w-8 h-8 shrink-0 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer"
          :class="speakerEnabled ? 'bg-white text-slate-900 shadow-md' : 'call-glass-btn text-white'"
          :title="speakerEnabled ? $t('messenger.callSpeakerOff') : $t('messenger.callSpeaker')"
          :aria-pressed="speakerEnabled"
          @click="toggleSpeaker"
        >
          <SolarIcon :name="speakerEnabled ? 'volumeLoudBold' : 'volumeBold'" class="w-4 h-4" />
        </button>
        <button
          type="button"
          class="w-8 h-8 shrink-0 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer"
          :class="muted ? 'bg-white text-slate-900 shadow-md' : 'call-glass-btn text-white'"
          :title="muted ? $t('messenger.callUnmute') : $t('messenger.callMute')"
          @click="toggleMute"
        >
          <SolarIcon :name="muted ? 'micOffBold' : 'micBold'" class="w-4 h-4" />
        </button>
        <button
          v-if="supportsOsPip"
          type="button"
          class="w-8 h-8 shrink-0 rounded-full call-glass-btn flex items-center justify-center text-white transition-all duration-150 cursor-pointer"
          :title="$t('messenger.callFloatingWindow')"
          @click="openOsFloatingCallWindow"
        >
          <SolarIcon name="pip" class="w-4 h-4" />
        </button>
        <button
          type="button"
          class="w-8 h-8 shrink-0 rounded-full call-btn-danger text-white flex items-center justify-center transition-all duration-150 cursor-pointer"
          :title="$t('messenger.callEnd')"
          @click="handleEnd"
        >
          <SolarIcon name="endCallBold" class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- Telegram-style Call Window (Desktop: floating draggable modal by default with fullscreen toggle; Mobile: full screen) -->
    <div
      v-if="call && !minimized"
      v-show="!osPipActive"
      ref="callWindow"
      class="fixed z-[2147483500] flex flex-col justify-between bg-[#090f18] text-white select-none overflow-hidden"
      :class="[
        isWindowedDesktop
          ? 'call-desktop-window w-[390px] lg:w-[420px] max-w-[94vw] h-[min(82vh,640px)] rounded-2xl cursor-grab active:cursor-grabbing'
          : 'inset-0',
        isWindowedDesktop && windowPos.x === null ? 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2' : '',
      ]"
      :style="isWindowedDesktop ? desktopWindowStyle : undefined"
      @pointerdown="onWindowPointerDown"
    >
      <!-- Telegram-style animated accent aurora mesh background -->
      <div class="call-aurora-bg" :class="{ 'is-active': isActive, 'is-ringing': isRinging }" aria-hidden="true">
        <span class="call-aurora-orb call-aurora-orb--primary" />
        <span class="call-aurora-orb call-aurora-orb--secondary" />
        <span class="call-aurora-orb call-aurora-orb--glow" />
        <div class="call-aurora-vignette" />
      </div>

      <!-- Main video (remote by default, or local when swapped; object-contain avoids cropping mobile heads on landscape desktop) -->
      <video
        v-show="showMainVideo"
        ref="mainVideo"
        autoplay
        playsinline
        muted
        class="absolute inset-0 w-full h-full z-[1] cursor-pointer transition-all duration-200"
        :class="[
          mainVideoContain ? 'object-contain bg-transparent' : 'object-cover bg-black',
          mainVideoIsLocal && cameraFacing === 'user' ? 'scale-x-[-1]' : '',
        ]"
        @loadedmetadata="updateMainVideoFit"
        @resize="updateMainVideoFit"
        @click="onMainVideoClick"
      />

      <!-- Dark gradient scrims for readability over video -->
      <div
        v-if="showMainVideo"
        class="absolute inset-0 pointer-events-none z-[2] bg-gradient-to-b from-black/55 via-transparent to-black/75 transition-opacity duration-200"
        :class="uiHidden ? 'opacity-0' : 'opacity-100'"
      />

      <!-- Top bar -->
      <header
        class="relative z-[10] flex items-center justify-between px-4 sm:px-5 pt-4 pb-2 transition-opacity duration-200"
        :class="uiHidden ? 'opacity-0 pointer-events-none' : 'opacity-100'"
      >
        <button
          v-if="!isEnded"
          type="button"
          class="call-glass-btn w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95"
          :title="$t('messenger.callMinimize')"
          @pointerdown.stop
          @click="minimizeCall"
        >
          <SolarIcon name="chevronDown" class="w-5 h-5" />
        </button>
        <div v-else class="w-10 sm:w-11" />

        <div class="call-glass-chip flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-medium text-white/90">
          <SolarIcon name="lockBold" class="w-3.5 h-3.5 text-emerald-400" />
          <span>{{ $t('messenger.callEncrypted') }}</span>
        </div>

        <div class="flex items-center gap-1.5">
          <button
            v-if="supportsOsPip && !isEnded"
            type="button"
            class="call-glass-btn w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95"
            :title="$t('messenger.callFloatingWindow')"
            :aria-label="$t('messenger.callFloatingWindow')"
            @pointerdown.stop
            @click="openOsFloatingCallWindow"
          >
            <SolarIcon name="pip" class="w-[18px] h-[18px]" />
          </button>
          <button
            v-if="isDesktopViewport && !isEnded"
            type="button"
            class="call-glass-btn w-10 h-10 sm:w-11 sm:h-11 rounded-full hidden md:flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95"
            :title="desktopFullscreen ? $t('messenger.callExitFullscreen') : $t('messenger.callFullscreen')"
            :aria-label="desktopFullscreen ? $t('messenger.callExitFullscreen') : $t('messenger.callFullscreen')"
            :aria-pressed="desktopFullscreen"
            @pointerdown.stop
            @click="toggleDesktopFullscreen"
          >
            <SolarIcon :name="desktopFullscreen ? 'quitFullScreenBold' : 'fullScreenBold'" class="w-[18px] h-[18px]" />
          </button>
          <div v-else-if="!supportsOsPip || isEnded" class="w-10 sm:w-11" />
        </div>
      </header>

      <!-- Center peer card (shown for audio calls, ringing, or when main video is off) -->
      <div
        v-if="!showMainVideo"
        class="relative z-[10] flex-1 flex flex-col items-center justify-center px-6 text-center"
      >
        <div
          class="call-avatar-stage relative mb-7 flex items-center justify-center"
          :class="{ 'is-ringing': isRinging, 'is-active': isActive, 'is-ended': isEnded }"
          :style="{ '--call-level': String(voiceLevel) }"
        >
          <!-- Organic accent blobs matching voice-recording pulse animation -->
          <span
            v-if="!isEnded"
            class="call-avatar-waves"
            :style="{ transform: `scale(${(0.96 + voiceLevel * 0.22).toFixed(3)})` }"
            aria-hidden="true"
          >
            <span class="call-avatar-blob call-avatar-blob--a" />
            <span class="call-avatar-blob call-avatar-blob--b" />
            <span class="call-avatar-blob call-avatar-blob--c" />
            <span class="call-avatar-blob call-avatar-blob--d" />
            <span class="call-avatar-blob call-avatar-blob--e" />
          </span>
          <span
            v-if="isRinging"
            class="call-avatar-ring-pulse"
            aria-hidden="true"
          />
          <div class="call-avatar-frame relative z-[2] w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden flex items-center justify-center">
            <MessengerAvatar :user="peer" size="xl" />
          </div>
        </div>

        <h2 class="text-2xl sm:text-[26px] font-bold tracking-tight text-white max-w-xs truncate drop-shadow-sm">{{ peerName }}</h2>
        <div class="mt-2 flex flex-wrap items-center justify-center gap-2 text-[14px] text-white/80 tabular-nums">
          <span class="px-3 py-0.5 rounded-full bg-white/[0.08] backdrop-blur-md">
            {{ statusText }}
          </span>
          <span
            v-if="showSpeakerControl && isActive"
            class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/[0.08] backdrop-blur-md text-[12px] text-white/85"
          >
            <SolarIcon :name="speakerEnabled ? 'volumeLoudBold' : 'volumeBold'" class="w-3.5 h-3.5" />
            <span>{{ speakerEnabled ? $t('messenger.callSpeaker') : $t('messenger.callEarpiece') }}</span>
          </span>
          <span v-if="call.peer_muted && isActive" class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/15 text-[11px] text-amber-300">
            <SolarIcon name="micOffBold" class="w-3.5 h-3.5" />
            <span>{{ $t('messenger.callPeerMuted') }}</span>
          </span>
        </div>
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

      <!-- Telegram-style floating frosted glass status & notice banner -->
      <Transition name="call-notice">
        <div
          v-if="errorMsg || networkBannerText"
          class="absolute top-[66px] inset-x-3 z-[25] flex justify-center pointer-events-none"
        >
          <!-- Subtle borderless frosted-glass network/reconnect capsule -->
          <div
            v-if="networkBannerText && !errorMsg"
            class="call-glass-chip pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-[12px] font-medium text-white/95 shadow-lg"
          >
            <SolarIcon
              v-if="networkBannerSpin"
              name="refresh"
              class="w-4 h-4 animate-spin text-sky-300 shrink-0"
            />
            <span
              v-else
              class="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0"
              aria-hidden="true"
            />
            <span>{{ networkBannerText }}</span>
          </div>

          <!-- Sleek Telegram-style error / permission notice card -->
          <div
            v-else-if="errorMsg"
            class="call-glass-notice pointer-events-auto w-full max-w-[356px] rounded-[22px] px-4 py-3 text-start"
          >
            <div class="flex items-start gap-3">
              <div
                class="w-9 h-9 rounded-full flex items-center justify-center shrink-0 ring-1"
                :class="mediaPermissionError
                  ? 'bg-amber-400/18 text-amber-300 ring-amber-300/35'
                  : 'bg-rose-500/20 text-rose-300 ring-rose-400/35'"
              >
                <SolarIcon
                  :name="mediaPermissionError ? (call.type === 'video' ? 'videoOffBold' : 'micOffBold') : 'endCallBold'"
                  class="w-[18px] h-[18px]"
                />
              </div>
              <div class="min-w-0 flex-1 pt-0.5">
                <p class="text-[13px] font-semibold text-white leading-snug">
                  {{ errorMsg }}
                </p>
                <p
                  v-if="mediaPermissionError && permissionBrowserBlocked"
                  class="mt-1 text-[11px] text-white/70 leading-relaxed"
                >
                  {{ $t('messenger.callPermissionBlockedHint') }}
                </p>
              </div>
              <button
                type="button"
                class="w-7 h-7 -m-1 rounded-full text-white/55 hover:text-white hover:bg-white/10 flex items-center justify-center transition shrink-0 cursor-pointer"
                :aria-label="$t('messenger.cancel')"
                @click.stop="errorMsg = ''"
              >
                <SolarIcon name="close" class="w-4 h-4" />
              </button>
            </div>
            <div class="mt-2.5 flex items-center gap-2">
              <button
                v-if="mediaPermissionError"
                type="button"
                class="flex-1 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white text-[12px] font-semibold backdrop-blur-md transition active:scale-[0.98] flex items-center justify-center gap-1.5 cursor-pointer"
                @click.stop="retryMediaPermission"
              >
                <SolarIcon :name="call.type === 'video' ? 'videoBold' : 'micBold'" class="w-4 h-4" />
                <span>{{ $t('messenger.callGrantPermission') }}</span>
              </button>
              <button
                v-else
                type="button"
                class="flex-1 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white text-[12px] font-semibold backdrop-blur-md transition active:scale-[0.98] flex items-center justify-center gap-1.5 cursor-pointer"
                @click.stop="retryConnection"
              >
                <SolarIcon name="refresh" class="w-4 h-4" />
                <span>{{ $t('messenger.callRetryConnection') }}</span>
              </button>
            </div>
          </div>
        </div>
      </Transition>

      <!-- Corner PiP preview (tap to swap local & remote video) -->
      <div
        v-show="showPipVideo"
        role="button"
        tabindex="0"
        class="absolute z-[15] rtl:left-4 ltr:right-4 rounded-xl overflow-hidden shadow-2xl bg-black cursor-pointer transition-all duration-200 active:scale-95"
        :class="[
          isWindowedDesktop ? 'w-24 h-32' : 'w-20 h-28 sm:w-32 sm:h-44',
          uiHidden ? 'bottom-6' : (isWindowedDesktop ? 'bottom-28' : 'bottom-40 sm:bottom-40'),
        ]"
        @pointerdown.stop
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
        class="relative z-[10] pb-7 pt-4 px-4 flex items-center justify-center transition-opacity duration-200"
        :class="uiHidden ? 'opacity-0 pointer-events-none' : 'opacity-100'"
        @pointerdown.stop
      >
        <!-- Incoming ringing controls (separate floating circular buttons, no parent dock/labels) -->
        <div
          v-if="isIncomingRinging"
          class="flex items-center justify-center gap-14 sm:gap-20"
        >
          <button
            type="button"
            class="call-btn-danger w-14 h-14 sm:w-16 sm:h-16 rounded-full text-white flex items-center justify-center transition-all duration-150 active:scale-95 cursor-pointer"
            :title="$t('messenger.callDecline')"
            :aria-label="$t('messenger.callDecline')"
            :disabled="ending || accepting"
            @click="handleReject"
          >
            <SolarIcon name="endCallBold" class="w-6 h-6 sm:w-7 sm:h-7" />
          </button>

          <div class="relative flex items-center justify-center">
            <span class="call-accept-halo pointer-events-none" aria-hidden="true" />
            <button
              type="button"
              class="call-btn-accept relative z-[1] w-14 h-14 sm:w-16 sm:h-16 rounded-full text-white flex items-center justify-center transition-all duration-150 active:scale-95 cursor-pointer touch-none"
              :title="$t('messenger.callAccept')"
              :aria-label="$t('messenger.callAccept')"
              :style="acceptDragY ? { transform: `translateY(${acceptDragY}px)` } : undefined"
              :disabled="accepting || ending"
              @pointerdown="onAcceptPointerDown"
              @pointermove="onAcceptPointerMove"
              @pointerup="onAcceptPointerUp"
              @pointercancel="onAcceptPointerCancel"
              @click="handleAccept"
            >
              <SolarIcon
                :name="call.type === 'video' ? 'videoBold' : 'phoneBold'"
                class="w-6 h-6 sm:w-7 sm:h-7 call-ring-wiggle"
              />
            </button>
          </div>
        </div>

        <!-- Active / Outgoing controls (glassy circular icon-only buttons, no wrapper background) -->
        <div
          v-else-if="!isEnded"
          class="flex items-center justify-center gap-3.5 sm:gap-5"
        >
          <!-- Mute -->
          <button
            type="button"
            class="w-[52px] h-[52px] sm:w-[56px] sm:h-[56px] rounded-full flex items-center justify-center transition-all duration-150 active:scale-95 cursor-pointer"
            :class="muted ? 'call-btn-active' : 'call-glass-btn text-white'"
            :title="muted ? $t('messenger.callUnmute') : $t('messenger.callMute')"
            :aria-label="muted ? $t('messenger.callUnmute') : $t('messenger.callMute')"
            :aria-pressed="muted"
            @click="toggleMute"
          >
            <SolarIcon :name="muted ? 'micOffBold' : 'micBold'" class="w-6 h-6" />
          </button>

          <!-- Toggle speaker (mobile/tablet audio calls only) -->
          <button
            v-if="showSpeakerControl"
            type="button"
            class="w-[52px] h-[52px] sm:w-[56px] sm:h-[56px] rounded-full flex items-center justify-center transition-all duration-150 active:scale-95 cursor-pointer"
            :class="speakerEnabled ? 'call-btn-active' : 'call-glass-btn text-white'"
            :title="speakerEnabled ? $t('messenger.callSpeakerOff') : $t('messenger.callSpeaker')"
            :aria-label="speakerEnabled ? $t('messenger.callSpeakerOff') : $t('messenger.callSpeaker')"
            :aria-pressed="speakerEnabled"
            @click="toggleSpeaker"
          >
            <SolarIcon :name="speakerEnabled ? 'volumeLoudBold' : 'volumeBold'" class="w-6 h-6" />
          </button>

          <!-- Toggle camera (video calls) -->
          <button
            v-if="call.type === 'video'"
            type="button"
            class="w-[52px] h-[52px] sm:w-[56px] sm:h-[56px] rounded-full flex items-center justify-center transition-all duration-150 active:scale-95 cursor-pointer"
            :class="!videoEnabled ? 'call-btn-active' : 'call-glass-btn text-white'"
            :title="videoEnabled ? $t('messenger.callCameraOff') : $t('messenger.callCameraOn')"
            :aria-label="videoEnabled ? $t('messenger.callCameraOff') : $t('messenger.callCameraOn')"
            :aria-pressed="!videoEnabled"
            @click="toggleVideo"
          >
            <SolarIcon :name="videoEnabled ? 'videoBold' : 'videoOffBold'" class="w-6 h-6" />
          </button>

          <!-- Flip camera -->
          <button
            v-if="call.type === 'video'"
            type="button"
            :disabled="!videoEnabled"
            class="w-[52px] h-[52px] sm:w-[56px] sm:h-[56px] rounded-full flex items-center justify-center transition-all duration-150"
            :class="videoEnabled ? 'call-glass-btn text-white cursor-pointer active:scale-95' : 'bg-white/[0.06] text-white/30 cursor-not-allowed'"
            :title="$t('messenger.callSwitchCamera')"
            :aria-label="$t('messenger.callSwitchCamera')"
            @click="switchCamera"
          >
            <SolarIcon name="refresh" class="w-6 h-6" />
          </button>

          <!-- End call -->
          <button
            type="button"
            class="call-btn-danger w-[52px] h-[52px] sm:w-[56px] sm:h-[56px] rounded-full text-white flex items-center justify-center transition-all duration-150 active:scale-95 cursor-pointer"
            :title="$t('messenger.callEnd')"
            :aria-label="$t('messenger.callEnd')"
            :disabled="ending"
            @click="handleEnd"
          >
            <SolarIcon name="endCallBold" class="w-6 h-6" />
          </button>
        </div>
      </footer>
    </div>
  </Teleport>
</template>

<script>
import { useMessengerStore } from '@/stores/messenger';
import MessengerAvatar from './MessengerAvatar.vue';
import SolarIcon from './SolarIcon.vue';
import { solarChatIconElements } from './solarChatIcons';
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
      iceRestartAttempts: 0,
      lastIceRestartAt: 0,
      reconnecting: false,
      wakeLockSentinel: null,
      iceDisconnectTimer: null,
      mediaPermissionError: false,
      permissionBrowserBlocked: false,
      permissionWatchCleanup: [],
      minimizedPos: { x: null, y: null },
      windowPos: { x: null, y: null },
      dragState: { target: null, startX: 0, startY: 0, origX: 0, origY: 0, moved: false },
      ignoreNextPillClick: false,
      ignoreNextWindowClick: false,
      desktopFullscreen: false,
      isDesktopViewport: false,
      mainVideoContain: false,
      voiceLevel: 0.25,
      voiceMonitorCtx: null,
      voiceMonitorTimer: null,
      voiceMonitorTrackId: null,
      pipWindow: null,
      pipDom: null,
      osPipActive: false,
      pipFallbackCanvas: null,
      pipFallbackVideo: null,
      pipFallbackTimer: null,
      bgKeepaliveCtx: null,
      bgReconnectTimer: null,
      needsTrackRecovery: false,
      localNetworkState: 'good',
      peerNetworkState: 'good',
      networkMonitorTimer: null,
      peerNetworkResetTimer: null,
      lastNetworkSignalSentAt: 0,
      lastSentNetworkState: 'good',
      prevStatsSnapshot: null,
      stalledMediaCount: 0,
    };
  },
  computed: {
    networkBannerSpin() {
      return !!(this.reconnecting || this.localNetworkState === 'offline' || this.peerNetworkState === 'offline' || this.peerNetworkState === 'reconnecting');
    },
    networkBannerText() {
      if (this.localNetworkState === 'offline') {
        return this.$t('messenger.callLocalOffline');
      }
      if (this.reconnecting) {
        if (this.peerNetworkState === 'offline' || this.peerNetworkState === 'reconnecting') {
          return this.$t('messenger.callPeerReconnecting');
        }
        return this.$t('messenger.callReconnecting');
      }
      if (this.peerNetworkState === 'offline' || this.peerNetworkState === 'reconnecting') {
        return this.$t('messenger.callPeerReconnecting');
      }
      if (this.peerNetworkState === 'weak') {
        return this.$t('messenger.callPeerWeakNetwork');
      }
      if (this.localNetworkState === 'weak') {
        return this.$t('messenger.callLocalWeakNetwork');
      }
      return '';
    },
    call() {
      return this.messengerStore.activeCall;
    },
    minimized() {
      return !!this.messengerStore.callMinimized;
    },
    supportsOsPip() {
      if (typeof window === 'undefined' || typeof document === 'undefined') return false;
      return !!(window.documentPictureInPicture?.requestWindow || document.pictureInPictureEnabled);
    },
    isMobileOrTablet() {
      if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
      const coarse = window.matchMedia?.('(pointer: coarse)')?.matches;
      const touch = (navigator.maxTouchPoints || 0) > 0;
      const ua = /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent || '');
      return !!(coarse || ua || (touch && window.innerWidth < 1280));
    },
    showSpeakerControl() {
      return this.call?.type === 'audio' && this.isMobileOrTablet;
    },
    minimizedPillStyle() {
      if (this.minimizedPos.x === null || this.minimizedPos.y === null) return undefined;
      return {
        left: `${this.minimizedPos.x}px`,
        top: `${this.minimizedPos.y}px`,
        transform: 'none',
      };
    },
    isWindowedDesktop() {
      return !!(this.isDesktopViewport && !this.desktopFullscreen);
    },
    desktopWindowStyle() {
      if (this.windowPos.x === null || this.windowPos.y === null) return undefined;
      return {
        left: `${this.windowPos.x}px`,
        top: `${this.windowPos.y}px`,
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
        this.speakerEnabled = this.call?.type === 'video' || !this.isMobileOrTablet;
        this.videoEnabled = this.call?.type === 'video';
        this.elapsedSeconds = 0;
        if (!this.minimized) this.dismissActiveKeyboard();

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
          this.acquireWakeLock();
          this.startBackgroundKeepalive();
          this.syncMediaSession();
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
    minimized(v) {
      if (!v && this.call) this.dismissActiveKeyboard();
      this.$nextTick(() => {
        this.attachVideoStreams();
        this.clampMinimizedPos();
        this.updateMainVideoFit();
      });
    },
    desktopFullscreen() {
      this.$nextTick(() => {
        this.updateMainVideoFit();
        this.clampWindowPos();
      });
    },
    hasRemoteVideo() {
      this.$nextTick(() => {
        this.attachVideoStreams();
        this.updateMainVideoFit();
        this.updateOsFloatingCallWindow();
      });
    },
    elapsedSeconds() {
      this.updateOsFloatingCallWindow();
    },
    muted() {
      this.syncMediaSession();
      this.updateOsFloatingCallWindow();
    },
    videoEnabled() {
      this.syncMediaSession();
      this.updateOsFloatingCallWindow();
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
      this.isDesktopViewport = window.innerWidth >= 768;
      window.addEventListener('resize', this.onViewportResize);
      window.addEventListener('focus', this.onCallVisibilityOrFocus);
      window.addEventListener('online', this.onCallNetworkOnline);
      window.addEventListener('offline', this.onCallNetworkOffline);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onCallVisibilityOrFocus);
    }
  },
  beforeUnmount() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.onViewportResize);
      window.removeEventListener('focus', this.onCallVisibilityOrFocus);
      window.removeEventListener('online', this.onCallNetworkOnline);
      window.removeEventListener('offline', this.onCallNetworkOffline);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onCallVisibilityOrFocus);
    }
    this.releaseWakeLock();
    this.stopFloatingDragListeners();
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
          this.watchLocalTrackLifecycle(stream);
          this.startBackgroundKeepalive();
          this.syncMediaSession();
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
          if (this.bgReconnectTimer) {
            clearTimeout(this.bgReconnectTimer);
            this.bgReconnectTimer = null;
          }
          this.errorMsg = '';
          this.reconnecting = false;
          this.iceRestartAttempts = 0;
          this.lastIceRestartAt = 0;
          if (this.localNetworkState !== 'good') {
            this.localNetworkState = 'good';
            this.sendLocalNetworkState('good');
          }
          this.startNetworkMonitor();
          this.$nextTick(() => {
            this.attachVideoStreams();
            this.updateOsFloatingCallWindow();
          });
        } else if (pc.connectionState === 'disconnected') {
          this.reconnecting = true;
          this.sendLocalNetworkState('reconnecting');
          if (!this.iceDisconnectTimer) {
            this.iceDisconnectTimer = setTimeout(() => {
              this.iceDisconnectTimer = null;
              if (this.pc === pc && !this.isEnded && (pc.connectionState === 'disconnected' || pc.connectionState === 'failed')) {
                const isBg = typeof document !== 'undefined' && !!document.hidden;
                this.triggerIceRestartOrFail(pc, { silent: isBg });
              }
            }, 1500);
          }
        } else if (pc.connectionState === 'failed') {
          if (this.iceDisconnectTimer) {
            clearTimeout(this.iceDisconnectTimer);
            this.iceDisconnectTimer = null;
          }
          this.reconnecting = true;
          this.sendLocalNetworkState('reconnecting');
          const isBg = typeof document !== 'undefined' && !!document.hidden;
          this.triggerIceRestartOrFail(pc, { silent: isBg });
        }
      };

      pc.oniceconnectionstatechange = () => {
        if (this.pc !== pc) return;
        if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
          if (this.iceDisconnectTimer) {
            clearTimeout(this.iceDisconnectTimer);
            this.iceDisconnectTimer = null;
          }
          if (this.bgReconnectTimer) {
            clearTimeout(this.bgReconnectTimer);
            this.bgReconnectTimer = null;
          }
          this.errorMsg = '';
          this.reconnecting = false;
          this.iceRestartAttempts = 0;
          this.lastIceRestartAt = 0;
          if (this.localNetworkState !== 'good') {
            this.localNetworkState = 'good';
            this.sendLocalNetworkState('good');
          }
        } else if (pc.iceConnectionState === 'disconnected') {
          this.reconnecting = true;
        } else if (pc.iceConnectionState === 'failed') {
          this.reconnecting = true;
          const isBg = typeof document !== 'undefined' && !!document.hidden;
          this.triggerIceRestartOrFail(pc, { silent: isBg });
        }
      };

      this.syncLocalTracksToPeer(pc);

      this.pc = pc;
      return pc;
    },
    async triggerIceRestartOrFail(pc, { silent = false } = {}) {
      if (!pc || this.pc !== pc || this.isEnded) return;
      const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
      if (isOffline) {
        this.localNetworkState = 'offline';
        this.reconnecting = true;
        this.errorMsg = '';
        if (!this.bgReconnectTimer) {
          this.bgReconnectTimer = setTimeout(() => {
            this.bgReconnectTimer = null;
            if (this.pc === pc && !this.isEnded && (pc.connectionState === 'disconnected' || pc.connectionState === 'failed')) {
              this.triggerIceRestartOrFail(pc, { silent: true });
            }
          }, 3000);
        }
        return;
      }
      const isBg = silent || (typeof document !== 'undefined' && !!document.hidden);
      const maxAttempts = 12;
      const now = Date.now();
      const minGap = Math.min(6000, 2000 + this.iceRestartAttempts * 500);
      if (this.iceRestartAttempts < maxAttempts) {
        if ((now - this.lastIceRestartAt) < minGap) {
          if (!this.bgReconnectTimer) {
            this.bgReconnectTimer = setTimeout(() => {
              this.bgReconnectTimer = null;
              if (this.pc === pc && !this.isEnded && (pc.connectionState === 'disconnected' || pc.connectionState === 'failed')) {
                this.triggerIceRestartOrFail(pc, { silent: isBg });
              }
            }, Math.max(800, minGap - (now - this.lastIceRestartAt)));
          }
          return;
        }
        this.iceRestartAttempts += 1;
        this.lastIceRestartAt = now;
        this.reconnecting = true;
        this.errorMsg = '';
        try {
          if (pc.signalingState !== 'stable') {
            await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
          }
          const offer = await pc.createOffer({ iceRestart: true });
          await pc.setLocalDescription(offer);
          await sendCallSignal(this.activeUuid, 'renegotiate', {
            type: offer.type,
            sdp: this.normalizeSdp(offer.sdp),
          });
          // Schedule a follow-up check in case the restart offer gets no answer due to packet loss
          if (!this.bgReconnectTimer) {
            this.bgReconnectTimer = setTimeout(() => {
              this.bgReconnectTimer = null;
              if (this.pc === pc && !this.isEnded && (pc.connectionState === 'disconnected' || pc.connectionState === 'failed')) {
                this.triggerIceRestartOrFail(pc, { silent: isBg });
              }
            }, 4000);
          }
          return;
        } catch (e) {
          if (!this.bgReconnectTimer) {
            this.bgReconnectTimer = setTimeout(() => {
              this.bgReconnectTimer = null;
              if (this.pc === pc && !this.isEnded && (pc.connectionState === 'disconnected' || pc.connectionState === 'failed')) {
                this.triggerIceRestartOrFail(pc, { silent: isBg });
              }
            }, 3000);
          }
          return;
        }
      }
      if (isBg) {
        if (!this.bgReconnectTimer) {
          this.bgReconnectTimer = setTimeout(() => {
            this.bgReconnectTimer = null;
            if (this.pc === pc && !this.isEnded && (pc.connectionState === 'disconnected' || pc.connectionState === 'failed')) {
              this.triggerIceRestartOrFail(pc, { silent: true });
            }
          }, 5000);
        }
        return;
      }
      this.reconnecting = false;
      this.errorMsg = this.$t('messenger.callConnectionFailed');
    },
    onCallNetworkOffline() {
      if (this.isEnded || !this.call) return;
      this.localNetworkState = 'offline';
      if (this.pc || this.call?.status === 'active') {
        this.reconnecting = true;
      }
    },
    onCallNetworkOnline() {
      if (this.isEnded || !this.call) return;
      if (this.localNetworkState === 'offline') {
        this.localNetworkState = 'reconnecting';
      }
      if (this.pc && (
        this.pc.connectionState === 'disconnected'
        || this.pc.connectionState === 'failed'
        || this.reconnecting
        || this.errorMsg === this.$t('messenger.callConnectionFailed')
      )) {
        this.retryConnection();
      } else {
        this.onCallVisibilityOrFocus();
      }
    },
    sendLocalNetworkState(state) {
      if (!this.activeUuid || String(this.activeUuid).startsWith('pending-') || this.isEnded) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      const now = Date.now();
      if (this.lastSentNetworkState === state && (now - this.lastNetworkSignalSentAt) < 6000) return;
      if ((now - this.lastNetworkSignalSentAt) < 2500 && state === this.lastSentNetworkState) return;
      this.lastSentNetworkState = state;
      this.lastNetworkSignalSentAt = now;
      sendCallSignal(this.activeUuid, 'network_state', { state }).catch(() => {});
    },
    startNetworkMonitor() {
      this.stopNetworkMonitor();
      if (typeof window === 'undefined') return;
      this.networkMonitorTimer = setInterval(() => {
        this.sampleNetworkQuality();
      }, 3000);
    },
    stopNetworkMonitor() {
      if (this.networkMonitorTimer) {
        clearInterval(this.networkMonitorTimer);
        this.networkMonitorTimer = null;
      }
      if (this.peerNetworkResetTimer) {
        clearTimeout(this.peerNetworkResetTimer);
        this.peerNetworkResetTimer = null;
      }
      this.prevStatsSnapshot = null;
      this.stalledMediaCount = 0;
    },
    async sampleNetworkQuality() {
      const pc = this.pc;
      if (!pc || this.isEnded) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (this.localNetworkState !== 'offline') {
          this.localNetworkState = 'offline';
          this.reconnecting = true;
        }
        return;
      }
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        if (this.localNetworkState !== 'reconnecting') {
          this.localNetworkState = 'reconnecting';
          this.sendLocalNetworkState('reconnecting');
        }
        return;
      }
      if (pc.connectionState !== 'connected' || typeof pc.getStats !== 'function') return;
      try {
        const stats = await pc.getStats();
        let bytesRx = 0;
        let packetsRx = 0;
        let packetsLost = 0;
        let rtt = 0;
        stats.forEach((r) => {
          if (r.type === 'inbound-rtp' && !r.isRemote) {
            bytesRx += Number(r.bytesReceived || 0);
            packetsRx += Number(r.packetsReceived || 0);
            packetsLost += Number(r.packetsLost || 0);
          } else if (r.type === 'candidate-pair' && r.state === 'succeeded' && (r.nominated || r.selected)) {
            if (Number.isFinite(r.currentRoundTripTime)) {
              rtt = Math.max(rtt, Number(r.currentRoundTripTime));
            }
          }
        });
        const prev = this.prevStatsSnapshot;
        this.prevStatsSnapshot = { bytesRx, packetsRx, packetsLost };
        if (!prev) return;
        const dBytes = Math.max(0, bytesRx - prev.bytesRx);
        const dRx = Math.max(0, packetsRx - prev.packetsRx);
        const dLost = Math.max(0, packetsLost - prev.packetsLost);
        const totalPkts = dRx + dLost;
        const lossRatio = totalPkts > 10 ? (dLost / totalPkts) : 0;

        if (dBytes === 0) {
          this.stalledMediaCount += 1;
        } else {
          this.stalledMediaCount = 0;
        }

        const isWeak = rtt > 0.65 || lossRatio > 0.08;
        const nextLocal = isWeak ? 'weak' : 'good';
        if (nextLocal !== this.localNetworkState) {
          this.localNetworkState = nextLocal;
          this.sendLocalNetworkState(nextLocal);
        }
        // If our own link is fine but inbound media has stalled >= 6s, hint peer reconnecting
        if (!isWeak && this.stalledMediaCount >= 2 && this.peerNetworkState === 'good') {
          this.peerNetworkState = 'weak';
        } else if (this.stalledMediaCount === 0 && this.peerNetworkState === 'weak' && !this.peerNetworkResetTimer) {
          this.peerNetworkState = 'good';
        }
      } catch (e) { /* stats optional */ }
    },
    async retryConnection() {
      if (!this.activeUuid || this.isEnded) return;
      this.errorMsg = '';
      this.iceRestartAttempts = 0;
      this.lastIceRestartAt = 0;
      this.reconnecting = true;
      await this.prepareLocalMedia();
      if (this.pc) {
        await this.triggerIceRestartOrFail(this.pc, { silent: false });
      }
    },
    async acquireWakeLock() {
      if (typeof navigator === 'undefined' || !navigator.wakeLock?.request || this.wakeLockSentinel) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      try {
        const sentinel = await navigator.wakeLock.request('screen');
        this.wakeLockSentinel = sentinel;
        sentinel.addEventListener?.('release', () => {
          if (this.wakeLockSentinel === sentinel) this.wakeLockSentinel = null;
        });
      } catch (e) { /* Wake Lock optional */ }
    },
    releaseWakeLock() {
      if (this.wakeLockSentinel) {
        try { this.wakeLockSentinel.release(); } catch (e) { /* noop */ }
        this.wakeLockSentinel = null;
      }
    },
    watchLocalTrackLifecycle(stream) {
      if (!stream) return;
      for (const track of stream.getTracks()) {
        track.addEventListener?.('ended', () => {
          if (!this.activeUuid || this.isEnded || this.ending) return;
          if (this.localStream !== stream) return;
          if (typeof document !== 'undefined' && document.hidden) {
            this.needsTrackRecovery = true;
          } else {
            this.recoverEndedLocalTracks();
          }
        });
      }
    },
    async recoverEndedLocalTracks() {
      if (!this.activeUuid || this.isEnded || this.ending) return;
      const hasLiveAudio = this.localStream?.getAudioTracks()?.some((t) => t.readyState === 'live');
      const wantsVideo = this.call?.type === 'video' && this.videoEnabled;
      const hasLiveVideo = !wantsVideo || this.localStream?.getVideoTracks()?.some((t) => t.readyState === 'live');
      if (hasLiveAudio && hasLiveVideo) {
        this.needsTrackRecovery = false;
        return;
      }
      try {
        const callType = this.call?.type || 'audio';
        const { stream } = await requestCallMediaStream(callType, this.cameraFacing);
        if (!stream || !this.activeUuid || this.isEnded) return;
        const oldStream = this.localStream;
        this.localStream = stream;
        this.needsTrackRecovery = false;
        this.watchLocalTrackLifecycle(stream);
        stream.getAudioTracks().forEach((t) => { t.enabled = !this.muted; });
        stream.getVideoTracks().forEach((t) => { t.enabled = this.videoEnabled; });
        if (this.pc) {
          for (const kind of ['audio', 'video']) {
            const newTrack = stream.getTracks().find((t) => t.kind === kind);
            if (!newTrack) continue;
            const sender = this.pc.getSenders().find((s) => s.track?.kind === kind);
            if (sender && typeof sender.replaceTrack === 'function') {
              await sender.replaceTrack(newTrack).catch(() => {});
            } else {
              this.pc.addTrack(newTrack, stream);
            }
          }
        }
        oldStream?.getTracks().forEach((t) => {
          if (!stream.getTracks().some((n) => n.id === t.id)) {
            try { t.stop(); } catch (e) { /* noop */ }
          }
        });
        this.mediaTick += 1;
        this.$nextTick(() => this.attachVideoStreams());
      } catch (e) { /* permission or device error */ }
    },
    syncMediaSession() {
      if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
      const ms = navigator.mediaSession;
      if (!this.call || this.isEnded) {
        this.clearMediaSession();
        return;
      }
      try {
        if (typeof window !== 'undefined' && typeof window.MediaMetadata === 'function') {
          ms.metadata = new window.MediaMetadata({
            title: this.peerName || 'Zanburak Call',
            artist: this.call?.type === 'video' ? this.$t('messenger.videoCall') : this.$t('messenger.voiceCall'),
            album: 'Zanburak',
          });
        }
        ms.playbackState = 'playing';
      } catch (e) { /* noop */ }
      try { ms.setMicrophoneActive?.(!this.muted); } catch (e) { /* noop */ }
      try { ms.setCameraActive?.(this.call?.type === 'video' && !!this.videoEnabled); } catch (e) { /* noop */ }
      const bind = (action, handler) => {
        try { ms.setActionHandler(action, handler); } catch (e) { /* unsupported action */ }
      };
      bind('togglemicrophone', () => this.toggleMute());
      bind('togglecamera', () => {
        if (this.call?.type === 'video') this.toggleVideo();
      });
      bind('hangup', () => this.handleEnd());
      bind('enterpictureinpicture', () => {
        this.openOsFloatingCallWindow();
      });
    },
    clearMediaSession() {
      if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
      const ms = navigator.mediaSession;
      try { ms.playbackState = 'none'; } catch (e) { /* noop */ }
      for (const action of ['togglemicrophone', 'togglecamera', 'hangup', 'enterpictureinpicture']) {
        try { ms.setActionHandler(action, null); } catch (e) { /* noop */ }
      }
    },
    async openOsFloatingCallWindow() {
      if (typeof window === 'undefined' || !this.call || this.isEnded) return;
      if (this.pipWindow && !this.pipWindow.closed) {
        this.pipWindow.focus?.();
        this.updateOsFloatingCallWindow();
        return;
      }
      // Prefer Document Picture-in-Picture (interactive OS-level floating card above all apps)
      if (window.documentPictureInPicture?.requestWindow) {
        try {
          const isVid = this.call?.type === 'video';
          const pipWin = await window.documentPictureInPicture.requestWindow({
            width: isVid ? 320 : 300,
            height: isVid ? 216 : 92,
          });
          this.pipWindow = pipWin;
          this.osPipActive = true;
          const doc = pipWin.document;
          doc.documentElement.dir = document.documentElement.dir || 'rtl';
          const style = doc.createElement('style');
          style.textContent = `
            * { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
            body { background: radial-gradient(circle at 25% 20%, rgba(51,144,236,0.38), #0b1320 75%); color: #fff; width: 100vw; height: 100vh; overflow: hidden; display: flex; flex-direction: column; justify-content: space-between; user-select: none; }
            .vid-wrap { position: fixed; inset: 0; z-index: 0; background: #0b1320; display: flex; align-items: center; justify-content: center; }
            video { width: 100%; height: 100%; object-fit: cover; display: block; }
            .avatar-fallback { width: 54px; height: 54px; border-radius: 999px; background: rgba(255,255,255,0.12); border: 1.5px solid rgba(255,255,255,0.28); display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 700; }
            .top { position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 12px; background: linear-gradient(180deg, rgba(0,0,0,0.68), transparent); cursor: pointer; }
            .peer { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1; }
            .dot { width: 8px; height: 8px; border-radius: 999px; background: #34d399; flex-shrink: 0; box-shadow: 0 0 8px #34d399; }
            .meta { min-width: 0; }
            .name { font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .time { font-size: 11px; color: #6ee7b7; font-variant-numeric: tabular-nums; margin-top: 1px; }
            .bar { position: relative; z-index: 2; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 12px; background: linear-gradient(0deg, rgba(0,0,0,0.72), transparent); }
            .audio-shell { position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 12px; height: 100%; cursor: pointer; }
            button { border: 0; border-radius: 999px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; transition: transform 120ms ease, opacity 120ms ease; }
            button:active { transform: scale(0.93); }
            .btn { width: 34px; height: 34px; background: rgba(255,255,255,0.16); color: #fff; backdrop-filter: blur(12px); }
            .btn.active { background: #fff; color: #0f172a; }
            .btn-end { width: 34px; height: 34px; background: #ef4444; color: #fff; }
            .btn-back { padding: 0 10px; height: 30px; background: rgba(255,255,255,0.18); color: #fff; font-size: 11px; font-weight: 600; gap: 4px; }
          `;
          doc.head.appendChild(style);

          const returnToCall = () => {
            try { window.focus(); } catch (e) { /* noop */ }
            this.osPipActive = false;
            this.messengerStore.setCallMinimized(false);
            this.closeOsFloatingCallWindow();
          };

          const root = doc.body;
          if (isVid) {
            const vidWrap = doc.createElement('div');
            vidWrap.className = 'vid-wrap';
            const vEl = doc.createElement('video');
            vEl.autoplay = true;
            vEl.playsInline = true;
            vEl.muted = true;
            const av = doc.createElement('div');
            av.className = 'avatar-fallback';
            av.textContent = (this.peerName || '?').slice(0, 2);
            vidWrap.appendChild(vEl);
            vidWrap.appendChild(av);
            root.appendChild(vidWrap);

            const top = doc.createElement('div');
            top.className = 'top';
            top.onclick = returnToCall;
            const peerDiv = doc.createElement('div');
            peerDiv.className = 'peer';
            peerDiv.innerHTML = `<span class="dot"></span><div class="meta"><div class="name"></div><div class="time"></div></div>`;
            const backBtn = doc.createElement('button');
            backBtn.className = 'btn-back';
            backBtn.innerHTML = this.solarSvgMarkup('fullScreenBold', 14);
            backBtn.title = this.$t('messenger.callFullscreen');
            backBtn.onclick = (ev) => { ev.stopPropagation(); returnToCall(); };
            top.appendChild(peerDiv);
            top.appendChild(backBtn);
            root.appendChild(top);

            const bar = doc.createElement('div');
            bar.className = 'bar';
            const muteBtn = doc.createElement('button');
            muteBtn.className = 'btn';
            muteBtn.onclick = () => this.toggleMute();
            const camBtn = doc.createElement('button');
            camBtn.className = 'btn';
            camBtn.onclick = () => this.toggleVideo();
            const endBtn = doc.createElement('button');
            endBtn.className = 'btn-end';
            endBtn.innerHTML = this.solarSvgMarkup('endCallBold', 16);
            endBtn.onclick = () => this.handleEnd();
            bar.appendChild(muteBtn);
            bar.appendChild(camBtn);
            bar.appendChild(endBtn);
            root.appendChild(bar);

            this.pipDom = {
              isVid: true,
              video: vEl,
              avatar: av,
              nameEl: peerDiv.querySelector('.name'),
              timeEl: peerDiv.querySelector('.time'),
              muteBtn,
              camBtn,
            };
          } else {
            const shell = doc.createElement('div');
            shell.className = 'audio-shell';
            shell.onclick = returnToCall;
            const peerDiv = doc.createElement('div');
            peerDiv.className = 'peer';
            peerDiv.innerHTML = `<span class="dot"></span><div class="meta"><div class="name"></div><div class="time"></div></div>`;
            const ctrls = doc.createElement('div');
            ctrls.style.cssText = 'display:flex;align-items:center;gap:6px;';
            ctrls.onclick = (ev) => ev.stopPropagation();
            const backBtn = doc.createElement('button');
            backBtn.className = 'btn';
            backBtn.innerHTML = this.solarSvgMarkup('fullScreenBold', 14);
            backBtn.title = this.$t('messenger.callFullscreen');
            backBtn.onclick = () => returnToCall();
            const muteBtn = doc.createElement('button');
            muteBtn.className = 'btn';
            muteBtn.onclick = () => this.toggleMute();
            const endBtn = doc.createElement('button');
            endBtn.className = 'btn-end';
            endBtn.innerHTML = this.solarSvgMarkup('endCallBold', 16);
            endBtn.onclick = () => this.handleEnd();
            ctrls.appendChild(backBtn);
            ctrls.appendChild(muteBtn);
            ctrls.appendChild(endBtn);
            shell.appendChild(peerDiv);
            shell.appendChild(ctrls);
            root.appendChild(shell);

            this.pipDom = {
              isVid: false,
              nameEl: peerDiv.querySelector('.name'),
              timeEl: peerDiv.querySelector('.time'),
              muteBtn,
            };
          }

          pipWin.addEventListener('pagehide', () => {
            if (this.pipWindow === pipWin) {
              this.pipWindow = null;
              this.pipDom = null;
              this.osPipActive = false;
              if (this.call && !this.isEnded) {
                this.messengerStore.setCallMinimized(false);
              }
            }
          });
          this.updateOsFloatingCallWindow();
          return;
        } catch (e) {
          this.osPipActive = false;
          /* fall back to standard Video PiP */
        }
      }

      // Standard Video PiP fallback (Safari / Firefox / older Chromium / non-Document-PiP)
      const videoEl = this.$refs.mainVideo || this.$refs.minimizedVideo;
      if (videoEl && this.hasRemoteVideo && typeof videoEl.requestPictureInPicture === 'function' && videoEl.readyState >= 1) {
        try {
          const onLeave = () => {
            this.osPipActive = false;
            if (this.call && !this.isEnded) {
              this.messengerStore.setCallMinimized(false);
            }
          };
          videoEl.addEventListener('leavepictureinpicture', onLeave, { once: true });
          await videoEl.requestPictureInPicture();
          this.osPipActive = true;
          return;
        } catch (e) {
          this.osPipActive = false;
          /* try canvas fallback */
        }
      }

      // Canvas-backed Video PiP fallback for audio calls or when remote camera is off
      if (typeof document !== 'undefined' && document.pictureInPictureEnabled) {
        try {
          if (!this.pipFallbackCanvas) {
            const canvas = document.createElement('canvas');
            canvas.width = 320;
            canvas.height = 140;
            this.pipFallbackCanvas = canvas;
          }
          this.drawPipFallbackCanvas();
          if (!this.pipFallbackTimer) {
            this.pipFallbackTimer = setInterval(() => this.drawPipFallbackCanvas(), 1000);
          }
          if (!this.pipFallbackVideo) {
            const v = document.createElement('video');
            v.muted = true;
            v.playsInline = true;
            v.autoplay = true;
            v.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:2px;height:2px;opacity:0;pointer-events:none;';
            v.srcObject = this.pipFallbackCanvas.captureStream(2);
            document.body.appendChild(v);
            v.addEventListener('leavepictureinpicture', () => {
              this.osPipActive = false;
              if (this.call && !this.isEnded) {
                this.messengerStore.setCallMinimized(false);
              }
              this.cleanupPipFallback();
            });
            this.pipFallbackVideo = v;
          }
          await this.pipFallbackVideo.play();
          await this.pipFallbackVideo.requestPictureInPicture();
          this.osPipActive = true;
        } catch (e) {
          this.osPipActive = false;
          this.cleanupPipFallback();
        }
      }
    },
    drawPipFallbackCanvas() {
      const c = this.pipFallbackCanvas;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
      grad.addColorStop(0, '#12263f');
      grad.addColorStop(1, '#0b1320');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(28, 56, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
      ctx.fillText((this.peerName || 'Call').slice(0, 22), 46, 62);
      ctx.fillStyle = '#6ee7b7';
      ctx.font = '600 15px system-ui, -apple-system, sans-serif';
      ctx.fillText(this.statusText || '', 46, 92);
    },
    cleanupPipFallback() {
      if (this.pipFallbackTimer) {
        clearInterval(this.pipFallbackTimer);
        this.pipFallbackTimer = null;
      }
      if (this.pipFallbackVideo) {
        try {
          this.pipFallbackVideo.srcObject?.getTracks?.().forEach((t) => t.stop());
          this.pipFallbackVideo.remove();
        } catch (e) { /* noop */ }
        this.pipFallbackVideo = null;
      }
      this.pipFallbackCanvas = null;
    },
    startBackgroundKeepalive() {
      if (typeof window === 'undefined' || this.bgKeepaliveCtx) return;
      if (this.isMobileOrTablet && this.call?.type === 'audio' && !this.speakerEnabled) return;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      try {
        const ctx = new Ctx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = 1;
        gain.gain.value = 0.00001;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        this.bgKeepaliveCtx = ctx;
      } catch (e) { /* noop */ }
    },
    stopBackgroundKeepalive() {
      if (this.bgKeepaliveCtx) {
        try { this.bgKeepaliveCtx.close().catch(() => {}); } catch (e) { /* noop */ }
        this.bgKeepaliveCtx = null;
      }
    },
    solarSvgMarkup(name, size = 16) {
      const els = solarChatIconElements(name) || [];
      const inner = els.map((el) => {
        const attrs = Object.entries(el.attrs || {})
          .map(([k, v]) => `${k}="${String(v).replace(/"/g, '&quot;')}"`)
          .join(' ');
        return `<${el.tag} ${attrs} />`;
      }).join('');
      return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
    },
    updateOsFloatingCallWindow() {
      const dom = this.pipDom;
      if (!dom || !this.pipWindow || this.pipWindow.closed) return;
      if (dom.nameEl) dom.nameEl.textContent = this.peerName;
      if (dom.timeEl) dom.timeEl.textContent = this.statusText;
      if (dom.muteBtn) {
        dom.muteBtn.className = this.muted ? 'btn active' : 'btn';
        dom.muteBtn.innerHTML = this.solarSvgMarkup(this.muted ? 'micOffBold' : 'micBold', 16);
      }
      if (dom.camBtn) {
        dom.camBtn.className = !this.videoEnabled ? 'btn active' : 'btn';
        dom.camBtn.innerHTML = this.solarSvgMarkup(this.videoEnabled ? 'videoBold' : 'videoOffBold', 16);
      }
      if (dom.isVid && dom.video) {
        const showVid = !!(this.remoteStream && this.hasRemoteVideo);
        dom.video.style.display = showVid ? 'block' : 'none';
        if (dom.avatar) dom.avatar.style.display = showVid ? 'none' : 'flex';
        if (showVid && dom.video.srcObject !== this.remoteStream) {
          dom.video.srcObject = this.remoteStream;
          dom.video.play?.().catch(() => {});
        }
      }
    },
    closeOsFloatingCallWindow() {
      this.osPipActive = false;
      if (this.pipWindow) {
        try {
          if (!this.pipWindow.closed) this.pipWindow.close();
        } catch (e) { /* noop */ }
        this.pipWindow = null;
        this.pipDom = null;
      }
      this.cleanupPipFallback();
      if (typeof document !== 'undefined' && document.pictureInPictureElement) {
        try { document.exitPictureInPicture?.().catch(() => {}); } catch (e) { /* noop */ }
      }
    },
    onCallVisibilityOrFocus() {
      if (!this.activeUuid || this.isEnded) return;
      if (typeof document !== 'undefined' && document.hidden) {
        if (!this.pipWindow && !document.pictureInPictureElement && this.isActive && this.supportsOsPip) {
          this.openOsFloatingCallWindow().catch(() => {});
        }
        return;
      }
      this.acquireWakeLock();
      this.syncMediaSession();
      if (this.needsTrackRecovery) {
        this.recoverEndedLocalTracks();
      } else {
        // Also check proactively in case OS stopped a track without firing ended yet
        const anyEnded = this.localStream?.getTracks()?.some((t) => t.readyState === 'ended');
        if (anyEnded) this.recoverEndedLocalTracks();
      }
      // Resume media elements & re-verify track enable states when returning to browser
      this.localStream?.getAudioTracks().forEach((t) => { t.enabled = !this.muted; });
      if (this.call?.type === 'video') {
        this.localStream?.getVideoTracks().forEach((t) => { t.enabled = this.videoEnabled; });
      }
      this.$nextTick(() => this.attachVideoStreams());
      if (this.pc && (this.pc.connectionState === 'disconnected' || this.pc.connectionState === 'failed')) {
        if (typeof navigator === 'undefined' || navigator.onLine !== false) {
          this.iceRestartAttempts = 0;
          this.triggerIceRestartOrFail(this.pc, { silent: false });
        }
      }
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
        if (pc.signalingState !== 'stable') {
          if (this.call?.direction === 'incoming') {
            await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
          } else if (sig.signal_type === 'renegotiate') {
            return;
          }
        }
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
      } else if (sig.signal_type === 'network_state') {
        const st = String(sig.payload?.state || 'good');
        if (['good', 'weak', 'reconnecting', 'offline'].includes(st)) {
          this.peerNetworkState = st;
          if (this.peerNetworkResetTimer) {
            clearTimeout(this.peerNetworkResetTimer);
            this.peerNetworkResetTimer = null;
          }
          if (st !== 'good') {
            this.peerNetworkResetTimer = setTimeout(() => {
              this.peerNetworkResetTimer = null;
              if (this.peerNetworkState === st) this.peerNetworkState = 'good';
            }, 12000);
          }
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
      this.syncMediaSession();
      await this.applyAudioOutputRoute();
    },
    async applyAudioOutputRoute() {
      const useSpeaker = this.call?.type === 'video' || !this.isMobileOrTablet || !!this.speakerEnabled;
      const audioEl = this.$refs.remoteAudio;
      if (audioEl) {
        audioEl.muted = false;
      }
      if (typeof navigator !== 'undefined' && navigator.audioSession) {
        try {
          navigator.audioSession.type = 'play-and-record';
        } catch (e) { /* audioSession optional */ }
      }
      let nativeRouted = false;
      try {
        if (typeof window !== 'undefined') {
          if (typeof window.Android?.setSpeakerphoneOn === 'function') {
            window.Android.setSpeakerphoneOn(useSpeaker);
            nativeRouted = true;
          }
          if (typeof window.Android?.setAudioMode === 'function') {
            window.Android.setAudioMode(useSpeaker ? 'speaker' : 'earpiece');
            nativeRouted = true;
          }
          if (window.webkit?.messageHandlers?.callAudioRoute?.postMessage) {
            window.webkit.messageHandlers.callAudioRoute.postMessage({ speaker: useSpeaker });
            nativeRouted = true;
          }
          if (window.ReactNativeWebView?.postMessage) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'callAudioRoute',
              speaker: useSpeaker,
            }));
            nativeRouted = true;
          }
        }
      } catch (e) { /* native bridge optional */ }

      let sinkRouted = false;
      if (audioEl && typeof audioEl.setSinkId === 'function' && navigator.mediaDevices?.enumerateDevices) {
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const outputs = devices.filter((d) => d.kind === 'audiooutput');
          if (outputs.length) {
            let target = null;
            if (useSpeaker) {
              target = outputs.find((d) => d.deviceId === 'speaker' || /speaker|loudspeaker|speakerphone|بلندگو|اسپیکر/i.test(d.label || ''))
                || outputs.find((d) => d.deviceId !== 'default' && d.deviceId !== 'communications' && !/earpiece|receiver|handset|phone|communications|گوشی/i.test(d.label || ''))
                || outputs.find((d) => d.deviceId === 'default');
            } else {
              target = outputs.find((d) => d.deviceId === 'communications' || /earpiece|receiver|handset|communications|گوشی/i.test(`${d.deviceId} ${d.label || ''}`))
                || null;
              if (target) sinkRouted = true;
            }
            const sinkId = target?.deviceId || 'default';
            const currentSink = audioEl.sinkId || 'default';
            if (currentSink !== sinkId) {
              await audioEl.setSinkId(sinkId);
              if (this.remoteStream) {
                audioEl.play?.().catch(() => {});
              }
            }
          }
        } catch (e) { /* setSinkId may be restricted by browser */ }
      }
      if (audioEl) {
        // When hardware earpiece routing is unavailable in mobile web sandbox, attenuate volume to mimic earpiece vs loudspeaker.
        audioEl.volume = (useSpeaker || nativeRouted || sinkRouted) ? 1 : 0.28;
      }
    },
    startVoiceLevelMonitor() {
      if (typeof window === 'undefined') return;
      // On mobile earpiece mode, avoid opening AudioContext on remoteStream so Android keeps MODE_IN_COMMUNICATION earpiece routing.
      const stream = (this.isMobileOrTablet && this.call?.type === 'audio' && !this.speakerEnabled)
        ? (this.localStream?.getAudioTracks()?.some((t) => t.readyState === 'live') ? this.localStream : null)
        : (this.remoteStream?.getAudioTracks()?.some((t) => t.readyState === 'live')
          ? this.remoteStream
          : (this.localStream?.getAudioTracks()?.some((t) => t.readyState === 'live') ? this.localStream : null));
      const track = stream?.getAudioTracks()?.[0];
      if (!track || track.id === this.voiceMonitorTrackId) return;
      this.stopVoiceLevelMonitor();
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(new MediaStream([track]));
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.72;
        source.connect(analyser);
        const buf = new Uint8Array(analyser.frequencyBinCount);
        this.voiceMonitorCtx = ctx;
        this.voiceMonitorTrackId = track.id;
        this.voiceMonitorTimer = setInterval(() => {
          if (!this.voiceMonitorCtx || this.isEnded) {
            this.stopVoiceLevelMonitor();
            return;
          }
          analyser.getByteFrequencyData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i += 1) sum += buf[i];
          const avg = sum / (buf.length * 255);
          const next = Math.min(1, Math.max(0.18, Number((0.18 + avg * 2.1).toFixed(3))));
          this.voiceLevel = next;
        }, 70);
      } catch (e) {
        this.stopVoiceLevelMonitor();
      }
    },
    stopVoiceLevelMonitor() {
      if (this.voiceMonitorTimer) {
        clearInterval(this.voiceMonitorTimer);
        this.voiceMonitorTimer = null;
      }
      this.voiceMonitorTrackId = null;
      if (this.voiceMonitorCtx) {
        this.voiceMonitorCtx.close().catch(() => {});
        this.voiceMonitorCtx = null;
      }
      this.voiceLevel = 0.25;
    },
    minimizeCall() {
      const ra = this.$refs.remoteAudio;
      if (ra && this.remoteStream) {
        if (ra.srcObject !== this.remoteStream) {
          ra.srcObject = this.remoteStream;
        }
        ra.muted = false;
        ra.volume = 1;
        ra.play?.().catch(() => {});
      }
      this.messengerStore.setCallMinimized(true);
    },
    dismissActiveKeyboard() {
      if (typeof document === 'undefined') return;
      const el = document.activeElement;
      if (el && el !== document.body && typeof el.blur === 'function') {
        try { el.blur(); } catch (e) { /* noop */ }
      }
      try { window.getSelection?.()?.removeAllRanges?.(); } catch (e) { /* noop */ }
    },
    handleBack() {
      if (!this.call || this.minimized || this.osPipActive) return false;
      if (this.isEnded) {
        this.messengerStore.clearActiveCall();
        return true;
      }
      this.minimizeCall();
      return true;
    },
    onPillPointerDown(e) {
      this.startFloatingDrag('pill', this.$refs.minimizedPill, e);
    },
    onWindowPointerDown(e) {
      if (!this.isWindowedDesktop) return;
      if (e.target?.closest?.('button, a, input, [role="button"]')) return;
      this.startFloatingDrag('window', this.$refs.callWindow, e);
    },
    startFloatingDrag(target, el, e) {
      if (e.button !== undefined && e.button !== 0) return;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      this.dragState = {
        target,
        startX: e.clientX,
        startY: e.clientY,
        origX: rect.left,
        origY: rect.top,
        moved: false,
      };
      this.stopFloatingDragListeners();
      window.addEventListener('pointermove', this.onFloatingDragMove);
      window.addEventListener('pointerup', this.onFloatingDragUp);
      window.addEventListener('pointercancel', this.onFloatingDragUp);
    },
    onFloatingDragMove(e) {
      if (!this.dragState.target) return;
      const dx = e.clientX - this.dragState.startX;
      const dy = e.clientY - this.dragState.startY;
      if (!this.dragState.moved && Math.hypot(dx, dy) < 5) return;
      this.dragState.moved = true;
      const isPill = this.dragState.target === 'pill';
      const el = isPill ? this.$refs.minimizedPill : this.$refs.callWindow;
      const w = el?.offsetWidth || (isPill ? 260 : 400);
      const h = el?.offsetHeight || (isPill ? 52 : 600);
      const pad = 8;
      const maxX = Math.max(pad, window.innerWidth - w - pad);
      const maxY = Math.max(pad, window.innerHeight - h - pad);
      const next = {
        x: Math.min(maxX, Math.max(pad, Math.round(this.dragState.origX + dx))),
        y: Math.min(maxY, Math.max(pad, Math.round(this.dragState.origY + dy))),
      };
      if (isPill) this.minimizedPos = next;
      else this.windowPos = next;
    },
    onFloatingDragUp() {
      const target = this.dragState.target;
      const wasMoved = this.dragState.moved;
      this.dragState.target = null;
      this.dragState.moved = false;
      this.stopFloatingDragListeners();
      if (wasMoved) {
        if (target === 'pill') {
          this.ignoreNextPillClick = true;
          setTimeout(() => { this.ignoreNextPillClick = false; }, 120);
        } else if (target === 'window') {
          this.ignoreNextWindowClick = true;
          setTimeout(() => { this.ignoreNextWindowClick = false; }, 120);
        }
      }
    },
    stopFloatingDragListeners() {
      if (typeof window === 'undefined') return;
      window.removeEventListener('pointermove', this.onFloatingDragMove);
      window.removeEventListener('pointerup', this.onFloatingDragUp);
      window.removeEventListener('pointercancel', this.onFloatingDragUp);
    },
    clampFloatingPos(el, posKey, fallbackW, fallbackH) {
      if (typeof window === 'undefined' || this[posKey].x === null || this[posKey].y === null) return;
      const w = el?.offsetWidth || fallbackW;
      const h = el?.offsetHeight || fallbackH;
      const pad = 8;
      const maxX = Math.max(pad, window.innerWidth - w - pad);
      const maxY = Math.max(pad, window.innerHeight - h - pad);
      this[posKey] = {
        x: Math.min(maxX, Math.max(pad, this[posKey].x)),
        y: Math.min(maxY, Math.max(pad, this[posKey].y)),
      };
    },
    clampMinimizedPos() {
      this.clampFloatingPos(this.$refs.minimizedPill, 'minimizedPos', 260, 52);
    },
    clampWindowPos() {
      this.clampFloatingPos(this.$refs.callWindow, 'windowPos', 400, 600);
    },
    onViewportResize() {
      if (typeof window !== 'undefined') {
        this.isDesktopViewport = window.innerWidth >= 768;
      }
      this.clampMinimizedPos();
      this.clampWindowPos();
      this.updateMainVideoFit();
    },
    onMinimizedPillClick() {
      if (this.ignoreNextPillClick) return;
      this.messengerStore.setCallMinimized(false);
    },
    toggleDesktopFullscreen() {
      this.desktopFullscreen = !this.desktopFullscreen;
    },
    onMainVideoClick() {
      if (this.ignoreNextWindowClick) return;
      this.toggleControlsHidden();
    },
    updateMainVideoFit() {
      const vid = this.$refs.mainVideo;
      if (!vid || !vid.videoWidth || !vid.videoHeight) {
        this.mainVideoContain = false;
        return;
      }
      const box = this.$refs.callWindow || vid;
      const bw = box.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 0);
      const bh = box.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 0);
      if (!bw || !bh) return;
      const vidRatio = vid.videoWidth / vid.videoHeight;
      const boxRatio = bw / bh;
      const distortion = Math.max(vidRatio / boxRatio, boxRatio / vidRatio);
      this.mainVideoContain = distortion > 1.38;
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
      const playOutgoingRingback = (ctx, now) => {
        // Long sustained carrier/mobile-style ringback (dual tone ~1.25s on, 2.25s off)
        const master = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1100, now);
        master.gain.setValueAtTime(0.0001, now);
        master.gain.linearRampToValueAtTime(0.075, now + 0.035);
        master.gain.setValueAtTime(0.075, now + 1.18);
        master.gain.exponentialRampToValueAtTime(0.0001, now + 1.28);
        filter.connect(master);
        master.connect(ctx.destination);

        for (const freq of [425, 450]) {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          osc.connect(filter);
          osc.start(now);
          osc.stop(now + 1.3);
        }
      };

      const playIncomingRingtone = (ctx, now) => {
        // Warm polyphonic mobile/Telegram-style bell chime motif
        const notes = [
          { t: 0.0, f: 659.25, d: 0.24 },  // E5
          { t: 0.14, f: 830.61, d: 0.24 }, // G#5
          { t: 0.28, f: 987.77, d: 0.26 }, // B5
          { t: 0.44, f: 1318.51, d: 0.42 }, // E6
          { t: 0.72, f: 987.77, d: 0.22 }, // B5
          { t: 0.88, f: 1318.51, d: 0.52 }, // E6
        ];
        for (const n of notes) {
          const t0 = now + n.t;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(0.065, t0 + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.d);
          g.connect(ctx.destination);

          const bodyOsc = ctx.createOscillator();
          bodyOsc.type = 'sine';
          bodyOsc.frequency.setValueAtTime(n.f, t0);
          bodyOsc.connect(g);
          bodyOsc.start(t0);
          bodyOsc.stop(t0 + n.d + 0.02);

          const shimmer = ctx.createOscillator();
          const shimGain = ctx.createGain();
          shimGain.gain.setValueAtTime(0.28, t0);
          shimmer.type = 'triangle';
          shimmer.frequency.setValueAtTime(n.f * 2, t0);
          shimmer.connect(shimGain);
          shimGain.connect(g);
          shimmer.start(t0);
          shimmer.stop(t0 + n.d + 0.02);
        }
        try { navigator.vibrate?.([280, 180, 280]); } catch (e) { /* noop */ }
      };

      const playPhrase = () => {
        try {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!this.audioCtx) this.audioCtx = new Ctx();
          const ctx = this.audioCtx;
          const trigger = () => {
            if (!this.audioCtx || this.audioCtx !== ctx || this.isEnded || !this.isRinging) return;
            const now = ctx.currentTime;
            if (kind === 'incoming') playIncomingRingtone(ctx, now);
            else playOutgoingRingback(ctx, now);
          };
          if (ctx.state === 'suspended') {
            ctx.resume().then(trigger).catch(() => {});
          } else {
            trigger();
          }
        } catch (e) { /* autoplay policy */ }
      };
      playPhrase();
      this.toneTimer = setInterval(playPhrase, kind === 'incoming' ? 2800 : 3500);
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
      this.stopVoiceLevelMonitor();
      this.stopBackgroundKeepalive();
      this.clearMediaSession();
      this.closeOsFloatingCallWindow();
      clearPrimedCallMedia();
      this.stopPermissionWatchers();
      this.mediaPermissionError = false;
      this.permissionBrowserBlocked = false;
      this.needsTrackRecovery = false;
      if (this.iceDisconnectTimer) {
        clearTimeout(this.iceDisconnectTimer);
        this.iceDisconnectTimer = null;
      }
      if (this.bgReconnectTimer) {
        clearTimeout(this.bgReconnectTimer);
        this.bgReconnectTimer = null;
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
      this.iceRestartAttempts = 0;
      this.lastIceRestartAt = 0;
      this.reconnecting = false;
      this.localNetworkState = 'good';
      this.peerNetworkState = 'good';
      this.lastSentNetworkState = 'good';
      this.lastNetworkSignalSentAt = 0;
      this.stopNetworkMonitor();
      this.releaseWakeLock();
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
      if (this.$refs.minimizedVideo) {
        const mv = this.$refs.minimizedVideo;
        if (mv.srcObject !== (this.remoteStream || null)) {
          mv.srcObject = this.remoteStream || null;
        }
        mv.muted = true;
        if (this.remoteStream && this.minimized && this.call?.type === 'video' && this.hasRemoteVideo) {
          mv.play?.().catch(() => {});
        }
      }
      if (this.$refs.remoteAudio) {
        const ra = this.$refs.remoteAudio;
        const streamChanged = ra.srcObject !== (this.remoteStream || null);
        if (streamChanged) {
          ra.srcObject = this.remoteStream || null;
        }
        if (this.remoteStream) {
          ra.muted = false;
          ra.volume = 1;
          if (streamChanged || ra.paused) {
            ra.play?.().catch(() => {});
          }
          if (streamChanged) {
            this.applyAudioOutputRoute();
          }
        }
      }
      if (!this.showMainVideo && !this.isEnded) {
        this.startVoiceLevelMonitor();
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
      this.stopFloatingDragListeners();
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
      this.windowPos = { x: null, y: null };
      this.desktopFullscreen = false;
      this.mainVideoContain = false;
      this.ignoreNextPillClick = false;
      this.ignoreNextWindowClick = false;
    },
  },
};
</script>

<style scoped>
.call-aurora-bg {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  background: radial-gradient(circle at 50% 28%, rgba(var(--tg-blue-rgb, 51, 144, 236), 0.22) 0%, #0a121e 58%, #060b12 100%);
}

.call-aurora-orb {
  position: absolute;
  border-radius: 9999px;
  filter: blur(72px);
  opacity: 0.65;
  will-change: transform, opacity;
  transition: opacity 0.6s ease, background 0.6s ease;
}

.call-aurora-orb--primary {
  width: min(76vw, 440px);
  height: min(76vw, 440px);
  top: -10%;
  left: -8%;
  background: radial-gradient(circle, rgba(var(--tg-blue-rgb, 51, 144, 236), 0.52) 0%, transparent 72%);
  animation: call-aurora-float-a 12s ease-in-out infinite alternate;
}

.call-aurora-orb--secondary {
  width: min(72vw, 420px);
  height: min(72vw, 420px);
  bottom: -8%;
  right: -10%;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--tg-accent, #3390ec) 68%, #7c3aed) 0%,
    transparent 74%
  );
  opacity: 0.48;
  animation: call-aurora-float-b 15s ease-in-out infinite alternate;
}

.call-aurora-orb--glow {
  width: min(64vw, 340px);
  height: min(64vw, 340px);
  top: 38%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--tg-accent, #3390ec) 52%, #10b981) 0%,
    transparent 70%
  );
  opacity: 0.28;
  animation: call-aurora-float-c 9s ease-in-out infinite alternate;
}

.call-aurora-bg.is-active .call-aurora-orb--glow {
  opacity: 0.42;
}

.call-aurora-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 50% 45%, transparent 38%, rgba(4, 7, 13, 0.58) 100%);
}

@keyframes call-aurora-float-a {
  0% { transform: translate(0, 0) scale(1); }
  100% { transform: translate(14%, 10%) scale(1.14); }
}

@keyframes call-aurora-float-b {
  0% { transform: translate(0, 0) scale(1.05); }
  100% { transform: translate(-14%, -12%) scale(0.92); }
}

@keyframes call-aurora-float-c {
  0% { transform: translate(-50%, -50%) scale(0.95); }
  100% { transform: translate(-46%, -54%) scale(1.16); }
}

/* Telegram-style frosted glass UI surfaces */
.call-glass-pill {
  background: rgba(18, 26, 38, 0.55);
  backdrop-filter: blur(24px) saturate(170%);
  -webkit-backdrop-filter: blur(24px) saturate(170%);
  border: none;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.42);
}

.call-glass-pip {
  background: rgba(11, 19, 32, 0.72);
  border: none;
  box-shadow: 0 22px 48px rgba(0, 0, 0, 0.56);
}

.call-desktop-window {
  border: none;
  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.58);
}

.call-glass-dock {
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(26px) saturate(165%);
  -webkit-backdrop-filter: blur(26px) saturate(165%);
  border: none;
  box-shadow: 0 16px 44px rgba(0, 0, 0, 0.36);
}

.call-glass-chip {
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(20px) saturate(155%);
  -webkit-backdrop-filter: blur(20px) saturate(155%);
  border: none;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
}

.call-glass-btn {
  background: rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(20px) saturate(160%);
  -webkit-backdrop-filter: blur(20px) saturate(160%);
  border: none;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.22);
}

.call-glass-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

.call-btn-active {
  background: rgba(255, 255, 255, 0.94);
  color: #0f172a;
  border: none;
  box-shadow: 0 10px 26px rgba(255, 255, 255, 0.24);
}

.call-btn-danger {
  background: linear-gradient(180deg, #ff5b69 0%, #e11d48 100%);
  border: none;
  box-shadow: 0 10px 26px rgba(225, 29, 72, 0.42);
}

.call-btn-danger:hover {
  filter: brightness(1.06);
}

.call-btn-accept {
  background: linear-gradient(180deg, #34d399 0%, #059669 100%);
  border: none;
  box-shadow: 0 10px 28px rgba(16, 185, 129, 0.45);
}

/* Organic theme-accent avatar pulse (mirrors hold-to-record voice blobs) */
.call-avatar-stage {
  --call-level: 0.25;
  --call-blob-color: var(--tg-accent, var(--tg-blue, #3390ec));
  width: 148px;
  height: 148px;
}

.call-avatar-frame {
  background: #172333;
  box-shadow:
    0 18px 46px rgba(0, 0, 0, 0.55),
    0 0 0 3px rgba(255, 255, 255, 0.2),
    0 0 28px rgba(var(--tg-blue-rgb, 51, 144, 236), 0.32);
}

.call-avatar-waves {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 1;
  transition: transform 0.09s linear;
  will-change: transform;
}

.call-avatar-blob {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 126px;
  height: 126px;
  margin: -63px 0 0 -63px;
  border-radius: 42% 58% 48% 52% / 48% 42% 58% 52%;
  background: var(--call-blob-color);
  pointer-events: none;
  opacity: 0.22;
  will-change: transform, opacity, border-radius;
}

@media (min-width: 640px) {
  .call-avatar-stage {
    width: 164px;
    height: 164px;
  }
  .call-avatar-blob {
    width: 142px;
    height: 142px;
    margin: -71px 0 0 -71px;
  }
}

.call-avatar-blob--a {
  background: color-mix(in srgb, var(--call-blob-color) 86%, #ffffff);
  animation: call-blob-a 1.45s ease-in-out -0.2s infinite alternate;
}

.call-avatar-blob--b {
  background: color-mix(in srgb, var(--call-blob-color) 74%, var(--tg-blue-hover, #64d2ff));
  animation: call-blob-b 1.7s ease-in-out -0.6s infinite alternate;
}

.call-avatar-blob--c {
  background: color-mix(in srgb, var(--call-blob-color) 84%, var(--tg-blue-active, #1d4ed8));
  animation: call-blob-c 1.35s ease-in-out -0.9s infinite alternate;
}

.call-avatar-blob--d {
  background: color-mix(in srgb, var(--call-blob-color) 66%, var(--tg-blue-out-fg-dark, #93c5fd));
  animation: call-blob-d 1.9s ease-in-out -0.35s infinite alternate;
}

.call-avatar-blob--e {
  background: color-mix(in srgb, var(--call-blob-color) 76%, var(--tg-blue-dark, #38bdf8));
  animation: call-blob-e 1.55s ease-in-out -0.75s infinite alternate;
}

.call-avatar-ring-pulse {
  position: absolute;
  inset: -6px;
  border-radius: 9999px;
  border: 2px solid rgba(var(--tg-blue-rgb, 51, 144, 236), 0.45);
  animation: call-halo-pulse 1.9s cubic-bezier(0.22, 0, 0.36, 1) infinite;
  pointer-events: none;
  z-index: 0;
}

@keyframes call-blob-a {
  0% {
    opacity: 0.24;
    border-radius: 34% 66% 58% 42% / 62% 36% 64% 38%;
    transform: translate(-2px, 0px) scale(1.06, 1.14) rotate(-14deg);
  }
  100% {
    opacity: 0.14;
    border-radius: 64% 36% 42% 58% / 38% 64% 36% 62%;
    transform: translate(-8px, -5px) scale(1.36, 1.14) rotate(26deg);
  }
}

@keyframes call-blob-b {
  0% {
    opacity: 0.14;
    border-radius: 66% 34% 40% 60% / 44% 60% 40% 56%;
    transform: translate(8px, 5px) scale(1.14, 1.38) rotate(36deg);
  }
  100% {
    opacity: 0.24;
    border-radius: 36% 64% 58% 42% / 60% 34% 66% 40%;
    transform: translate(2px, 0px) scale(1.1, 1.06) rotate(-18deg);
  }
}

@keyframes call-blob-c {
  0% {
    opacity: 0.22;
    border-radius: 42% 58% 32% 68% / 68% 38% 62% 32%;
    transform: translate(2px, -2px) scale(1.04, 1.16) rotate(-30deg);
  }
  100% {
    opacity: 0.12;
    border-radius: 68% 32% 58% 42% / 34% 66% 34% 66%;
    transform: translate(7px, -8px) scale(1.32, 1.16) rotate(18deg);
  }
}

@keyframes call-blob-d {
  0% {
    opacity: 0.13;
    border-radius: 56% 44% 68% 32% / 36% 64% 42% 58%;
    transform: translate(-7px, 7px) scale(1.16, 1.34) rotate(48deg);
  }
  100% {
    opacity: 0.22;
    border-radius: 34% 66% 40% 60% / 64% 36% 60% 40%;
    transform: translate(-2px, 2px) scale(1.12, 1.05) rotate(-12deg);
  }
}

@keyframes call-blob-e {
  0% {
    opacity: 0.2;
    border-radius: 62% 38% 34% 66% / 46% 54% 66% 34%;
    transform: translate(3px, 5px) scale(1.24, 1.1) rotate(-22deg);
  }
  100% {
    opacity: 0.12;
    border-radius: 40% 60% 62% 38% / 58% 42% 38% 62%;
    transform: translate(-5px, -4px) scale(1.08, 1.28) rotate(24deg);
  }
}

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
  background: rgba(18, 26, 38, 0.62);
  backdrop-filter: blur(28px) saturate(175%);
  -webkit-backdrop-filter: blur(28px) saturate(175%);
  border: none;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.48);
}

.call-notice-enter-active,
.call-notice-leave-active {
  transition: opacity 0.24s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}
.call-notice-enter-from,
.call-notice-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.96);
}
</style>

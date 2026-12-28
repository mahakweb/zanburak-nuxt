<template>
  <div class="qr-page flex-1 min-h-0 flex flex-col items-center justify-center px-5 py-6 relative overflow-y-auto custom-scrollbar">
    <!-- Empty username prompt -->
    <div v-if="!cleanUsername" class="qr-empty-card relative z-10 w-full max-w-[300px] rounded-[26px] bg-white dark:bg-[#17212b] p-6 text-center shadow-xl">
      <div class="mx-auto w-14 h-14 rounded-full bg-[rgba(var(--tg-blue-rgb),0.12)] flex items-center justify-center mb-3">
        <SolarIcon name="qrCode" class="w-7 h-7 text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)]" />
      </div>
      <p class="text-[14px] font-semibold text-gray-800 dark:text-gray-100 leading-relaxed">
        {{ $t('messenger.qrSetUsernameHint') }}
      </p>
      <button
        type="button"
        class="mt-4 w-full py-2.5 rounded-2xl bg-[var(--tg-blue)] hover:bg-[var(--tg-blue-hover)] text-[var(--tg-on-accent,#fff)] text-[14px] font-semibold transition active:scale-[.98]"
        @click="$emit('edit-profile')"
      >
        {{ $t('messenger.editProfile') }}
      </button>
    </div>

    <!-- Telegram-style floating-avatar + white rounded QR card + Share & Copy buttons -->
    <div v-else class="relative z-10 w-full max-w-[300px] flex flex-col items-center pt-9">
      <div class="qr-card relative w-full rounded-[28px] bg-white pt-12 pb-6 px-6 shadow-[0_12px_32px_rgba(15,23,42,0.1)] border border-black/[0.04] flex flex-col items-center">
        <!-- Half-outside, half-inside profile avatar / initials -->
        <div class="qr-avatar-float absolute -top-9 left-1/2 -translate-x-1/2 rounded-full p-1 bg-white shadow-md">
          <MessengerAvatar :user="userInfo" size="lg" class="!w-16 !h-16 [&_.font-bold]:!text-xl" />
        </div>

        <!-- Theme-colored rounded QR code with center circular favicon -->
        <div class="qr-matrix-box relative w-full aspect-square max-w-[232px] p-2 rounded-[22px] bg-white">
          <svg
            v-if="qrModel"
            :viewBox="`0 0 ${qrModel.vb} ${qrModel.vb}`"
            class="w-full h-full block"
            role="img"
            :aria-label="formattedHandle"
          >
            <!-- Three rounded Telegram-style finder eyes -->
            <g v-for="(eye, idx) in qrModel.eyes" :key="'eye-' + idx" :fill="qrInkColor">
              <rect :x="eye.x" :y="eye.y" :width="eye.outerSize" :height="eye.outerSize" :rx="eye.outerRx" />
              <rect :x="eye.midX" :y="eye.midY" :width="eye.midSize" :height="eye.midSize" :rx="eye.midRx" fill="#ffffff" />
              <rect :x="eye.inX" :y="eye.inY" :width="eye.inSize" :height="eye.inSize" :rx="eye.inRx" />
            </g>

            <!-- Connected rounded Telegram-style data modules -->
            <path :d="qrModel.dataPath" :fill="qrInkColor" />
          </svg>

          <!-- Centered padded circle holding site favicon -->
          <div class="qr-center-badge" aria-hidden="true">
            <img src="/favicon.svg" alt="Zanburak" class="qr-center-favicon" draggable="false" />
          </div>
        </div>

        <!-- Uppercase @USERNAME inside white card (tap to copy link) -->
        <button
          type="button"
          lang="en"
          dir="ltr"
          class="qr-handle-text mt-4 max-w-full px-2.5 py-0.5 rounded-lg text-[19px] font-extrabold tracking-[0.07em] text-[var(--tg-blue)] hover:bg-[rgba(var(--tg-blue-rgb),0.08)] active:scale-[.98] transition truncate select-all"
          :title="profileUrl"
          @click="copyProfileUrl"
        >
          {{ formattedHandle }}
        </button>
      </div>

      <!-- Compact side-by-side Share & Copy Link buttons -->
      <div class="mt-4 w-full grid grid-cols-2 gap-2.5">
        <button
          type="button"
          class="h-11 px-3 rounded-2xl bg-[var(--tg-blue)] hover:bg-[var(--tg-blue-hover)] active:scale-[.98] disabled:opacity-60 text-[var(--tg-on-accent,#fff)] text-[13.5px] font-bold shadow-[0_8px_20px_rgba(var(--tg-blue-rgb),0.28)] flex items-center justify-center gap-1.5 transition"
          :disabled="sharing"
          @click="shareQrImage"
        >
          <svg v-if="sharing" class="w-4 h-4 animate-spin flex-shrink-0" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" />
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v3a4 4 0 00-4 4H4z" />
          </svg>
          <SolarIcon v-else name="share" class="w-[18px] h-[18px] flex-shrink-0" />
          <span class="truncate">{{ $t('messenger.share') }}</span>
        </button>

        <button
          type="button"
          class="h-11 px-3 rounded-2xl bg-white dark:bg-[#17212b] hover:bg-gray-50 dark:hover:bg-[#1e2c3a] active:scale-[.98] text-gray-800 dark:text-gray-100 border border-black/[0.08] dark:border-white/10 shadow-sm text-[13.5px] font-semibold flex items-center justify-center gap-1.5 transition"
          :title="profileUrl"
          @click="copyProfileUrl"
        >
          <SolarIcon v-if="copied" name="check" class="w-[18px] h-[18px] flex-shrink-0 text-[var(--tg-blue)]" />
          <SolarIcon v-else name="copy" class="w-[18px] h-[18px] flex-shrink-0 text-[#707579] dark:text-[#8b98a5]" />
          <span class="truncate">{{ copied ? $t('messenger.linkCopied') : $t('messenger.copyLink') }}</span>
        </button>
      </div>

      <p v-if="shareFeedback" class="mt-2.5 text-[12px] font-semibold text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] text-center">
        {{ shareFeedback }}
      </p>
    </div>
  </div>
</template>

<script>
import MessengerAvatar from './MessengerAvatar.vue';
import SolarIcon from './SolarIcon.vue';
import { userProfileUrl, copyText } from './inviteLinks';
import { avatarInitials, firstLetter } from './avatarInitials';
import {
  resolveRenderableAssetUrl,
  isProtectedMessengerAssetUrl,
  resolveProtectedAssetUrl,
  fetchAuthenticatedBlob,
} from '@/crypto/messenger/mediaAuth';
import config from '@/store/config';
import { buildQrGeometry, ensureQrContrastColor } from '@/utils/roundedQr';

const AVATAR_BG_PAIRS = [
  ['#ff885e', '#ff516a'],
  ['#ffcd6a', '#ffa85c'],
  ['#a0de7e', '#54cb68'],
  ['#53edd6', '#28c9b7'],
  ['#72d5fd', '#2a9ef1'],
  ['#82b1ff', '#665fff'],
  ['#e0a2f3', '#d669ed'],
];

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function loadImageUrl(url, useCors = true) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (useCors) img.crossOrigin = 'anonymous';
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') await img.decode();
      } catch (e) { /* noop */ }
      resolve(img);
    };
    img.onerror = reject;
    img.src = url;
  });
}

function buildAssetUrlCandidates(rawUrl) {
  const raw = String(rawUrl || '').trim();
  if (!raw) return [];
  if (/^(blob:|data:|https?:\/\/)/i.test(raw)) return [raw];
  const out = [];
  try {
    const apiOrigin = new URL(config.apiBaseUrl, window.location.origin).origin;
    out.push(new URL(raw.startsWith('/') ? raw : `/${raw}`, apiOrigin).toString());
  } catch (e) { /* noop */ }
  try {
    out.push(new URL(raw, window.location.origin).toString());
  } catch (e) { /* noop */ }
  return [...new Set(out)];
}

async function loadImageSafe(rawUrl) {
  if (!rawUrl || typeof window === 'undefined') return null;

  if (isProtectedMessengerAssetUrl(rawUrl)) {
    try {
      const blobUrl = await resolveProtectedAssetUrl(rawUrl);
      if (blobUrl) {
        const img = await loadImageUrl(blobUrl, false);
        return { img, cleanup: () => {} };
      }
    } catch (e) { /* fallback below */ }
  }

  const resolved = resolveRenderableAssetUrl(rawUrl) || rawUrl;
  const candidates = buildAssetUrlCandidates(resolved);

  for (const candidate of candidates) {
    if (String(candidate).startsWith('blob:') || String(candidate).startsWith('data:')) {
      try {
        const img = await loadImageUrl(candidate, false);
        return { img, cleanup: () => {} };
      } catch (e) { /* continue */ }
    }

    try {
      const resp = await fetch(candidate, { mode: 'cors', credentials: 'include' });
      if (resp.ok) {
        const blob = await resp.blob();
        if (blob.size > 0) {
          const objUrl = URL.createObjectURL(blob);
          try {
            const img = await loadImageUrl(objUrl, false);
            return { img, cleanup: () => URL.revokeObjectURL(objUrl) };
          } catch (e) {
            URL.revokeObjectURL(objUrl);
          }
        }
      }
    } catch (e) { /* fallback below */ }

    if (String(candidate).includes('/messenger/')) {
      try {
        const blob = await fetchAuthenticatedBlob(candidate);
        if (blob instanceof Blob && blob.size > 0) {
          const objUrl = URL.createObjectURL(blob);
          try {
            const img = await loadImageUrl(objUrl, false);
            return { img, cleanup: () => URL.revokeObjectURL(objUrl) };
          } catch (e) {
            URL.revokeObjectURL(objUrl);
          }
        }
      } catch (e) { /* fallback below */ }
    }

    try {
      const img = await loadImageUrl(candidate, true);
      return { img, cleanup: () => {} };
    } catch (e) { /* fallback to same-origin proxy */ }

    try {
      const proxyResp = await fetch(`/api/qr-avatar?url=${encodeURIComponent(candidate)}`, {
        credentials: 'same-origin',
      });
      if (proxyResp.ok) {
        const blob = await proxyResp.blob();
        if (blob.size > 0) {
          const objUrl = URL.createObjectURL(blob);
          try {
            const img = await loadImageUrl(objUrl, false);
            return { img, cleanup: () => URL.revokeObjectURL(objUrl) };
          } catch (e) {
            URL.revokeObjectURL(objUrl);
          }
        }
      }
    } catch (e) { /* ignore */ }
  }

  return null;
}

export default {
  name: 'ProfileQrView',
  components: { MessengerAvatar, SolarIcon },
  props: {
    userInfo: { type: Object, default: null },
  },
  emits: ['edit-profile'],
  data() {
    return {
      copied: false,
      copiedTimer: null,
      sharing: false,
      shareFeedback: '',
      shareFeedbackTimer: null,
      themeRevision: 0,
      themeObserver: null,
    };
  },
  computed: {
    cleanUsername() {
      return String(this.userInfo?.username || '').trim().replace(/^@+/, '');
    },
    formattedHandle() {
      return this.cleanUsername ? `@${this.cleanUsername.toUpperCase()}` : '';
    },
    profileUrl() {
      return this.cleanUsername ? userProfileUrl(this.cleanUsername) : '';
    },
    qrModel() {
      return buildQrGeometry(this.profileUrl, 1.2);
    },
    qrInkColor() {
      void this.themeRevision;
      return ensureQrContrastColor(this.readThemeColors().accent);
    },
  },
  mounted() {
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
      this.themeObserver = new MutationObserver(() => {
        this.themeRevision += 1;
      });
      this.themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['style', 'class', 'data-theme'],
      });
    }
  },
  beforeUnmount() {
    if (this.copiedTimer) clearTimeout(this.copiedTimer);
    if (this.shareFeedbackTimer) clearTimeout(this.shareFeedbackTimer);
    if (this.themeObserver) this.themeObserver.disconnect();
  },
  methods: {
    showShareStatus(msg) {
      this.shareFeedback = msg;
      if (this.shareFeedbackTimer) clearTimeout(this.shareFeedbackTimer);
      this.shareFeedbackTimer = setTimeout(() => { this.shareFeedback = ''; }, 2600);
    },
    async copyProfileUrl() {
      if (!this.profileUrl) return;
      const ok = await copyText(this.profileUrl);
      if (!ok) return;
      this.copied = true;
      if (this.copiedTimer) clearTimeout(this.copiedTimer);
      this.copiedTimer = setTimeout(() => { this.copied = false; }, 1600);
    },
    readThemeColors() {
      if (typeof document === 'undefined') {
        return { accent: '#3390ec', rgb: '51, 144, 236', dark: false };
      }
      const root = document.documentElement;
      const cs = getComputedStyle(root);
      return {
        accent: cs.getPropertyValue('--tg-blue')?.trim() || '#3390ec',
        rgb: cs.getPropertyValue('--tg-blue-rgb')?.trim() || '51, 144, 236',
        dark: root.classList.contains('dark'),
      };
    },
    async renderSharePngBlob() {
      const model = this.qrModel;
      if (!model || typeof document === 'undefined') return null;

      const { accent, rgb, dark } = this.readThemeColors();
      const W = 1080;
      const H = 1360;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      // 1. Soft themed background canvas matching Telegram share card
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      if (dark) {
        bgGrad.addColorStop(0, '#0f1824');
        bgGrad.addColorStop(0.55, '#132030');
        bgGrad.addColorStop(1, '#0b121b');
      } else {
        bgGrad.addColorStop(0, `rgba(${rgb}, 0.14)`);
        bgGrad.addColorStop(0.5, '#f6f8fb');
        bgGrad.addColorStop(1, `rgba(${rgb}, 0.22)`);
      }
      if (dark) {
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = `rgba(${rgb}, 0.14)`;
        ctx.beginPath();
        ctx.arc(W * 0.2, H * 0.16, 420, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);
      }

      // 2. White rounded card
      const cardX = 110;
      const cardY = 190;
      const cardW = W - 220;
      const cardH = 1030;
      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
      ctx.shadowBlur = 64;
      ctx.shadowOffsetY = 24;
      drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 68);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();

      // 3. Floating circular profile avatar overlapping top edge of white card
      const avR = 88;
      const avCx = W / 2;
      const avCy = cardY;
      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
      ctx.beginPath();
      ctx.arc(avCx, avCy, avR + 12, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();

      const avatarRaw = this.userInfo?.profile_pic || this.userInfo?.avatar || '';
      const loadedAvatar = avatarRaw && !String(avatarRaw).includes('avatar/default')
        ? await loadImageSafe(avatarRaw)
        : null;

      ctx.save();
      ctx.beginPath();
      ctx.arc(avCx, avCy, avR, 0, Math.PI * 2);
      ctx.clip();
      if (loadedAvatar?.img) {
        const iw = loadedAvatar.img.naturalWidth || loadedAvatar.img.width;
        const ih = loadedAvatar.img.naturalHeight || loadedAvatar.img.height;
        const scale = Math.max((avR * 2) / iw, (avR * 2) / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        ctx.drawImage(loadedAvatar.img, avCx - dw / 2, avCy - dh / 2, dw, dh);
      } else {
        const rawKey = (this.userInfo?.first_name || this.userInfo?.username || 'Z').trim();
        const ch = firstLetter(rawKey) || 'Z';
        const pair = AVATAR_BG_PAIRS[(ch.codePointAt(0) || 0) % AVATAR_BG_PAIRS.length];
        const avGrad = ctx.createLinearGradient(avCx - avR, avCy - avR, avCx + avR, avCy + avR);
        avGrad.addColorStop(0, pair[0]);
        avGrad.addColorStop(1, pair[1]);
        ctx.fillStyle = avGrad;
        ctx.fillRect(avCx - avR, avCy - avR, avR * 2, avR * 2);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 66px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(avatarInitials(this.userInfo), avCx, avCy + 4);
      }
      ctx.restore();
      if (loadedAvatar?.cleanup) loadedAvatar.cleanup();

      // 4. Rounded high-contrast theme-colored QR matrix inside white card
      const qrSize = 700;
      const qrX = (W - qrSize) / 2;
      const qrY = cardY + 138;
      const scale = qrSize / model.vb;
      const qrInk = ensureQrContrastColor(accent);

      ctx.fillStyle = qrInk;
      for (const eye of model.eyes) {
        drawRoundedRectPath(ctx, qrX + eye.x * scale, qrY + eye.y * scale, eye.outerSize * scale, eye.outerSize * scale, eye.outerRx * scale);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        drawRoundedRectPath(ctx, qrX + eye.midX * scale, qrY + eye.midY * scale, eye.midSize * scale, eye.midSize * scale, eye.midRx * scale);
        ctx.fill();
        ctx.fillStyle = qrInk;
        drawRoundedRectPath(ctx, qrX + eye.inX * scale, qrY + eye.inY * scale, eye.inSize * scale, eye.inSize * scale, eye.inRx * scale);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(qrX, qrY);
      ctx.scale(scale, scale);
      ctx.fillStyle = qrInk;
      ctx.fill(new Path2D(model.dataPath));
      ctx.restore();

      // 5. Center circular padded badge + site favicon (strictly inside 25% dot-free cutout)
      const badgeCx = qrX + qrSize / 2;
      const badgeCy = qrY + qrSize / 2;
      const badgeR = qrSize * 0.102;
      ctx.beginPath();
      ctx.arc(badgeCx, badgeCy, badgeR + 6, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(badgeCx, badgeCy, badgeR, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = `rgba(${rgb}, 0.25)`;
      ctx.stroke();

      const favUrl = `${window.location.origin}/favicon.svg`;
      const loadedFav = await loadImageSafe(favUrl);
      if (loadedFav?.img) {
        const iconPad = badgeR * 0.34;
        const iconSize = (badgeR - iconPad) * 2;
        ctx.drawImage(loadedFav.img, badgeCx - iconSize / 2, badgeCy - iconSize / 2, iconSize, iconSize);
        loadedFav.cleanup();
      }

      // 6. Uppercase @USERNAME below QR inside white card
      ctx.fillStyle = accent;
      ctx.font = '800 54px "Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.formattedHandle, W / 2, qrY + qrSize + 92);

      return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    },
    async shareQrImage() {
      if (this.sharing || !this.cleanUsername) return;
      this.sharing = true;
      try {
        const blob = await this.renderSharePngBlob();
        if (!blob) return;
        const filename = `zanburak-qr-${this.cleanUsername}.png`;
        const file = new File([blob], filename, { type: 'image/png' });

        if (typeof navigator !== 'undefined' && navigator.share) {
          const shareData = {
            title: this.formattedHandle,
            text: this.profileUrl,
            files: [file],
          };
          if (!navigator.canShare || navigator.canShare({ files: [file] })) {
            try {
              await navigator.share(shareData);
              return;
            } catch (err) {
              if (err?.name === 'AbortError') return;
            }
          }
          // Retry text/url share if file sharing rejected on desktop browsers
          try {
            await navigator.share({ title: this.formattedHandle, text: this.profileUrl, url: this.profileUrl });
            this.triggerBlobDownload(blob, filename);
            return;
          } catch (err) {
            if (err?.name === 'AbortError') return;
          }
        }

        this.triggerBlobDownload(blob, filename);
        this.showShareStatus(this.$t('messenger.qrSaved'));
      } finally {
        this.sharing = false;
      }
    },
    triggerBlobDownload(blob, filename) {
      if (typeof document === 'undefined') return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    },
  },
};
</script>

<style scoped>
.qr-page {
  min-height: 100%;
}

.qr-handle-text {
  font-family: 'Inter', 'Plus Jakarta Sans', 'SF Pro Display', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  font-variant-numeric: lining-nums;
  unicode-bidi: isolate;
}

.qr-center-badge {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 19%;
  height: 19%;
  transform: translate(-50%, -50%);
  border-radius: 999px;
  background: #ffffff;
  padding: 4px;
  box-shadow:
    0 0 0 2px #ffffff,
    0 2px 8px rgba(15, 23, 42, 0.08),
    inset 0 0 0 1.5px rgba(var(--tg-blue-rgb, 51, 144, 236), 0.22);
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.qr-center-favicon {
  width: 78%;
  height: 78%;
  object-fit: contain;
  display: block;
}
</style>

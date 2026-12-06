<template>
  <svg
    v-if="id === 'greet_monkey'"
    viewBox="0 0 160 160"
    class="greet-svg greet-svg--monkey"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="mk-face" cx="45%" cy="38%" r="60%">
        <stop offset="0%" stop-color="#f7c896" />
        <stop offset="100%" stop-color="#d8965a" />
      </radialGradient>
      <radialGradient id="mk-fur" cx="45%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#8b5a3c" />
        <stop offset="100%" stop-color="#5c3621" />
      </radialGradient>
    </defs>
    <!-- Tree branch & leaves -->
    <path d="M12 34 Q80 20 148 36" fill="none" stroke="#6d4c3d" stroke-width="9" stroke-linecap="round" />
    <path d="M26 28 C18 14 34 10 38 24 Z" fill="#4ade80" />
    <path d="M126 30 C134 14 148 18 138 32 Z" fill="#22c55e" />
    <!-- Swinging monkey -->
    <g class="mk-body">
      <!-- Tail -->
      <path d="M104 108 Q136 106 134 80 Q132 66 120 72" fill="none" stroke="#6b4228" stroke-width="7" stroke-linecap="round" />
      <!-- Arms holding branch -->
      <path d="M52 72 Q42 46 54 32" fill="none" stroke="#6b4228" stroke-width="11" stroke-linecap="round" />
      <path class="mk-wave-arm" d="M106 78 Q128 68 130 50" fill="none" stroke="#6b4228" stroke-width="11" stroke-linecap="round" />
      <circle class="mk-wave-arm" cx="130" cy="48" r="6.5" fill="#eab07a" />
      <!-- Ears -->
      <circle cx="44" cy="76" r="14" fill="url(#mk-fur)" />
      <circle cx="44" cy="76" r="8" fill="#eab07a" />
      <circle cx="116" cy="76" r="14" fill="url(#mk-fur)" />
      <circle cx="116" cy="76" r="8" fill="#eab07a" />
      <!-- Head -->
      <circle cx="80" cy="78" r="34" fill="url(#mk-fur)" />
      <!-- Face mask -->
      <ellipse cx="69" cy="74" rx="14" ry="15" fill="url(#mk-face)" />
      <ellipse cx="91" cy="74" rx="14" ry="15" fill="url(#mk-face)" />
      <ellipse cx="80" cy="92" rx="24" ry="18" fill="url(#mk-face)" />
      <!-- Eyes -->
      <g class="greet-eyes">
        <circle cx="69" cy="73" r="5" fill="#1e1b18" />
        <circle cx="91" cy="73" r="5" fill="#1e1b18" />
        <circle cx="70.8" cy="71.2" r="1.8" fill="#fff" />
        <circle cx="92.8" cy="71.2" r="1.8" fill="#fff" />
      </g>
      <!-- Cheeks & smile -->
      <ellipse cx="59" cy="87" rx="5.5" ry="3.2" fill="#f87171" opacity="0.45" />
      <ellipse cx="101" cy="87" rx="5.5" ry="3.2" fill="#f87171" opacity="0.45" />
      <path d="M68 91 Q80 103 92 91" fill="none" stroke="#4a2816" stroke-width="3.5" stroke-linecap="round" />
      <!-- Torso -->
      <ellipse cx="80" cy="122" rx="22" ry="20" fill="url(#mk-fur)" />
      <ellipse cx="80" cy="123" rx="13" ry="14" fill="url(#mk-face)" opacity="0.85" />
    </g>
  </svg>

  <svg
    v-else-if="id === 'greet_bunny'"
    viewBox="0 0 160 160"
    class="greet-svg greet-svg--bunny"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="bn-fur" cx="45%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="100%" stop-color="#e2e8f0" />
      </radialGradient>
    </defs>
    <g class="bn-body">
      <!-- Ears -->
      <g class="bn-ear-l">
        <ellipse cx="58" cy="40" rx="12" ry="28" transform="rotate(-10 58 40)" fill="url(#bn-fur)" stroke="#cbd5e1" stroke-width="1.5" />
        <ellipse cx="58" cy="42" rx="6" ry="18" transform="rotate(-10 58 42)" fill="#fda4af" />
      </g>
      <g class="bn-ear-r">
        <ellipse cx="102" cy="40" rx="12" ry="28" transform="rotate(10 102 40)" fill="url(#bn-fur)" stroke="#cbd5e1" stroke-width="1.5" />
        <ellipse cx="102" cy="42" rx="6" ry="18" transform="rotate(10 102 42)" fill="#fda4af" />
      </g>
      <!-- Head -->
      <ellipse cx="80" cy="92" rx="40" ry="35" fill="url(#bn-fur)" stroke="#cbd5e1" stroke-width="1.5" />
      <!-- Eyes -->
      <g class="greet-eyes">
        <circle cx="65" cy="87" r="5.2" fill="#1e293b" />
        <circle cx="95" cy="87" r="5.2" fill="#1e293b" />
        <circle cx="67" cy="85" r="2" fill="#fff" />
        <circle cx="97" cy="85" r="2" fill="#fff" />
      </g>
      <!-- Nose & mouth -->
      <ellipse cx="80" cy="97" rx="5" ry="3.6" fill="#fb7185" />
      <path d="M72 103 Q80 110 88 103" fill="none" stroke="#475569" stroke-width="3" stroke-linecap="round" />
      <ellipse cx="54" cy="98" rx="7" ry="4" fill="#fda4af" opacity="0.6" />
      <ellipse cx="106" cy="98" rx="7" ry="4" fill="#fda4af" opacity="0.6" />
      <!-- Waving paw -->
      <g class="bn-paw">
        <ellipse cx="126" cy="112" rx="12" ry="15" transform="rotate(24 126 112)" fill="url(#bn-fur)" stroke="#cbd5e1" stroke-width="1.5" />
        <circle cx="126" cy="113" r="5" fill="#fda4af" opacity="0.7" />
      </g>
    </g>
  </svg>

  <svg
    v-else-if="id === 'greet_party'"
    viewBox="0 0 160 160"
    class="greet-svg greet-svg--party"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="pt-face" cx="42%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#fde047" />
        <stop offset="100%" stop-color="#f59e0b" />
      </radialGradient>
    </defs>
    <!-- Confetti -->
    <g class="pt-confetti">
      <circle cx="28" cy="46" r="4.5" fill="#38bdf8" />
      <rect x="122" y="38" width="8" height="8" rx="2" transform="rotate(25 126 42)" fill="#f43f5e" />
      <circle cx="134" cy="76" r="4" fill="#4ade80" />
      <rect x="24" y="92" width="7" height="7" rx="2" transform="rotate(-20 27 95)" fill="#a855f7" />
    </g>
    <g class="pt-body">
      <!-- Head -->
      <circle cx="80" cy="90" r="40" fill="url(#pt-face)" />
      <!-- Party hat -->
      <polygon points="80,18 54,58 106,58" fill="#3390ec" />
      <path d="M62 46 L98 46 M69 34 L91 34" stroke="#fde047" stroke-width="4" stroke-linecap="round" />
      <circle cx="80" cy="16" r="6" fill="#f43f5e" />
      <!-- Eyes -->
      <g class="greet-eyes">
        <path d="M58 84 Q65 76 72 84" fill="none" stroke="#451a03" stroke-width="3.8" stroke-linecap="round" />
        <circle cx="95" cy="83" r="5" fill="#451a03" />
        <circle cx="97" cy="81" r="1.8" fill="#fff" />
      </g>
      <!-- Smile & cheeks -->
      <ellipse cx="56" cy="96" rx="6.5" ry="3.8" fill="#fb7185" opacity="0.55" />
      <ellipse cx="104" cy="96" rx="6.5" ry="3.8" fill="#fb7185" opacity="0.55" />
      <path d="M64 100 Q80 116 96 100" fill="none" stroke="#451a03" stroke-width="4" stroke-linecap="round" />
    </g>
  </svg>

  <svg
    v-else-if="id === 'greet_heart'"
    viewBox="0 0 160 160"
    class="greet-svg greet-svg--heart"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="ht-grad" cx="40%" cy="32%" r="68%">
        <stop offset="0%" stop-color="#ff6b9d" />
        <stop offset="100%" stop-color="#e11d48" />
      </radialGradient>
    </defs>
    <!-- Floating sparkles -->
    <g class="ht-sparkles">
      <path d="M30 44 L33 36 L36 44 L44 47 L36 50 L33 58 L30 50 L22 47 Z" fill="#fbbf24" />
      <path d="M128 34 L130 28 L132 34 L138 36 L132 38 L130 44 L128 38 L122 36 Z" fill="#f472b6" />
    </g>
    <g class="ht-body">
      <path
        d="M80 132 C80 132 24 98 24 58 C24 38 40 26 57 26 C68 26 76 32 80 40 C84 32 92 26 103 26 C120 26 136 38 136 58 C136 98 80 132 80 132 Z"
        fill="url(#ht-grad)"
      />
      <ellipse cx="52" cy="46" rx="12" ry="6" transform="rotate(-28 52 46)" fill="#fff" opacity="0.32" />
      <g class="greet-eyes">
        <circle cx="64" cy="72" r="5" fill="#3b0718" />
        <circle cx="96" cy="72" r="5" fill="#3b0718" />
        <circle cx="66" cy="70" r="1.9" fill="#fff" />
        <circle cx="98" cy="70" r="1.9" fill="#fff" />
      </g>
      <path d="M70 86 Q80 96 90 86" fill="none" stroke="#3b0718" stroke-width="3.6" stroke-linecap="round" />
    </g>
  </svg>

  <!-- Default: greet_wave (smiling face with waving hand + blinking eyes) -->
  <svg
    v-else
    viewBox="0 0 160 160"
    class="greet-svg greet-svg--wave"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="wv-face" cx="42%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#fde047" />
        <stop offset="100%" stop-color="#f59e0b" />
      </radialGradient>
      <radialGradient id="wv-hand" cx="40%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#fef08a" />
        <stop offset="100%" stop-color="#f59e0b" />
      </radialGradient>
    </defs>
    <!-- Head -->
    <g class="wv-head">
      <circle cx="72" cy="84" r="44" fill="url(#wv-face)" />
      <!-- Eyes (blinking & glancing) -->
      <g class="greet-eyes">
        <circle cx="57" cy="76" r="5.5" fill="#451a03" />
        <circle cx="87" cy="76" r="5.5" fill="#451a03" />
        <circle cx="59" cy="74" r="2" fill="#fff" />
        <circle cx="89" cy="74" r="2" fill="#fff" />
      </g>
      <!-- Cheeks & smile -->
      <ellipse cx="47" cy="89" rx="7" ry="4" fill="#fb7185" opacity="0.52" />
      <ellipse cx="97" cy="89" rx="7" ry="4" fill="#fb7185" opacity="0.52" />
      <path d="M55 94 Q72 111 89 94" fill="none" stroke="#451a03" stroke-width="4.2" stroke-linecap="round" />
    </g>
    <!-- Waving hand + motion arcs -->
    <g class="wv-hand">
      <path d="M138 62 Q146 72 142 84" fill="none" stroke="#3390ec" stroke-width="3" stroke-linecap="round" opacity="0.7" />
      <path d="M106 86 C108 72 118 62 126 66 C134 70 134 86 128 102 C122 114 108 112 104 100 Z" fill="url(#wv-hand)" stroke="#d97706" stroke-width="1.5" />
    </g>
  </svg>
</template>

<script>
export const GREETING_STICKERS = [
  { id: 0, emoji: '👋', stickerId: 'greet_wave' },
  { id: 1, emoji: '🐒', stickerId: 'greet_monkey' },
  { id: 2, emoji: '🐰', stickerId: 'greet_bunny' },
  { id: 3, emoji: '🥳', stickerId: 'greet_party' },
  { id: 4, emoji: '💖', stickerId: 'greet_heart' },
];

export const GREETING_STICKER_IDS = new Set(GREETING_STICKERS.map((g) => g.stickerId));

export function greetingVariantForChat(conversationId) {
  const raw = String(conversationId ?? '0');
  let h = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const idx = Math.abs(h) % GREETING_STICKERS.length;
  return GREETING_STICKERS[idx];
}

export default {
  name: 'GreetingStickerArt',
  props: {
    id: { type: String, default: 'greet_wave' },
  },
};
</script>

<style scoped>
.greet-svg {
  width: 100%;
  height: 100%;
  display: block;
  overflow: visible;
  filter: drop-shadow(0 6px 14px rgba(15, 23, 42, 0.14));
}
.greet-eyes {
  transform-box: fill-box;
  transform-origin: center;
  animation: greet-blink 3.6s ease-in-out infinite;
}
.wv-head {
  transform-box: fill-box;
  transform-origin: center;
  animation: greet-head-bob 2.6s ease-in-out infinite;
}
.wv-hand {
  transform-box: fill-box;
  transform-origin: 15% 85%;
  animation: greet-hand-wave 1.1s ease-in-out infinite;
}
.mk-body {
  transform-box: fill-box;
  transform-origin: 50% 10%;
  animation: greet-monkey-swing 2.8s ease-in-out infinite;
}
.mk-wave-arm {
  transform-box: fill-box;
  transform-origin: 10% 90%;
  animation: greet-hand-wave 1.2s ease-in-out infinite;
}
.bn-body {
  transform-box: fill-box;
  transform-origin: center bottom;
  animation: greet-head-bob 2.4s ease-in-out infinite;
}
.bn-ear-l {
  transform-box: fill-box;
  transform-origin: 50% 90%;
  animation: greet-ear-l 2.4s ease-in-out infinite;
}
.bn-ear-r {
  transform-box: fill-box;
  transform-origin: 50% 90%;
  animation: greet-ear-r 2.4s ease-in-out infinite;
}
.bn-paw {
  transform-box: fill-box;
  transform-origin: 20% 80%;
  animation: greet-hand-wave 1.15s ease-in-out infinite;
}
.pt-body {
  transform-box: fill-box;
  transform-origin: center;
  animation: greet-party-bounce 1.8s ease-in-out infinite;
}
.pt-confetti {
  transform-box: fill-box;
  transform-origin: center;
  animation: greet-twinkle 1.6s ease-in-out infinite;
}
.ht-body {
  transform-box: fill-box;
  transform-origin: center;
  animation: greet-heart-beat 1.5s ease-in-out infinite;
}
.ht-sparkles {
  transform-box: fill-box;
  transform-origin: center;
  animation: greet-twinkle 1.8s ease-in-out infinite;
}

@keyframes greet-blink {
  0%, 44%, 50%, 100% { transform: scaleY(1); }
  47% { transform: scaleY(0.08); }
}
@keyframes greet-head-bob {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-3px) rotate(-2deg); }
}
@keyframes greet-hand-wave {
  0%, 100% { transform: rotate(-10deg); }
  50% { transform: rotate(16deg); }
}
@keyframes greet-monkey-swing {
  0%, 100% { transform: rotate(-4deg); }
  50% { transform: rotate(4deg); }
}
@keyframes greet-ear-l {
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(-7deg); }
}
@keyframes greet-ear-r {
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(7deg); }
}
@keyframes greet-party-bounce {
  0%, 100% { transform: translateY(0) scale(1); }
  50% { transform: translateY(-5px) scale(1.03); }
}
@keyframes greet-heart-beat {
  0%, 100% { transform: scale(1); }
  25% { transform: scale(1.07); }
  45% { transform: scale(0.98); }
  65% { transform: scale(1.05); }
}
@keyframes greet-twinkle {
  0%, 100% { opacity: 0.55; transform: scale(0.94); }
  50% { opacity: 1; transform: scale(1.08); }
}
</style>

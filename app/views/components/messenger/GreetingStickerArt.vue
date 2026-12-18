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
      <path class="mk-tail" d="M100 112 Q134 110 132 84 Q130 70 118 76" fill="none" stroke="#6b4228" stroke-width="7" stroke-linecap="round" />
      <!-- Left arm holding branch -->
      <path d="M56 76 Q44 48 54 32" fill="none" stroke="#6b4228" stroke-width="11" stroke-linecap="round" />
      <circle cx="54" cy="31" r="6" fill="#eab07a" />
      <!-- Right waving arm + hand grouped so they pivot together from the shoulder -->
      <g class="mk-wave-arm">
        <path d="M98 92 Q122 80 128 54" fill="none" stroke="#6b4228" stroke-width="11" stroke-linecap="round" />
        <circle cx="128" cy="52" r="6.8" fill="#eab07a" />
      </g>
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
      <!-- Waving paw connected to body -->
      <g class="bn-paw">
        <path d="M110 114 Q122 114 126 106" fill="none" stroke="url(#bn-fur)" stroke-width="14" stroke-linecap="round" />
        <ellipse cx="126" cy="104" rx="11" ry="13" transform="rotate(18 126 104)" fill="url(#bn-fur)" stroke="#cbd5e1" stroke-width="1.5" />
        <circle cx="126" cy="105" r="4.5" fill="#fda4af" opacity="0.7" />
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

  <svg
    v-else-if="id === 'greet_cat'"
    viewBox="0 0 160 160"
    class="greet-svg greet-svg--cat"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="ct-fur" cx="42%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#fdba74" />
        <stop offset="100%" stop-color="#ea580c" />
      </radialGradient>
    </defs>
    <g class="bn-body">
      <path class="mk-tail" d="M104 122 Q138 118 136 90 Q135 76 124 82" fill="none" stroke="#ea580c" stroke-width="8" stroke-linecap="round" />
      <g class="bn-ear-l">
        <polygon points="44,68 48,30 74,52" fill="url(#ct-fur)" stroke="#c2410c" stroke-width="1.5" stroke-linejoin="round" />
        <polygon points="50,62 52,39 68,53" fill="#fda4af" />
      </g>
      <g class="bn-ear-r">
        <polygon points="116,68 112,30 86,52" fill="url(#ct-fur)" stroke="#c2410c" stroke-width="1.5" stroke-linejoin="round" />
        <polygon points="110,62 108,39 92,53" fill="#fda4af" />
      </g>
      <ellipse cx="80" cy="120" rx="26" ry="22" fill="url(#ct-fur)" />
      <ellipse cx="80" cy="122" rx="15" ry="15" fill="#fff7ed" opacity="0.9" />
      <ellipse cx="80" cy="82" rx="38" ry="33" fill="url(#ct-fur)" />
      <g class="greet-eyes">
        <circle cx="65" cy="79" r="5.2" fill="#1e1b18" />
        <circle cx="95" cy="79" r="5.2" fill="#1e1b18" />
        <circle cx="67" cy="77" r="2" fill="#fff" />
        <circle cx="97" cy="77" r="2" fill="#fff" />
      </g>
      <polygon points="80,87 75,92 85,92" fill="#fb7185" />
      <path d="M72 95 Q76 100 80 95 Q84 100 88 95" fill="none" stroke="#431407" stroke-width="2.6" stroke-linecap="round" />
      <path d="M40 84 L55 86 M40 92 L55 91 M120 84 L105 86 M120 92 L105 91" stroke="#7c2d12" stroke-width="2" stroke-linecap="round" opacity="0.6" />
      <g class="mk-wave-arm">
        <path d="M100 112 Q122 102 128 80" fill="none" stroke="#ea580c" stroke-width="11" stroke-linecap="round" />
        <circle cx="128" cy="78" r="6.5" fill="#fff7ed" />
      </g>
    </g>
  </svg>

  <svg
    v-else-if="id === 'greet_bear'"
    viewBox="0 0 160 160"
    class="greet-svg greet-svg--bear"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="br-fur" cx="42%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#b47b4e" />
        <stop offset="100%" stop-color="#784726" />
      </radialGradient>
    </defs>
    <g class="bn-body">
      <circle cx="48" cy="52" r="15" fill="url(#br-fur)" />
      <circle cx="48" cy="52" r="8.5" fill="#f3cfa8" />
      <circle cx="112" cy="52" r="15" fill="url(#br-fur)" />
      <circle cx="112" cy="52" r="8.5" fill="#f3cfa8" />
      <ellipse cx="80" cy="122" rx="28" ry="22" fill="url(#br-fur)" />
      <ellipse cx="80" cy="124" rx="16" ry="15" fill="#f3cfa8" opacity="0.88" />
      <circle cx="80" cy="84" r="37" fill="url(#br-fur)" />
      <ellipse cx="80" cy="94" rx="17" ry="13" fill="#f3cfa8" />
      <g class="greet-eyes">
        <circle cx="65" cy="77" r="4.8" fill="#1e1b18" />
        <circle cx="95" cy="77" r="4.8" fill="#1e1b18" />
        <circle cx="66.8" cy="75.2" r="1.8" fill="#fff" />
        <circle cx="96.8" cy="75.2" r="1.8" fill="#fff" />
      </g>
      <ellipse cx="80" cy="89" rx="6" ry="4.2" fill="#3e2212" />
      <path d="M72 97 Q80 104 88 97" fill="none" stroke="#3e2212" stroke-width="2.8" stroke-linecap="round" />
      <ellipse cx="56" cy="90" rx="6" ry="3.6" fill="#f87171" opacity="0.45" />
      <ellipse cx="104" cy="90" rx="6" ry="3.6" fill="#f87171" opacity="0.45" />
      <g class="mk-wave-arm">
        <path d="M102 114 Q126 102 130 78" fill="none" stroke="#8c5632" stroke-width="12" stroke-linecap="round" />
        <circle cx="130" cy="76" r="7" fill="#f3cfa8" />
      </g>
    </g>
  </svg>

  <svg
    v-else-if="id === 'greet_rocket'"
    viewBox="0 0 160 160"
    class="greet-svg greet-svg--rocket"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="rk-hull" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#f8fafc" />
        <stop offset="100%" stop-color="#cbd5e1" />
      </linearGradient>
      <radialGradient id="rk-flame" cx="50%" cy="20%" r="75%">
        <stop offset="0%" stop-color="#fef08a" />
        <stop offset="55%" stop-color="#f97316" />
        <stop offset="100%" stop-color="#ef4444" />
      </radialGradient>
    </defs>
    <g class="ht-sparkles">
      <circle cx="28" cy="40" r="3" fill="#fde047" />
      <circle cx="132" cy="46" r="2.6" fill="#38bdf8" />
      <circle cx="34" cy="118" r="2.4" fill="#f472b6" />
      <path d="M126 106 L128 100 L130 106 L136 108 L130 110 L128 116 L126 110 L120 108 Z" fill="#fbbf24" />
    </g>
    <g class="rk-ship">
      <path class="rk-flame-path" d="M68 116 Q80 148 92 116 Z" fill="url(#rk-flame)" />
      <path d="M56 102 L38 118 L54 118 Z" fill="#ef4444" />
      <path d="M104 102 L122 118 L106 118 Z" fill="#ef4444" />
      <path d="M80 20 C100 42 106 76 98 114 L62 114 C54 76 60 42 80 20 Z" fill="url(#rk-hull)" />
      <path d="M80 20 C90 32 95 44 97 54 L63 54 C65 44 70 32 80 20 Z" fill="#ef4444" />
      <circle cx="80" cy="76" r="14" fill="#38bdf8" stroke="#1e293b" stroke-width="3.5" />
      <circle cx="76" cy="72" r="4.5" fill="#fff" opacity="0.7" />
      <rect x="68" y="112" width="24" height="6" rx="3" fill="#475569" />
    </g>
  </svg>

  <svg
    v-else-if="id === 'greet_ghost'"
    viewBox="0 0 160 160"
    class="greet-svg greet-svg--ghost"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="gh-grad" cx="42%" cy="32%" r="70%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="100%" stop-color="#dbeafe" />
      </radialGradient>
    </defs>
    <g class="ht-sparkles">
      <circle cx="30" cy="48" r="3" fill="#93c5fd" />
      <circle cx="130" cy="42" r="3.5" fill="#fde047" />
    </g>
    <g class="gh-body">
      <path
        d="M42 126 L42 74 C42 44 58 28 80 28 C102 28 118 44 118 74 L118 126 C110 132 102 120 94 126 C86 132 74 132 66 126 C58 120 50 132 42 126 Z"
        fill="url(#gh-grad)"
        stroke="#bfdbfe"
        stroke-width="1.5"
      />
      <g class="mk-wave-arm">
        <path d="M114 86 Q132 76 134 58" fill="none" stroke="#eff6ff" stroke-width="11" stroke-linecap="round" />
      </g>
      <path d="M46 86 Q30 92 28 102" fill="none" stroke="#eff6ff" stroke-width="10" stroke-linecap="round" />
      <g class="greet-eyes">
        <ellipse cx="66" cy="74" rx="5.5" ry="7" fill="#1e293b" />
        <ellipse cx="94" cy="74" rx="5.5" ry="7" fill="#1e293b" />
        <circle cx="68" cy="71" r="2" fill="#fff" />
        <circle cx="96" cy="71" r="2" fill="#fff" />
      </g>
      <ellipse cx="55" cy="86" rx="6" ry="3.5" fill="#f472b6" opacity="0.45" />
      <ellipse cx="105" cy="86" rx="6" ry="3.5" fill="#f472b6" opacity="0.45" />
      <path d="M72 90 Q80 99 88 90" fill="none" stroke="#1e293b" stroke-width="3.2" stroke-linecap="round" />
    </g>
  </svg>

  <svg
    v-else-if="id === 'greet_coffee'"
    viewBox="0 0 160 160"
    class="greet-svg greet-svg--coffee"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="cf-cup" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#fef3c7" />
        <stop offset="100%" stop-color="#f59e0b" />
      </linearGradient>
    </defs>
    <g class="cf-steam">
      <path d="M62 48 Q54 34 64 22" fill="none" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round" opacity="0.8" />
      <path d="M80 44 Q72 28 82 16" fill="none" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round" opacity="0.9" />
      <path d="M98 48 Q90 34 100 22" fill="none" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round" opacity="0.8" />
    </g>
    <g class="pt-body">
      <path d="M114 74 C132 74 132 104 114 104" fill="none" stroke="#f59e0b" stroke-width="9" stroke-linecap="round" />
      <path d="M44 62 L116 62 L110 116 C108 128 96 134 80 134 C64 134 52 128 50 116 Z" fill="url(#cf-cup)" />
      <ellipse cx="80" cy="62" rx="36" ry="8" fill="#78350f" />
      <g class="greet-eyes">
        <circle cx="67" cy="92" r="4.5" fill="#451a03" />
        <circle cx="93" cy="92" r="4.5" fill="#451a03" />
        <circle cx="68.5" cy="90.5" r="1.6" fill="#fff" />
        <circle cx="94.5" cy="90.5" r="1.6" fill="#fff" />
      </g>
      <path d="M72 104 Q80 112 88 104" fill="none" stroke="#451a03" stroke-width="3" stroke-linecap="round" />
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
  { id: 5, emoji: '🐱', stickerId: 'greet_cat' },
  { id: 6, emoji: '🐻', stickerId: 'greet_bear' },
  { id: 7, emoji: '🚀', stickerId: 'greet_rocket' },
  { id: 8, emoji: '👻', stickerId: 'greet_ghost' },
  { id: 9, emoji: '☕', stickerId: 'greet_coffee' },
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
  transform-origin: 8% 92%;
  animation: greet-hand-wave 1.15s ease-in-out infinite;
}
.mk-tail {
  transform-box: fill-box;
  transform-origin: 10% 90%;
  animation: greet-tail-sway 2.2s ease-in-out infinite;
}
.rk-ship {
  transform-box: fill-box;
  transform-origin: center;
  animation: greet-rocket-hover 2.1s ease-in-out infinite;
}
.rk-flame-path {
  transform-box: fill-box;
  transform-origin: 50% 0%;
  animation: greet-flame-flicker 0.35s ease-in-out infinite;
}
.gh-body {
  transform-box: fill-box;
  transform-origin: center;
  animation: greet-ghost-float 2.4s ease-in-out infinite;
}
.cf-steam {
  transform-box: fill-box;
  transform-origin: center bottom;
  animation: greet-steam-rise 2.2s ease-in-out infinite;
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
@keyframes greet-tail-sway {
  0%, 100% { transform: rotate(-6deg); }
  50% { transform: rotate(8deg); }
}
@keyframes greet-rocket-hover {
  0%, 100% { transform: translateY(0) rotate(-3deg); }
  50% { transform: translateY(-6px) rotate(3deg); }
}
@keyframes greet-flame-flicker {
  0%, 100% { transform: scaleY(0.92) scaleX(0.96); opacity: 0.9; }
  50% { transform: scaleY(1.14) scaleX(1.04); opacity: 1; }
}
@keyframes greet-ghost-float {
  0%, 100% { transform: translateY(0) rotate(-2deg); }
  50% { transform: translateY(-6px) rotate(2deg); }
}
@keyframes greet-steam-rise {
  0%, 100% { transform: translateY(2px) scaleY(0.94); opacity: 0.6; }
  50% { transform: translateY(-4px) scaleY(1.06); opacity: 1; }
}
</style>

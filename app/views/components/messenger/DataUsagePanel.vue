<template>
  <div class="du-panel pt-2 pb-6">
    <!-- Loading skeleton -->
    <div v-if="loading" class="px-4 py-10 flex flex-col items-center gap-3 text-[#707579] dark:text-[#8b98a5]">
      <div class="w-10 h-10 rounded-full border-2 border-[var(--tg-blue)] border-t-transparent animate-spin" />
      <span class="text-[13px]">{{ $t('messenger.calculatingUsage') }}</span>
    </div>

    <!-- Per-conversation cache detail subview (Storage mode) -->
    <template v-else-if="mode === 'storage' && selectedChat">
      <div class="du-card p-4">
        <div class="flex items-center gap-3 mb-4">
          <MessengerAvatar
            v-if="selectedChat.conversation"
            :user="chatAvatarEntity(selectedChat.conversation)"
            :saved="selectedChat.conversation?.type === 'saved'"
            size="md"
          />
          <div
            v-else
            class="w-11 h-11 rounded-full bg-slate-200 dark:bg-white/10 flex items-center justify-center text-[#707579]"
          >
            <SolarIcon name="file" class="w-5 h-5" />
          </div>
          <div class="flex-1 min-w-0">
            <h3 class="text-[15px] font-bold text-gray-900 dark:text-gray-100 truncate">
              {{ chatTitle(selectedChat) }}
            </h3>
            <p class="text-[12px] text-[#707579] dark:text-[#8b98a5]">
              {{ formatBytes(selectedChat.totalBytes) }} · {{ selectedChat.percent.toFixed(1) }}%
            </p>
          </div>
          <button
            type="button"
            class="px-2.5 py-1.5 rounded-xl text-[12px] font-semibold bg-black/[0.05] dark:bg-white/10 text-gray-700 dark:text-gray-200"
            @click="selectedChat = null"
          >
            {{ $t('messenger.back') }}
          </button>
        </div>

        <div class="space-y-2.5">
          <div
            v-for="cat in categoryRowsForChat(selectedChat)"
            :key="cat.key"
            class="flex items-center gap-3"
          >
            <span class="du-cat-ico" :style="{ backgroundColor: `${cat.color}20`, color: cat.color }">
              <SolarIcon :name="cat.icon" class="w-4 h-4" />
            </span>
            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between text-[13px] mb-1">
                <span class="font-medium text-gray-900 dark:text-gray-100">{{ categoryLabel(cat.key) }}</span>
                <span class="text-[#707579] dark:text-[#8b98a5] tabular-nums">{{ formatBytes(cat.bytes) }}</span>
              </div>
              <div class="h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                <div
                  class="h-full rounded-full transition-all duration-300"
                  :style="{ width: `${cat.percent}%`, backgroundColor: cat.color }"
                />
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          class="mt-4 w-full h-11 rounded-2xl bg-red-500/12 hover:bg-red-500/18 text-red-600 dark:text-red-400 text-[13.5px] font-semibold flex items-center justify-center gap-2 transition active:scale-[0.99] disabled:opacity-50"
          :disabled="clearing"
          @click="clearSelectedChatCache"
        >
          <SolarIcon name="trashBold" class="w-4 h-4" />
          <span>{{ clearing ? $t('messenger.clearingCache') : $t('messenger.clearChatCache') }}</span>
        </button>
      </div>
    </template>

    <!-- STORAGE USAGE MAIN VIEW -->
    <template v-else-if="mode === 'storage' && storage">
      <!-- Donut chart hero card -->
      <div class="du-card p-4">
        <div class="flex flex-col items-center">
          <div class="du-donut-wrap">
            <svg class="du-donut-svg" viewBox="0 0 180 180" aria-hidden="true">
              <circle
                cx="90"
                cy="90"
                r="70"
                fill="none"
                class="du-donut-track"
                stroke-width="22"
              />
              <circle
                v-for="seg in storageDonutSegments"
                :key="seg.key"
                cx="90"
                cy="90"
                r="70"
                fill="none"
                :stroke="seg.color"
                stroke-width="22"
                stroke-linecap="butt"
                :stroke-dasharray="`${seg.dash} ${CIRCUMFERENCE}`"
                :stroke-dashoffset="seg.offset"
                class="du-donut-arc"
              />
            </svg>
            <div class="du-donut-center">
              <div class="text-[19px] font-extrabold text-gray-900 dark:text-gray-100 tabular-nums leading-tight">
                {{ formatBytes(storage.totalBytes) }}
              </div>
              <div class="text-[11px] text-[#707579] dark:text-[#8b98a5] mt-1 leading-snug">
                {{ storage.quotaPercent > 0 ? `${storage.quotaPercent.toFixed(2)}% ${$t('messenger.ofDeviceQuota')}` : $t('messenger.cachedInBrowser') }}
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-center gap-1.5 mt-4">
            <span
              v-for="cat in storageCategoryRows"
              :key="cat.key"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium bg-black/[0.045] dark:bg-white/[0.07] text-gray-700 dark:text-gray-200 border border-black/[0.04] dark:border-white/[0.06]"
            >
              <span class="w-2 h-2 rounded-full shrink-0" :style="{ backgroundColor: cat.color }" />
              <span>{{ categoryLabel(cat.key) }}</span>
              <span class="opacity-70 tabular-nums">{{ cat.percent.toFixed(0) }}%</span>
            </span>
          </div>
        </div>

        <p class="mt-3.5 text-[12px] leading-5 text-center text-[#707579] dark:text-[#8b98a5]">
          {{ $t('messenger.storageUsageHint') }}
        </p>

        <button
          type="button"
          class="mt-3.5 w-full h-11 rounded-xl bg-[var(--tg-blue)] hover:bg-[var(--tg-blue-hover)] text-[var(--tg-on-accent,#fff)] text-[13.5px] font-semibold flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.99] disabled:opacity-45"
          :disabled="clearing || !selectedClearBytes"
          @click="clearSelectedCategoriesCache"
        >
          <SolarIcon name="trashBold" class="w-4 h-4" />
          <span>
            {{
              clearing
                ? $t('messenger.clearingCache')
                : (selectedClearBytes
                    ? `${$t('messenger.clearCache')} (${formatBytes(selectedClearBytes)})`
                    : $t('messenger.cacheEmpty'))
            }}
          </span>
        </button>
      </div>

      <!-- Media type breakdown (with toggleable checkboxes for selective clear) -->
      <p class="du-section-title">{{ $t('messenger.storageByType') }}</p>
      <div class="du-card">
        <button
          v-for="(cat, idx) in storageCategoryRows"
          :key="cat.key"
          type="button"
          :class="['w-full flex items-center gap-3 px-3.5 py-2.5 text-start hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition', idx < storageCategoryRows.length - 1 ? 'border-b border-black/[0.06] dark:border-white/[0.06]' : '']"
          @click="toggleClearCategory(cat.key)"
        >
          <span
            class="w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition"
            :class="selectedClearCats[cat.key]
              ? 'bg-[var(--tg-blue)] border-[var(--tg-blue)] text-white'
              : 'border-gray-300 dark:border-white/20'"
          >
            <SolarIcon v-if="selectedClearCats[cat.key]" name="checkBold" class="w-3.5 h-3.5" />
          </span>
          <span class="du-cat-ico" :style="{ backgroundColor: `${cat.color}20`, color: cat.color }">
            <SolarIcon :name="cat.icon" class="w-4 h-4" />
          </span>
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between text-[13.5px]">
              <span class="font-medium text-gray-900 dark:text-gray-100">{{ categoryLabel(cat.key) }}</span>
              <span class="text-[12.5px] font-semibold text-gray-700 dark:text-gray-200 tabular-nums">{{ formatBytes(cat.bytes) }}</span>
            </div>
            <div class="mt-1 flex items-center gap-2">
              <div class="flex-1 h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                <div class="h-full rounded-full" :style="{ width: `${cat.percent}%`, backgroundColor: cat.color }" />
              </div>
              <span class="text-[11px] text-[#707579] dark:text-[#8b98a5] tabular-nums w-9 text-end">{{ cat.percent.toFixed(0) }}%</span>
            </div>
          </div>
        </button>
      </div>

      <!-- Chat types breakdown (Private / Groups / Channels / Saved) -->
      <p class="du-section-title">{{ $t('messenger.storageByChatType') }}</p>
      <div class="du-card">
        <div
          v-for="(ct, idx) in chatTypeRows"
          :key="ct.key"
          :class="['flex items-center gap-3 px-3.5 py-2.5', idx < chatTypeRows.length - 1 ? 'border-b border-black/[0.06] dark:border-white/[0.06]' : '']"
        >
          <span class="du-cat-ico" :style="{ backgroundColor: `${ct.color}20`, color: ct.color }">
            <SolarIcon :name="ct.icon" class="w-4 h-4" />
          </span>
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between text-[13.5px]">
              <span class="font-medium text-gray-900 dark:text-gray-100">{{ ct.label }}</span>
              <span class="text-[12.5px] font-semibold text-gray-700 dark:text-gray-200 tabular-nums">{{ formatBytes(ct.bytes) }}</span>
            </div>
            <div class="mt-1 flex items-center gap-2">
              <div class="flex-1 h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                <div class="h-full rounded-full" :style="{ width: `${ct.percent}%`, backgroundColor: ct.color }" />
              </div>
              <span class="text-[11px] text-[#707579] dark:text-[#8b98a5] tabular-nums w-9 text-end">{{ ct.percent.toFixed(0) }}%</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Per-conversation / user cache breakdown -->
      <p class="du-section-title">{{ $t('messenger.storageByChats') }}</p>
      <div class="du-card">
        <div v-if="!storage.conversations.length" class="px-4 py-8 text-center text-[13px] text-[#a2acb4]">
          {{ $t('messenger.cacheEmpty') }}
        </div>
        <button
          v-for="(item, idx) in storage.conversations"
          :key="item.id"
          type="button"
          :class="['w-full flex items-center gap-3 px-3.5 py-2.5 text-start hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition', idx < storage.conversations.length - 1 ? 'border-b border-black/[0.06] dark:border-white/[0.06]' : '']"
          @click="selectedChat = item"
        >
          <MessengerAvatar
            v-if="item.conversation"
            :user="chatAvatarEntity(item.conversation)"
            :saved="item.conversation?.type === 'saved'"
            size="sm"
          />
          <div
            v-else
            class="w-9 h-9 rounded-full bg-slate-200 dark:bg-white/10 flex items-center justify-center text-[#707579] shrink-0"
          >
            <SolarIcon name="file" class="w-4 h-4" />
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[13.5px] font-medium text-gray-900 dark:text-gray-100 truncate">{{ chatTitle(item) }}</span>
              <span class="text-[12px] font-semibold text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] tabular-nums shrink-0">{{ formatBytes(item.totalBytes) }}</span>
            </div>
            <div class="mt-1 flex items-center gap-2">
              <div class="flex-1 h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                <div class="h-full rounded-full bg-[var(--tg-blue)]" :style="{ width: `${Math.max(4, item.percent)}%` }" />
              </div>
              <span class="text-[11px] text-[#707579] dark:text-[#8b98a5] tabular-nums">{{ item.percent.toFixed(0) }}%</span>
            </div>
          </div>
        </button>
      </div>
    </template>

    <!-- DATA USAGE VIEW -->
    <template v-else-if="mode === 'data' && dataUsage">
      <div class="du-card p-4">
        <div class="flex flex-col items-center">
          <div class="du-donut-wrap">
            <svg class="du-donut-svg" viewBox="0 0 180 180" aria-hidden="true">
              <circle
                cx="90"
                cy="90"
                r="70"
                fill="none"
                class="du-donut-track"
                stroke-width="22"
              />
              <circle
                v-for="seg in dataDonutSegments"
                :key="seg.key"
                cx="90"
                cy="90"
                r="70"
                fill="none"
                :stroke="seg.color"
                stroke-width="22"
                stroke-linecap="butt"
                :stroke-dasharray="`${seg.dash} ${CIRCUMFERENCE}`"
                :stroke-dashoffset="seg.offset"
                class="du-donut-arc"
              />
            </svg>
            <div class="du-donut-center">
              <div class="text-[19px] font-extrabold text-gray-900 dark:text-gray-100 tabular-nums leading-tight">
                {{ formatBytes(dataUsage.totalBytes) }}
              </div>
              <div class="text-[11px] text-[#707579] dark:text-[#8b98a5] mt-1">
                {{ $t('messenger.totalTraffic') }}
              </div>
            </div>
          </div>

          <!-- Sent vs Received summary cards -->
          <div class="grid grid-cols-2 gap-2.5 w-full mt-4">
            <div class="rounded-xl bg-black/[0.035] dark:bg-white/[0.06] px-3 py-2.5 flex items-center gap-2.5 border border-black/[0.03] dark:border-white/[0.05]">
              <span class="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                <SolarIcon name="arrowUp" class="w-4 h-4" />
              </span>
              <div class="min-w-0">
                <div class="text-[11px] text-[#707579] dark:text-[#8b98a5]">{{ $t('messenger.dataSent') }}</div>
                <div class="text-[13.5px] font-bold text-gray-900 dark:text-gray-100 tabular-nums truncate">{{ formatBytes(dataUsage.totalSent) }}</div>
              </div>
            </div>
            <div class="rounded-xl bg-black/[0.035] dark:bg-white/[0.06] px-3 py-2.5 flex items-center gap-2.5 border border-black/[0.03] dark:border-white/[0.05]">
              <span class="w-8 h-8 rounded-full bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
                <SolarIcon name="arrowDown" class="w-4 h-4" />
              </span>
              <div class="min-w-0">
                <div class="text-[11px] text-[#707579] dark:text-[#8b98a5]">{{ $t('messenger.dataReceived') }}</div>
                <div class="text-[13.5px] font-bold text-gray-900 dark:text-gray-100 tabular-nums truncate">{{ formatBytes(dataUsage.totalReceived) }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <p class="du-section-title">{{ $t('messenger.dataByCategory') }}</p>
      <div class="du-card">
        <div
          v-for="(cat, idx) in dataCategoryRows"
          :key="cat.key"
          :class="['flex items-center gap-3 px-3.5 py-3', idx < dataCategoryRows.length - 1 ? 'border-b border-black/[0.06] dark:border-white/[0.06]' : '']"
        >
          <span class="du-cat-ico" :style="{ backgroundColor: `${cat.color}20`, color: cat.color }">
            <SolarIcon :name="cat.icon" class="w-4 h-4" />
          </span>
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between text-[13.5px]">
              <span class="font-medium text-gray-900 dark:text-gray-100">{{ categoryLabel(cat.key) }}</span>
              <span class="text-[12.5px] font-semibold text-gray-700 dark:text-gray-200 tabular-nums">{{ formatBytes(cat.total) }}</span>
            </div>
            <div class="mt-0.5 flex items-center justify-between text-[11px] text-[#707579] dark:text-[#8b98a5] tabular-nums">
              <span>{{ $t('messenger.dataSent') }}: {{ formatBytes(cat.sent) }} · {{ $t('messenger.dataReceived') }}: {{ formatBytes(cat.received) }}</span>
              <span>{{ cat.percent.toFixed(0) }}%</span>
            </div>
          </div>
        </div>
      </div>

      <div class="mx-3">
        <button
          type="button"
          class="w-full h-11 rounded-2xl bg-red-500/12 hover:bg-red-500/18 text-red-600 dark:text-red-400 text-[13.5px] font-semibold flex items-center justify-center gap-2 transition active:scale-[0.99]"
          @click="resetStats"
        >
          <SolarIcon name="refresh" class="w-4 h-4" />
          <span>{{ $t('messenger.resetStatistics') }}</span>
        </button>
      </div>
    </template>
  </div>
</template>

<script>
import { mapState } from 'pinia';
import { useMessengerStore } from '@/stores/messenger';
import { useAuthStore } from '@/stores/auth';
import SolarIcon from './SolarIcon.vue';
import MessengerAvatar from './MessengerAvatar.vue';
import { peerDisplayName, conversationPartner } from '@/utils/messengerPeerName';
import {
  MEDIA_CATEGORIES,
  formatStorageBytes,
  analyzeStorageUsage,
  clearStorageCache,
  analyzeDataUsage,
  resetDataUsageCounters,
} from './storageUsage';

const RADIUS = 70;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default {
  name: 'DataUsagePanel',
  components: { SolarIcon, MessengerAvatar },
  props: {
    mode: { type: String, default: 'storage' }, // 'storage' | 'data'
  },
  emits: ['updated'],
  setup() {
    return { messengerStore: useMessengerStore(), authStore: useAuthStore() };
  },
  data() {
    return {
      CIRCUMFERENCE,
      loading: true,
      clearing: false,
      storage: null,
      dataUsage: null,
      selectedChat: null,
      selectedClearCats: {
        video: true,
        photo: true,
        file: true,
        audio: true,
        voice: true,
        other: true,
      },
    };
  },
  computed: {
    ...mapState(useAuthStore, { userInfo: (s) => s.status?.userInfo }),
    meId() {
      return this.userInfo?.id ?? null;
    },
    storageCategoryRows() {
      const map = this.storage?.byCategory || {};
      const total = this.storage?.totalBytes || 0;
      return MEDIA_CATEGORIES.map((c) => {
        const bytes = Number(map[c.key]) || 0;
        return {
          ...c,
          bytes,
          percent: total > 0 ? (bytes / total) * 100 : 0,
        };
      }).filter((r) => r.bytes > 0 || r.key !== 'other');
    },
    storageDonutSegments() {
      return this.buildDonutSegments(
        this.storageCategoryRows.map((r) => ({ key: r.key, color: r.color, bytes: r.bytes })),
        this.storage?.totalBytes || 0,
      );
    },
    selectedClearBytes() {
      const map = this.storage?.byCategory || {};
      let sum = 0;
      for (const [k, on] of Object.entries(this.selectedClearCats)) {
        if (on) sum += Number(map[k]) || 0;
      }
      return sum;
    },
    chatTypeRows() {
      const map = this.storage?.byChatType || {};
      const total = this.storage?.totalBytes || 0;
      const defs = [
        { key: 'private', icon: 'menu', color: '#3b82f6', label: this.$t('messenger.autoDownloadPrivate') },
        { key: 'group', icon: 'usersGroup', color: '#10b981', label: this.$t('messenger.autoDownloadGroups') },
        { key: 'channel', icon: 'channel', color: '#8b5cf6', label: this.$t('messenger.autoDownloadChannels') },
        { key: 'saved', icon: 'bookmark', color: '#f59e0b', label: this.$t('messenger.savedMessages') },
      ];
      return defs.map((d) => {
        const bytes = Number(map[d.key]) || 0;
        return {
          ...d,
          bytes,
          percent: total > 0 ? (bytes / total) * 100 : 0,
        };
      });
    },
    dataCategoryRows() {
      const map = this.dataUsage?.byCategory || {};
      const totalAll = this.dataUsage?.totalBytes || 0;
      const defs = [
        ...MEDIA_CATEGORIES.filter((c) => c.key !== 'other'),
        { key: 'messages', color: '#06b6d4', icon: 'chatPlus' },
      ];
      return defs.map((c) => {
        const row = map[c.key] || { sent: 0, received: 0, total: 0 };
        return {
          ...c,
          sent: row.sent,
          received: row.received,
          total: row.total,
          percent: totalAll > 0 ? (row.total / totalAll) * 100 : 0,
        };
      });
    },
    dataDonutSegments() {
      return this.buildDonutSegments(
        this.dataCategoryRows.map((r) => ({ key: r.key, color: r.color, bytes: r.total })),
        this.dataUsage?.totalBytes || 0,
      );
    },
  },
  watch: {
    mode: {
      immediate: true,
      handler() {
        this.selectedChat = null;
        this.refresh();
      },
    },
  },
  methods: {
    formatBytes(bytes) {
      return formatStorageBytes(bytes, this.$i18n?.locale || 'fa');
    },
    categoryLabel(key) {
      const map = {
        video: this.$t('messenger.autoDownloadVideos'),
        photo: this.$t('messenger.autoDownloadPhotos'),
        file: this.$t('messenger.autoDownloadFiles'),
        audio: this.$t('messenger.autoDownloadAudio'),
        voice: this.$t('messenger.autoDownloadVoice'),
        messages: this.$t('messenger.messagesCategory'),
        other: this.$t('messenger.otherMediaCategory'),
      };
      return map[key] || key;
    },
    buildDonutSegments(items, total) {
      if (!total) return [];
      const nonZero = items.filter((i) => i.bytes > 0);
      if (!nonZero.length) return [];
      const gapSize = nonZero.length > 1 ? 5 : 0;
      let acc = 0;
      return nonZero.map((item) => {
        const rawLen = (item.bytes / total) * CIRCUMFERENCE;
        const gap = nonZero.length > 1 ? Math.min(gapSize, rawLen * 0.35) : 0;
        const dash = Math.max(2, rawLen - gap);
        const offset = -acc;
        acc += rawLen;
        return { ...item, dash, offset };
      });
    },
    chatAvatarEntity(conv) {
      if (!conv) return null;
      if (conv.type === 'group' || conv.type === 'channel' || conv.type === 'saved') return conv;
      return conversationPartner(conv, this.meId) || conv;
    },
    chatTitle(item) {
      const conv = item?.conversation;
      if (!conv) return this.$t('messenger.otherCachedMedia');
      if (conv.type === 'saved') return this.$t('messenger.savedMessages');
      if (conv.type === 'group' || conv.type === 'channel') return conv.title || this.$t('messenger.unnamedChat');
      const partner = conversationPartner(conv, this.meId);
      return peerDisplayName(partner, { fallback: conv.title || this.$t('messenger.unknownUser') });
    },
    categoryRowsForChat(item) {
      const map = item?.categories || {};
      const total = item?.totalBytes || 0;
      return MEDIA_CATEGORIES.map((c) => {
        const bytes = Number(map[c.key]) || 0;
        return { ...c, bytes, percent: total > 0 ? (bytes / total) * 100 : 0 };
      }).filter((r) => r.bytes > 0);
    },
    toggleClearCategory(key) {
      this.selectedClearCats = {
        ...this.selectedClearCats,
        [key]: !this.selectedClearCats[key],
      };
    },
    async refresh() {
      this.loading = true;
      try {
        if (this.mode === 'data') {
          this.dataUsage = await analyzeDataUsage(this.messengerStore, this.meId);
        } else {
          this.storage = await analyzeStorageUsage(this.messengerStore);
        }
      } finally {
        this.loading = false;
      }
    },
    async clearSelectedCategoriesCache() {
      if (this.clearing || !this.selectedClearBytes) return;
      this.clearing = true;
      try {
        const chosen = Object.entries(this.selectedClearCats)
          .filter(([, on]) => on)
          .map(([k]) => k);
        const allSelected = chosen.length === MEDIA_CATEGORIES.length;
        await clearStorageCache(allSelected ? {} : { categories: chosen });
        await this.refresh();
        this.$emit('updated');
      } finally {
        this.clearing = false;
      }
    },
    async clearSelectedChatCache() {
      if (this.clearing || !this.selectedChat?.keys?.length) return;
      this.clearing = true;
      try {
        await clearStorageCache({ keys: this.selectedChat.keys });
        this.selectedChat = null;
        await this.refresh();
        this.$emit('updated');
      } finally {
        this.clearing = false;
      }
    },
    async resetStats() {
      resetDataUsageCounters();
      await this.refresh();
      this.$emit('updated');
    },
    handleBack() {
      if (this.selectedChat) {
        this.selectedChat = null;
        return true;
      }
      return false;
    },
  },
};
</script>

<style scoped>
.du-section-title {
  padding: 8px 20px 6px;
  font-size: 13px;
  font-weight: 500;
  color: var(--tg-blue, #3390ec);
}

.dark .du-section-title {
  color: var(--tg-blue-dark, #6ab2f2);
}

.du-card {
  margin: 0 12px 12px;
  border-radius: 12px;
  overflow: hidden;
  background: #ffffff;
}

.dark .du-card {
  background: #17212b;
}

.du-donut-wrap {
  position: relative;
  width: 184px;
  height: 184px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.du-donut-svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.du-donut-track {
  stroke: rgba(15, 23, 42, 0.08);
}

html.dark .du-donut-track {
  stroke: rgba(255, 255, 255, 0.1);
}

.du-donut-arc {
  transition: stroke-dasharray 380ms cubic-bezier(0.22, 1, 0.36, 1), stroke-dashoffset 380ms cubic-bezier(0.22, 1, 0.36, 1);
}

.du-donut-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 16px;
  text-align: center;
}

.du-cat-ico {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
</style>

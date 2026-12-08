<template>
  <div class="p-4 space-y-4">
    <!-- Separate Voice / Video tabs -->
    <div class="gi-shell">
      <div class="gi-tabs hide-scrollbar">
        <button
          type="button"
          :class="['gi-tab flex items-center justify-center gap-1.5', activeTab === 'audio' ? 'is-active' : '']"
          @click="activeTab = 'audio'"
        >
          <SolarIcon name="phone" class="w-4 h-4" />
          <span>{{ $t('messenger.voiceCall') }}</span>
        </button>
        <button
          type="button"
          :class="['gi-tab flex items-center justify-center gap-1.5', activeTab === 'video' ? 'is-active' : '']"
          @click="activeTab = 'video'"
        >
          <SolarIcon name="videoLinear" class="w-4 h-4" />
          <span>{{ $t('messenger.videoCall') }}</span>
        </button>
      </div>
    </div>

    <!-- Select box for access mode -->
    <div class="tg-card p-3.5 space-y-2.5">
      <div class="flex items-center gap-2 text-[13px] font-semibold text-gray-900 dark:text-gray-100">
        <SolarIcon :name="activeTab === 'video' ? 'videoLinear' : 'phone'" class="w-4 h-4 text-[var(--tg-blue,#3390ec)]" />
        <span>{{ activeTab === 'video' ? $t('messenger.videoCall') : $t('messenger.voiceCall') }}</span>
      </div>
      <p class="text-[12px] text-[#707579] leading-relaxed">
        {{ $t('messenger.callPolicyHint') }}
      </p>

      <div class="pt-1">
        <label class="tg-select-label block mb-1">{{ $t('messenger.callPolicyTitle') }}</label>
        <select v-model="currentPolicy.mode" class="tg-select w-full">
          <option v-for="opt in modeOptions" :key="opt.value" :value="opt.value">
            {{ opt.label }} — {{ opt.desc }}
          </option>
        </select>
      </div>
    </div>

    <!-- Searchable user list picker for allowlist / blocklist -->
    <div v-if="currentPolicy.mode === 'allowlist' || currentPolicy.mode === 'blocklist'" class="tg-card p-3.5 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <span class="text-[13px] font-semibold text-gray-900 dark:text-gray-100">
          {{ currentPolicy.mode === 'allowlist' ? $t('messenger.callPolicyAllowedUsers') : $t('messenger.callPolicyExcludedUsers') }}
        </span>
        <button
          v-if="meId && !isSelected(meId)"
          type="button"
          class="text-[12px] font-semibold text-[var(--tg-blue,#3390ec)] hover:underline"
          @click="addMe"
        >
          + {{ $t('messenger.callPolicyAddMe') }}
        </button>
      </div>

      <!-- Selected users list with ID & remove button -->
      <div v-if="currentPolicy.users.length" class="flex flex-wrap gap-1.5">
        <span
          v-for="u in currentPolicy.users"
          :key="u.id"
          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] bg-[var(--tg-blue,#3390ec)]/12 text-[var(--tg-blue,#3390ec)] dark:text-[var(--tg-blue-dark,#6ab2f2)] font-medium"
        >
          <span>{{ displayName(u) }}</span>
          <span class="opacity-70 text-[10px]" dir="ltr">#{{ u.id }}</span>
          <button
            type="button"
            class="hover:opacity-75 inline-flex items-center justify-center"
            :aria-label="$t('messenger.remove')"
            @click="removeUser(u.id)"
          >
            <SolarIcon name="close" class="w-3.5 h-3.5" />
          </button>
        </span>
      </div>
      <p v-else class="text-[12px] text-[#a2acb4]">
        {{ $t('messenger.callPolicyNoUsersSelected') }}
      </p>

      <!-- Search box -->
      <div class="tg-field-wrap">
        <SolarIcon name="search" class="w-4 h-4 ms-3 text-[#a2acb4] shrink-0" />
        <input
          v-model="searchQuery"
          type="search"
          :placeholder="$t('messenger.callPolicySearchUsers')"
          @input="onSearchInput"
        />
      </div>

      <!-- Search results -->
      <div v-if="searching" class="text-[12px] text-[#a2acb4] py-2 text-center">
        {{ $t('messenger.searchingMembers') }}
      </div>
      <div v-else-if="searchResults.length" class="max-h-56 overflow-y-auto divide-y divide-black/[0.06] dark:divide-white/[0.06]">
        <div
          v-for="u in searchResults"
          :key="u.id"
          class="flex items-center justify-between gap-2.5 py-2"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <MessengerAvatar :user="u" size="xs" />
            <div class="min-w-0">
              <div class="text-[13px] font-medium truncate text-gray-900 dark:text-gray-100">
                {{ displayName(u) }}
                <span class="text-[11px] text-[#a2acb4] font-normal ms-1" dir="ltr">#{{ u.id }}</span>
              </div>
              <div v-if="u.username" class="text-[11px] text-[#a2acb4] truncate" dir="ltr">@{{ u.username }}</div>
            </div>
          </div>
          <button
            type="button"
            class="px-2.5 py-1 rounded-lg text-[12px] font-semibold transition shrink-0"
            :class="isSelected(u.id)
              ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20'
              : 'bg-[var(--tg-blue,#3390ec)]/10 text-[var(--tg-blue,#3390ec)] hover:bg-[var(--tg-blue,#3390ec)]/20'"
            @click="toggleUser(u)"
          >
            {{ isSelected(u.id) ? $t('messenger.remove') : $t('messenger.add') }}
          </button>
        </div>
      </div>
    </div>

    <p v-if="error" class="text-[12px] text-red-500 font-medium px-1">{{ error }}</p>
    <p v-if="savedOk" class="text-[12px] text-emerald-600 dark:text-emerald-400 font-medium px-1">{{ $t('messenger.saved') }}</p>

    <button
      type="button"
      class="w-full py-2.5 rounded-2xl bg-[var(--tg-blue,#3390ec)] hover:bg-[var(--tg-blue-hover,#2b7fd4)] text-white text-[14px] font-semibold transition disabled:opacity-50"
      :disabled="saving || loading"
      @click="save"
    >
      {{ saving ? '…' : $t('messenger.save') }}
    </button>
  </div>
</template>

<script>
import { useAuthStore } from '@/stores/auth';
import { useMessengerStore } from '@/stores/messenger';
import MessengerAvatar from './MessengerAvatar.vue';
import SolarIcon from './SolarIcon.vue';
import { getCallPolicy, updateCallPolicy, searchCallPolicyUsers } from '@/services/messenger';

export default {
  name: 'CallPolicyPanel',
  components: { MessengerAvatar, SolarIcon },
  setup() {
    return {
      authStore: useAuthStore(),
      messengerStore: useMessengerStore(),
    };
  },
  data() {
    return {
      activeTab: 'audio',
      loading: false,
      saving: false,
      error: '',
      savedOk: false,
      policies: {
        audio: { mode: 'none', users: [] },
        video: { mode: 'none', users: [] },
      },
      searchQuery: '',
      searchResults: [],
      searching: false,
      searchTimer: null,
    };
  },
  computed: {
    me() {
      const raw = this.authStore?.status?.userInfo;
      return raw?.value || raw || null;
    },
    meId() {
      return this.me?.id ? Number(this.me.id) : null;
    },
    currentPolicy() {
      return this.policies[this.activeTab];
    },
    modeOptions() {
      return [
        { value: 'none', label: this.$t('messenger.callModeNone'), desc: this.$t('messenger.callModeNoneDesc') },
        { value: 'all', label: this.$t('messenger.callModeAll'), desc: this.$t('messenger.callModeAllDesc') },
        { value: 'allowlist', label: this.$t('messenger.callModeAllowlist'), desc: this.$t('messenger.callModeAllowlistDesc') },
        { value: 'blocklist', label: this.$t('messenger.callModeBlocklist'), desc: this.$t('messenger.callModeBlocklistDesc') },
      ];
    },
  },
  mounted() {
    this.loadPolicy();
    this.runSearch('');
  },
  methods: {
    displayName(u) {
      if (!u) return '';
      const full = `${u.first_name || ''} ${u.last_name || ''}`.trim();
      return full || u.username || `#${u.id}`;
    },
    isSelected(id) {
      return this.currentPolicy.users.some((u) => Number(u.id) === Number(id));
    },
    addMe() {
      if (!this.meId || this.isSelected(this.meId)) return;
      this.currentPolicy.users.push({
        id: this.meId,
        first_name: this.me.first_name,
        last_name: this.me.last_name,
        username: this.me.username,
        profile_pic: this.me.profile_pic,
      });
    },
    toggleUser(u) {
      if (this.isSelected(u.id)) {
        this.removeUser(u.id);
      } else {
        this.currentPolicy.users.push(u);
      }
    },
    removeUser(id) {
      this.currentPolicy.users = this.currentPolicy.users.filter((u) => Number(u.id) !== Number(id));
    },
    onSearchInput() {
      if (this.searchTimer) clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(() => {
        this.runSearch(this.searchQuery);
      }, 250);
    },
    async runSearch(q) {
      this.searching = true;
      try {
        const res = await searchCallPolicyUsers(q);
        this.searchResults = Array.isArray(res?.data) ? res.data : [];
      } catch (e) {
        this.searchResults = [];
      } finally {
        this.searching = false;
      }
    },
    async loadPolicy() {
      this.loading = true;
      this.error = '';
      try {
        const res = await getCallPolicy();
        this.policies = {
          audio: {
            mode: res?.audio?.mode || 'none',
            users: Array.isArray(res?.audio?.users) ? res.audio.users : [],
          },
          video: {
            mode: res?.video?.mode || 'none',
            users: Array.isArray(res?.video?.users) ? res.video.users : [],
          },
        };
      } catch (e) {
        this.error = e?.response?.data?.message || this.$t('messenger.saveError');
      } finally {
        this.loading = false;
      }
    },
    async save() {
      if (this.saving) return;
      this.saving = true;
      this.error = '';
      this.savedOk = false;
      try {
        const toPayload = (p) => ({
          mode: p.mode,
          user_ids: p.users.map((u) => Number(u.id)).filter((id) => id > 0),
        });
        const res = await updateCallPolicy(toPayload(this.policies.audio), toPayload(this.policies.video));
        this.policies = {
          audio: {
            mode: res?.audio?.mode || this.policies.audio.mode,
            users: Array.isArray(res?.audio?.users) ? res.audio.users : this.policies.audio.users,
          },
          video: {
            mode: res?.video?.mode || this.policies.video.mode,
            users: Array.isArray(res?.video?.users) ? res.video.users : this.policies.video.users,
          },
        };
        this.savedOk = true;
        await this.messengerStore.fetchSystemConfig().catch(() => {});
      } catch (e) {
        this.error = e?.response?.data?.message || this.$t('messenger.saveError');
      } finally {
        this.saving = false;
      }
    },
  },
};
</script>

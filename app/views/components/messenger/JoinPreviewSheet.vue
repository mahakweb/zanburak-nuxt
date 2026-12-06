<template>
  <BottomSheetDrawer
    :model-value="open"
    :draggable="true"
    :fit-content="true"
    :initial-height="0.6"
    :min-height="0.35"
    :max-height="0.88"
    :auto-close-on-min="true"
    :close-on-backdrop="true"
    :lock-scroll="true"
    backdrop-z-class="z-[2000000030]"
    panel-z-class="z-[2000000040]"
    :panel-class="panelClass"
    content-class="px-0 pb-5 pt-0 overflow-auto"
    :backdrop-class="backdropClass"
    @update:modelValue="(v) => { if (!v) $emit('close'); }"
    @close="$emit('close')"
  >
    <div
      class="relative h-24 mx-3 rounded-xl overflow-hidden bg-gradient-to-br from-[rgba(var(--tg-blue-rgb),0.3)] via-[rgba(var(--tg-blue-rgb),0.12)] to-transparent"
      :style="coverStyle"
    />

    <div class="px-4 -mt-9 relative">
      <div class="flex justify-center">
        <MessengerAvatar :user="avatarUser" size="xl" class="ring-[3px] rounded-full ring-gray-300 dark:ring-gray-500 shadow-md" />
      </div>
      <h2 class="mt-2.5 text-center text-[16px] font-bold text-gray-900 dark:text-gray-100 truncate">
        {{ conversation?.title || '—' }}
      </h2>
      <p dir="ltr" class="mt-0.5 text-center text-[12px] text-[#707579]">
        <span v-if="conversation?.username" dir="ltr">@{{ conversation.username }} · </span>
        <span>{{ memberLabel }}</span>
        <span v-if="onlineCount > 0" class="text-emerald-600 dark:text-emerald-400 font-medium">
          · {{ onlineCount }} آنلاین
        </span>
      </p>
      <p v-if="conversation?.description" class="mt-2.5 text-[12px] text-[#707579] text-center leading-relaxed line-clamp-3">
        {{ conversation.description }}
      </p>

      <!-- Approval required / pending status -->
      <div
        v-if="conversation?.join_request_pending"
        class="mt-3 rounded-xl bg-emerald-500/12 border border-emerald-500/20 px-3 py-2.5 text-center"
      >
        <p class="text-[12px] font-semibold text-emerald-700 dark:text-emerald-300">
          {{ $t('messenger.joinRequestSentNotice') }}
        </p>
        <p class="mt-0.5 text-[11px] text-[#707579] dark:text-[#8b98a5]">
          {{ $t('messenger.joinRequestPendingHint') }}
        </p>
      </div>
      <p v-else-if="conversation?.join_approval_required" class="mt-2.5 text-center text-[11px] text-amber-600 dark:text-amber-400">
        {{ isChannel ? $t('messenger.lockedChannelNotice') : $t('messenger.lockedGroupNotice') }}
      </p>
      <p v-else-if="!conversation?.is_public" class="mt-2 text-center text-[11px] text-amber-600 dark:text-amber-400">
        {{ $t('messenger.privateJoinHint') }}
      </p>

      <!-- Telegram-style member avatars & online status list -->
      <div
        v-if="displayMembers.length"
        class="mt-3.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden"
      >
        <button
          type="button"
          class="w-full px-3 py-2.5 flex items-center gap-2.5 text-start hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition"
          @click="membersExpanded = !membersExpanded"
        >
          <div class="flex items-center -space-x-2 rtl:space-x-reverse flex-shrink-0">
            <MessengerAvatar
              v-for="m in displayMembers.slice(0, 5)"
              :key="m.id"
              :user="m"
              :online="!!m.is_online"
              size="xs"
              class="ring-2 rounded-full ring-gray-200 dark:ring-gray-700"
            />
          </div>
          <span class="flex-1 min-w-0 text-[12px] font-medium text-gray-700 dark:text-gray-200 truncate">
            {{ membersSummary }}
          </span>
          <span class="text-[11px] text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] font-medium flex-shrink-0">
            {{ membersExpanded ? 'بستن' : 'مشاهده اعضا' }}
          </span>
        </button>

        <div
          v-if="membersExpanded"
          class="max-h-48 overflow-y-auto border-t border-black/[0.06] dark:border-white/[0.06] divide-y divide-black/[0.04] dark:divide-white/[0.04]"
        >
          <div
            v-for="m in displayMembers"
            :key="'pm-' + m.id"
            class="px-3 py-2 flex items-center gap-2.5"
          >
            <MessengerAvatar :user="m" :online="!!m.is_online" size="sm" />
            <div class="flex-1 min-w-0">
              <div class="text-[13px] font-medium text-gray-800 dark:text-gray-100 truncate">
                {{ m.name || m.first_name || m.username }}
              </div>
              <div class="text-[11px] truncate" :class="m.is_online ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#707579]'">
                {{ m.is_online ? 'آنلاین' : (m.username ? '@' + m.username : 'آفلاین') }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-4 flex gap-2">
        <button
          type="button"
          class="flex-1 h-11 rounded-xl text-[13px] font-semibold text-gray-500 hover:bg-black/[0.04] dark:hover:bg-white/5 disabled:opacity-50"
          :disabled="busy"
          @click="$emit('close')"
        >
          {{ conversation?.join_request_pending ? $t('messenger.close') : $t('messenger.cancel') }}
        </button>
        <button
          v-if="canPreview && !conversation?.join_request_pending"
          type="button"
          class="flex-1 h-11 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] dark:hover:bg-white/[0.12] text-gray-800 dark:text-gray-100 text-[13px] font-semibold disabled:opacity-50 transition"
          :disabled="busy"
          @click="$emit('preview-chat')"
        >
          مشاهده
        </button>
        <button
          v-if="!conversation?.join_request_pending"
          type="button"
          class="flex-[1.4] h-11 rounded-xl bg-[var(--tg-blue)] hover:bg-[var(--tg-blue-hover)] text-[var(--tg-on-accent,#fff)] text-[14px] font-semibold disabled:opacity-50 shadow-sm shadow-[rgba(var(--tg-blue-rgb),0.25)] active:scale-[.99] transition"
          :disabled="busy"
          @click="$emit('join')"
        >
          {{ busy ? '…' : joinButtonLabel }}
        </button>
      </div>
    </div>
  </BottomSheetDrawer>
</template>

<script>
import BottomSheetDrawer from '@/views/components/common/BottomSheetDrawer.vue';
import MessengerAvatar from './MessengerAvatar.vue';
import { MESSENGER_SHEET_PANEL, MESSENGER_SHEET_BACKDROP } from './sheetStyles';

export default {
  name: 'JoinPreviewSheet',
  components: { MessengerAvatar, BottomSheetDrawer },
  props: {
    open: { type: Boolean, default: false },
    conversation: { type: Object, default: null },
    canPreview: { type: Boolean, default: false },
    busy: { type: Boolean, default: false },
  },
  emits: ['close', 'join', 'preview-chat'],
  data() {
    return {
      membersExpanded: true,
    };
  },
  watch: {
    open(v) {
      if (v) this.membersExpanded = true;
    },
  },
  computed: {
    panelClass() { return MESSENGER_SHEET_PANEL; },
    backdropClass() { return MESSENGER_SHEET_BACKDROP; },
    isChannel() {
      return this.conversation?.type === 'channel';
    },
    avatarUser() {
      const c = this.conversation;
      if (!c) return {};
      return { id: c.id, first_name: c.title, profile_pic: c.avatar, username: c.username };
    },
    coverStyle() {
      const cover = this.conversation?.cover;
      return cover
        ? { backgroundImage: `url(${cover})`, backgroundSize: 'cover', backgroundPosition: 'center' }
        : {};
    },
    memberLabel() {
      const count = this.conversation?.member_count || 0;
      return this.isChannel
        ? this.$t('messenger.subscribersCount', { count })
        : this.$t('messenger.membersCount', { count });
    },
    displayMembers() {
      const members = Array.isArray(this.conversation?.preview_members)
        ? this.conversation.preview_members
        : [];
      const contacts = Array.isArray(this.conversation?.preview_contacts)
        ? this.conversation.preview_contacts
        : [];
      if (!members.length) return contacts;
      const seen = new Set();
      const merged = [];
      for (const item of [...contacts, ...members]) {
        if (!item?.id || seen.has(item.id)) continue;
        seen.add(item.id);
        merged.push(item);
      }
      return merged;
    },
    onlineCount() {
      if (this.conversation?.preview_online_count != null) {
        return Number(this.conversation.preview_online_count) || 0;
      }
      return this.displayMembers.filter((m) => m.is_online).length;
    },
    membersSummary() {
      const contactsCount = Number(this.conversation?.preview_contacts_count || 0);
      if (contactsCount > 0) {
        return `${contactsCount} مخاطب مشترک و اعضای گروه`;
      }
      return `${this.displayMembers.length} عضو گروه`;
    },
    joinButtonLabel() {
      if (this.conversation?.join_approval_required) {
        return this.$t('messenger.requestJoin');
      }
      return this.isChannel ? this.$t('messenger.joinChannel') : this.$t('messenger.joinGroup');
    },
  },
};
</script>

<style scoped>
.line-clamp-3 {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>

<template>
  <div class="flex flex-col h-full relative messenger-settings-panel">
    <!-- Header with contextual back (or Calls multi-select bar) -->
    <div class="flex items-center gap-1 px-2 h-14  border-black/[0.06] dark:border-white/5 flex-shrink-0 ">
      <template v-if="view === 'calls' && callsSelectMode">
        <button
          type="button"
          class="p-2 rounded-full hover:bg-black/[0.04] dark:hover:bg-white/10 text-[#707579] transition active:scale-90 flex-shrink-0"
          :title="$t('messenger.cancel')"
          @click="exitCallsSelectMode"
        >
          <SolarIcon name="close" class="w-5 h-5" />
        </button>
        <h2 class="flex-1 text-[15px] font-bold text-gray-900 dark:text-gray-100 truncate">
          {{ selectedCallUuids.length }}
        </h2>
        <button
          type="button"
          class="p-2 rounded-full hover:bg-red-500/10 text-red-500 transition active:scale-90 flex-shrink-0"
          :title="$t('messenger.delete')"
          :disabled="!selectedCallUuids.length"
          @click="openCallDeleteSheet(false)"
        >
          <SolarIcon name="trash" class="w-5 h-5" />
        </button>
      </template>
      <template v-else>
      <button
        @click="back"
        class="p-2 rounded-full hover:bg-black/[0.04] dark:hover:bg-white/10 text-[#707579] transition active:scale-90 flex-shrink-0"
        :title="$t('messenger.back')"
      >
        <svg class="w-5 h-5 ltr:rotate-180" viewBox="0 0 24 24" fill="none">
          <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
            d="M4 12h16m0 0l-6 6m6-6l-6-6" />
        </svg>
      </button>
      <h2 class="flex-1 text-[15px] font-semibold text-gray-900 dark:text-gray-100 truncate">{{ title }}</h2>
      <div v-if="showHeaderMenu" ref="headerMenuWrap" class="relative flex-shrink-0 flex items-center gap-0.5 justify-end">
        <button
          type="button"
          class="p-2 rounded-full hover:bg-black/[0.04] dark:hover:bg-white/10 text-[#707579] dark:text-[#8b98a5] transition active:scale-90"
          :title="$t('messenger.qrCode')"
          :aria-label="$t('messenger.qrCode')"
          @click.stop="openQrCode"
        >
          <SolarIcon name="qrCode" class="w-5 h-5" />
        </button>
        <button
          type="button"
          class="p-2 rounded-full hover:bg-black/[0.04] dark:hover:bg-white/10 text-[#707579] dark:text-[#8b98a5] transition active:scale-90"
          :title="$t('messenger.more')"
          :aria-label="$t('messenger.more')"
          @click.stop="headerMenuOpen = !headerMenuOpen"
        >
          <SolarIcon name="moreDotsVertical" class="w-5 h-5" />
        </button>
        <div
          v-if="headerMenuOpen"
          class="tg-menu absolute top-full mt-1 rtl:left-0 ltr:right-0 w-56 z-30 py-1"
          @click.stop
        >
          <button
            v-for="item in headerMenuItems"
            :key="item.key"
            type="button"
            :class="['tg-menu-item', item.danger ? 'is-danger' : '']"
            @click="onHeaderMenuAction(item.key)"
          >
            <SolarIcon :name="item.solarIcon" class="tg-menu-item-icon" />
            <span class="tg-menu-item-label">{{ item.label }}</span>
          </button>
        </div>
      </div>
      <div v-else-if="view === 'calls' && callHistory.length" ref="callsMenuWrap" class="relative flex-shrink-0">
        <button
          type="button"
          class="p-2 rounded-full hover:bg-black/[0.04] dark:hover:bg-white/10 text-[#707579] dark:text-[#8b98a5] transition active:scale-90"
          :title="$t('messenger.more')"
          :aria-label="$t('messenger.more')"
          @click.stop="callsMenuOpen = !callsMenuOpen"
        >
          <SolarIcon name="moreDotsVertical" class="w-5 h-5" />
        </button>
        <transition name="tg-pop">
          <div
            v-if="callsMenuOpen"
            class="calls-glass-menu absolute top-full mt-1 rtl:left-0 ltr:right-0 min-w-[190px] p-1.5 rounded-[14px] z-30"
            role="menu"
            @click.stop
          >
            <button
              type="button"
              class="w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[13.5px] font-medium text-red-500 hover:bg-red-500/10 transition text-start"
              role="menuitem"
              @click="callsMenuOpen = false; openCallDeleteSheet(true)"
            >
              <SolarIcon name="trash" class="w-4 h-4 shrink-0" />
              <span>{{ $t('messenger.deleteAllCalls') }}</span>
            </button>
          </div>
        </transition>
      </div>
      <div v-else class="w-9 flex-shrink-0" />
      </template>
    </div>

    <div
      :class="[
        'flex-1 min-h-0 bg-[#f4f4f5] dark:bg-[#0e1621]',
        menuViewFills
          ? 'overflow-hidden flex flex-col'
          : 'overflow-y-auto custom-scrollbar',
      ]"
      @scroll="onContactsScroll"
    >
      <transition name="menu-view" mode="out-in">
        <div
          :key="view"
          :class="menuViewFills
            ? ['flex-1 min-h-0 flex flex-col h-full', ['contacts', 'calls', 'newCall'].includes(view) ? 'overflow-hidden' : 'overflow-y-auto custom-scrollbar']
            : ''"
        >
          <!-- ROOT (same card style as Settings) -->
          <template v-if="view === 'root'">
            <div class="pt-3 pb-5">
              <div class="tg-card mx-3 mb-3">
                <button
                  @click="openProfileFromRoot"
                  class="menu-profile w-full flex items-center gap-3 px-4 py-3.5 hover:bg-black/[0.04] dark:hover:bg-white/[0.04] transition text-start"
                >
                  <MessengerAvatar :user="userInfo" size="lg" />
                  <div class="flex-1 min-w-0">
                    <div class="text-[15px] font-semibold text-gray-800 dark:text-gray-100 truncate">{{ myName }}</div>
                    <div class="text-[13px] text-gray-400 truncate mt-0.5">@{{ userInfo && userInfo.username }}</div>
                  </div>
                  <svg class="w-4 h-4 text-gray-300 dark:text-gray-500 rtl:rotate-180 flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>
              </div>

              <div class="tg-card mx-3 mb-3">
                <button
                  v-for="(row, idx) in rootRowsPrimary"
                  :key="row.key"
                  @click="row.action($event)"
                  :class="['menu-row', idx === rootRowsPrimary.length - 1 ? '' : 'border-b border-black/[0.06] dark:border-white/[0.06]']"
                >
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" :style="{ backgroundColor: row.bg, color: row.color }">
                    <SolarIcon :name="row.solarIcon" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="menu-row-label">{{ $t(row.label) }}</span>
                  <svg class="menu-row-chevron rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>
              </div>

              <div class="tg-card mx-3 mb-3">
                <button
                  v-for="(row, idx) in rootRowsCreate"
                  :key="row.key"
                  @click="row.action($event)"
                  :class="['menu-row', idx === rootRowsCreate.length - 1 ? '' : 'border-b border-black/[0.06] dark:border-white/[0.06]']"
                >
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" :style="{ backgroundColor: row.bg, color: row.color }">
                    <SolarIcon :name="row.solarIcon" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="menu-row-label">{{ $t(row.label) }}</span>
                  <svg class="menu-row-chevron rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>
              </div>

              <div class="tg-card mx-3 mb-3">
                <button type="button" class="menu-row" @click="go('settings')">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(100, 116, 139, 0.14); color: #64748b;">
                    <SolarIcon name="settings" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="menu-row-label">{{ $t('messenger.settings') }}</span>
                  <svg class="menu-row-chevron rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>
              </div>

              <div class="tg-card mx-3 mb-3">
                <button type="button" class="menu-row" :disabled="pwaInstalling" @click="installPwa">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(59, 130, 246, 0.14); color: #3b82f6;">
                    <SolarIcon name="download" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="menu-row-label">{{ pwaInstalling ? $t('pwa.install.installing') : $t('messenger.installMessenger') }}</span>
                </button>
              </div>

              <div class="tg-card mx-3 mb-3 overflow-hidden">
                <button type="button" class="menu-row border-b border-black/[0.06] dark:border-white/[0.06]" @click="openSiteFaq()">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(16, 185, 129, 0.14); color: #10b981;">
                    <SolarIcon name="doc" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="menu-row-label">{{ $t('messenger.faq') }}</span>
                  <svg class="menu-row-chevron rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>
                <button type="button" class="menu-row border-b border-black/[0.06] dark:border-white/[0.06]" @click="openSiteContact()">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(245, 158, 11, 0.14); color: #f59e0b;">
                    <SolarIcon name="phoneBold" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="menu-row-label">{{ $t('messenger.contactSupport') }}</span>
                  <svg class="menu-row-chevron rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>
                <button type="button" class="menu-row" @click="go('about')">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(139, 92, 246, 0.14); color: #8b5cf6;">
                    <SolarIcon name="alertCircle" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="menu-row-label">{{ $t('messenger.about') }}</span>
                  <svg class="menu-row-chevron rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>
              </div>

              <div class="tg-card mx-3 mb-3">
                <button @click="$emit('exit')" class="menu-row">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(239, 68, 68, 0.14); color: #ef4444;">
                    <SolarIcon name="logout" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="menu-row-label">{{ $t('messenger.home') }}</span>
                </button>
              </div>
            </div>
          </template>

          <!-- CALLS HISTORY -->
          <template v-else-if="view === 'calls'">
            <div
              ref="callsScrollBox"
              class="flex-1 min-h-0 overflow-y-auto custom-scrollbar pb-20"
              @scroll="onCallsScroll"
            >
              <div v-if="canAudioCall || canVideoCall" class="tg-card mx-3 mt-3 mb-2">
                <button type="button" class="menu-row" @click="go('newCall')">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(16, 185, 129, 0.14); color: #10b981;">
                    <SolarIcon name="phonePlusBold" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="menu-row-label">{{ $t('messenger.newCall') }}</span>
                  <svg class="menu-row-chevron rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>
              </div>
              <MessengerSkeleton
                v-if="callsLoading && !callHistory.length"
                variant="contacts"
                :count="8"
                class="mx-3 my-3"
              />
              <div
                v-else-if="!callHistory.length"
                class="flex flex-col items-center justify-center text-center px-6 py-16"
              >
                <div class="w-16 h-16 rounded-full bg-[var(--tg-blue)]/12 text-[var(--tg-blue)] flex items-center justify-center mb-3">
                  <SolarIcon name="phone" class="w-7 h-7" />
                </div>
                <p class="text-[14.5px] font-semibold text-gray-800 dark:text-gray-100">
                  {{ $t('messenger.callsEmpty') }}
                </p>
                <p class="text-[12.5px] text-gray-400 mt-1 max-w-[240px]">
                  {{ $t('messenger.callsEmptyHint') }}
                </p>
              </div>
              <template v-else>
                <div class="tg-card mx-3 my-3 overflow-hidden">
                  <div
                    v-for="(c, idx) in callHistory"
                    :key="c.call_uuid"
                    role="button"
                    tabindex="0"
                    class="flex items-center gap-3 px-3.5 py-2.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition cursor-pointer select-none"
                    :class="[
                      idx < callHistory.length - 1 ? 'border-b border-black/[0.05] dark:border-white/[0.06]' : '',
                      callsSelectMode && isCallSelected(c.call_uuid) ? 'bg-[var(--tg-blue)]/[0.08] dark:bg-[var(--tg-blue)]/[0.14]' : '',
                    ]"
                    @click="onCallRowClick(c)"
                    @contextmenu.prevent="enterCallSelectMode(c.call_uuid)"
                    @touchstart.passive="onCallRowTouchStart($event, c.call_uuid)"
                    @touchend="clearCallLongPress"
                    @touchmove.passive="onCallRowTouchMove"
                    @keydown.enter.prevent="onCallRowClick(c)"
                  >
                    <span
                      v-if="callsSelectMode"
                      class="w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition"
                      :class="isCallSelected(c.call_uuid)
                        ? 'bg-[var(--tg-blue)] text-white'
                        : 'border-2 border-gray-300 dark:border-gray-600'"
                    >
                      <SolarIcon v-if="isCallSelected(c.call_uuid)" name="check" class="w-3 h-3" />
                    </span>
                    <MessengerAvatar :user="c.peer" size="md" />
                    <div class="flex-1 min-w-0">
                      <div class="text-[14px] font-semibold text-gray-900 dark:text-gray-100 truncate">
                        {{ callPeerName(c.peer) }}
                      </div>
                      <div class="flex items-center gap-1.5 text-[12px] mt-0.5 truncate">
                        <span
                          class="font-bold leading-none shrink-0"
                          :class="isCallMissed(c) ? 'text-red-500' : 'text-emerald-500 dark:text-emerald-400'"
                        >{{ c.direction === 'outgoing' ? '↗' : '↙' }}</span>
                        <span class="truncate">
                          <span
                            v-if="formatCallMetaParts(c).dateTime"
                            class="text-gray-400 dark:text-gray-500"
                          >{{ formatCallMetaParts(c).dateTime }} - </span>
                          <span :class="isCallMissed(c) ? 'text-red-500' : 'text-emerald-500 dark:text-emerald-400'">{{ formatCallMetaParts(c).statusLabel }}</span>
                        </span>
                      </div>
                    </div>
                    <button
                      v-if="!callsSelectMode"
                      type="button"
                      class="w-9 h-9 rounded-full flex items-center justify-center text-[var(--tg-blue)] hover:bg-[var(--tg-blue)]/10 transition shrink-0"
                      :title="c.type === 'video' ? $t('messenger.videoCall') : $t('messenger.voiceCall')"
                      @click.stop="startDirectCall(c.peer, c.type === 'video' ? 'video' : 'audio', c.conversation_id)"
                    >
                      <SolarIcon :name="c.type === 'video' ? 'videoLinear' : 'phone'" class="w-5 h-5" />
                    </button>
                  </div>
                </div>
                <MessengerSkeleton
                  v-if="callsLoadingMore"
                  variant="contacts"
                  :count="2"
                  class="mx-3 mb-3"
                />
              </template>
            </div>
          </template>

          <!-- NEW CALL CONTACT PICKER -->
          <template v-else-if="view === 'newCall'">
            <div class="px-3 pt-3 pb-2 shrink-0">
              <div class="relative flex items-center">
                <SolarIcon name="search" class="w-4 h-4 text-gray-400 absolute start-3 pointer-events-none" />
                <input
                  v-model="newCallQuery"
                  type="text"
                  class="w-full h-9 ps-9 pe-8 rounded-xl bg-white dark:bg-[#17212b] text-[13px] text-gray-900 dark:text-gray-100 placeholder:text-gray-400 outline-none border border-black/[0.06] dark:border-white/[0.06]"
                  :placeholder="$t('messenger.searchPlaceholder')"
                />
                <button
                  v-if="newCallQuery"
                  type="button"
                  class="absolute end-2 w-5 h-5 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  @click="newCallQuery = ''"
                >
                  <SolarIcon name="close" class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div class="flex-1 min-h-0 overflow-y-auto custom-scrollbar pb-5">
              <div v-if="!newCallContacts.length" class="px-6 py-12 text-center text-[13px] text-gray-400">
                {{ $t('messenger.noContacts') }}
              </div>
              <div v-else class="tg-card mx-3 overflow-hidden">
                <button
                  v-for="(ct, idx) in newCallContacts"
                  :key="ct.id"
                  type="button"
                  class="w-full flex items-center gap-3 px-3.5 py-2.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition text-start"
                  :class="{ 'border-b border-black/[0.05] dark:border-white/[0.06]': idx < newCallContacts.length - 1 }"
                  @click="openCallPicker(ct.contact_user, null, ct.name)"
                >
                  <MessengerAvatar :user="ct.contact_user" size="md" />
                  <div class="flex-1 min-w-0">
                    <div class="text-[14px] font-semibold text-gray-900 dark:text-gray-100 truncate">
                      {{ ct.name || callPeerName(ct.contact_user) }}
                    </div>
                    <div v-if="ct.contact_user?.username" class="text-[12px] text-gray-400 truncate" dir="ltr">
                      @{{ ct.contact_user.username }}
                    </div>
                  </div>
                  <SolarIcon name="phone" class="w-4 h-4 text-[var(--tg-blue)] shrink-0 opacity-80" />
                </button>
              </div>
            </div>
          </template>

          <!-- SETTINGS (Telegram-style) -->
          <template v-else-if="view === 'settings'">
            <!-- Compact Telegram-style Account Card -->
            <div class="tg-card mx-3 mt-3 mb-3 overflow-hidden">
              <button
                type="button"
                class="menu-profile w-full flex items-center gap-3 px-4 py-3 hover:bg-black/[0.04] dark:hover:bg-white/[0.04] transition text-start"
                @click="openProfileFromSettings"
              >
                <MessengerAvatar :user="userInfo" size="md" :online="true" />
                <div class="flex-1 min-w-0">
                  <div class="text-[15px] font-semibold text-gray-900 dark:text-gray-100 truncate">{{ myName }}</div>
                  <div class="text-[12.5px] text-[#707579] dark:text-[#8b95a0] truncate mt-0.5 flex items-center gap-1.5">
                    <span v-if="userInfo?.username" dir="ltr">@{{ userInfo.username }}</span>
                    <span v-else-if="userInfo?.mobile" dir="ltr" class="msg-plain-nums">{{ displayMobile }}</span>
                    <span v-else>{{ $t('messenger.online') }}</span>
                  </div>
                </div>
                <span class="text-[12px] font-medium text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] flex-shrink-0">{{ $t('messenger.editProfile') }}</span>
                <svg class="w-4 h-4 text-gray-300 dark:text-gray-500 rtl:rotate-180 flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
              </button>
            </div>

            <div
              v-for="(group, gIdx) in settingsGroups"
              :key="'sg-' + gIdx"
              class="tg-card mx-3 mb-3"
            >
              <button
                v-for="(row, idx) in group"
                :key="row.key"
                type="button"
                @click="row.action()"
                :class="['menu-row', idx === group.length - 1 ? '' : 'border-b border-black/[0.06] dark:border-white/[0.06]']"
              >
                <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" :style="{ backgroundColor: row.bg, color: row.color }">
                  <SolarIcon :name="row.solarIcon" class="w-[15px] h-[15px]" />
                </span>
                <span class="menu-row-label">{{ $t(row.label) }}</span>
                <span v-if="row.trailing" class="text-[13px] text-[#707579]">{{ row.trailing }}</span>
                <svg v-else class="menu-row-chevron rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
              </button>
            </div>
          </template>

          <!-- CONTACTS -->
          <template v-else-if="view === 'contacts'">
            <div class="flex-1 min-h-0 flex flex-col pt-3 pb-3 mx-3">
              <div class="tg-card mb-2 overflow-hidden">
                <div class="px-3 py-2.5">
                  <div class="flex items-center gap-2">
                    <div class="relative flex-1 min-w-0">
                      <svg class="w-4 h-4 text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] absolute top-1/2 -translate-y-1/2 ltr:left-3.5 rtl:right-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                      <input
                        v-model="contactQuery"
                        :placeholder="$t('messenger.searchContacts')"
                        class="w-full ltr:pl-10 rtl:pr-10 pe-3 py-1.5 text-[13px] rounded-full bg-[#f4f4f5] dark:bg-[#0e1621] border-0 focus:outline-none focus:ring-2 focus:ring-[rgba(var(--tg-blue-rgb),0.3)] text-gray-900 dark:text-gray-100 placeholder:text-[#a2acb4]"
                      />
                    </div>
                    <button
                      type="button"
                      @click="cycleContactSort"
                      class="flex-shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#f4f4f5] dark:bg-[#0e1621] text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] hover:bg-[#e8e8ea] dark:hover:bg-[#15202b] transition select-none"
                      :title="contactSortTitle"
                    >
                      <svg v-if="contactSort === 'name_asc'" class="w-[15px] h-[15px]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 19V5m0 0l-4 4m4-4l4 4"/></svg>
                      <svg v-else-if="contactSort === 'name_desc'" class="w-[15px] h-[15px]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 5v14m0 0l-4-4m4 4l4-4"/></svg>
                      <svg v-else class="w-[15px] h-[15px]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                    </button>
                  </div>
                </div>
              </div>

              <div class="tg-card mb-2 overflow-hidden">
                <button
                  v-for="(row, idx) in contactActionRows"
                  :key="row.key"
                  type="button"
                  :class="['menu-row w-full', idx < contactActionRows.length - 1 ? 'border-b border-black/[0.06] dark:border-white/[0.06]' : '']"
                  @click="row.action()"
                >
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" :style="{ backgroundColor: row.bg, color: row.color }">
                    <SolarIcon :name="row.solarIcon" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="menu-row-label">{{ $t(row.label) }}</span>
                </button>
              </div>

              <div class="tg-card flex-1 min-h-0 overflow-hidden relative flex flex-col">
                <div class="px-3 pt-2 pb-1 text-[11px] text-[#a2acb4] flex-shrink-0">{{ contactSortTitle }}</div>
                <div class="relative flex-1 min-h-0">
                  <div
                    ref="contactScroller"
                    class="contact-scroller custom-scrollbar"
                    @scroll.passive="onContactListScroll"
                  >
                  <div v-if="contactsLoading && !sortedContacts.length" class="py-1">
                    <MessengerSkeleton variant="contacts" :count="8" />
                  </div>
                  <div v-else-if="!sortedContacts.length" class="px-4 py-10 text-center text-[14px] text-[#a2acb4]">{{ contactQuery ? $t('messenger.noResults') : $t('messenger.noContacts') }}</div>
                  <div
                    v-for="(ct, idx) in sortedContacts"
                    :key="ct.id"
                    :data-contact-id="ct.id"
                    :data-contact-letter="contactLetter(ct)"
                    @contextmenu.prevent="openContactCtx($event, ct)"
                    @touchstart.passive="ctLpStart($event, ct)"
                    @touchend="ctLpEnd"
                    @touchcancel="ctLpEnd"
                    @touchmove.passive="ctLpMove"
                    :class="['contact-row w-full flex items-stretch hover:bg-black/[0.04] dark:hover:bg-white/5 cursor-pointer select-none', showInlineLetters ? 'is-lettered' : '', idx < sortedContacts.length - 1 ? 'border-b border-black/[0.06] dark:border-white/[0.06]' : '']"
                    @click="onContactClick(ct)"
                  >
                    <div class="contacts-letter-col" :class="{ 'is-open': showInlineLetters }" aria-hidden="true">
                      <span v-if="contactLetterAnchors[ct.id]" class="contacts-letter-glyph">{{ contactLetterAnchors[ct.id] }}</span>
                    </div>
                    <div class="contact-row-main flex-1 min-w-0 flex items-center gap-2.5 pe-3 py-1.5">
                    <MessengerAvatar :user="ct.contact_user" :name="ct.name" size="sm" :online="!!ct.contact_user?.is_online" />
                    <div class="flex-1 min-w-0">
                      <div class="flex items-center gap-1">
                        <span class="text-[13px] font-medium text-gray-900 dark:text-gray-100 truncate leading-snug">{{ ct.name }}</span>
                        <svg v-if="ct.is_favorite" class="w-2.5 h-2.5 text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>
                      </div>
                      <div class="text-[12px] truncate leading-snug" :class="ct.contact_user?.is_online ? 'text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)]' : 'text-[#a2acb4]'">
                        {{ contactPresenceText(ct.contact_user) }}
                      </div>
                    </div>
                    </div>
                  </div>
                  </div>
                  <div
                    v-if="showContactScrollbar"
                    ref="contactIndexRail"
                    class="contacts-scrollbar absolute inset-y-0 end-0 z-[3] select-none touch-none"
                    :class="{ 'is-dragging': indexDragging }"
                    @pointerdown.prevent="onIndexPointerDown"
                    @pointermove.prevent="onIndexPointerMove"
                    @pointerup="onIndexPointerUp"
                    @pointercancel="onIndexPointerUp"
                  >
                    <div class="contacts-scrollbar-thumb" :style="contactThumbStyle" />
                    <div
                      v-if="indexBubbleLetter"
                      :key="indexBubbleLetter"
                      class="contacts-index-bubble pointer-events-none absolute"
                      :class="{ 'is-on': indexDragging }"
                      :style="indexBubbleStyle"
                    >{{ indexBubbleLetter }}</div>
                  </div>
                </div>
              </div>
            </div>
          </template>

          <!-- RENAME CONTACT (inline, replaces contacts list) -->
          <template v-else-if="view === 'renameContact'">
            <div class="pt-3 pb-5">
              <div class="tg-card mx-3 mb-3 overflow-hidden">
                <div class="flex items-center gap-2.5 px-3 py-3 border-b border-black/[0.06] dark:border-white/[0.06]">
                  <MessengerAvatar :user="renameTarget?.contact_user" :name="renameTarget?.name" size="md" />
                  <div class="min-w-0">
                    <div class="text-[13.5px] font-medium text-gray-900 dark:text-gray-100 truncate">{{ renameTarget?.name }}</div>
                    <div v-if="renameTarget?.contact_user?.username" class="text-[12px] text-[#a2acb4] truncate" dir="ltr">@{{ renameTarget.contact_user.username }}</div>
                  </div>
                </div>
                <div class="tg-field">
                  <input
                    id="ct-rename"
                    ref="renameInput"
                    v-model="renameName"
                    class="tg-field-input"
                    placeholder=" "
                    @keydown.enter.prevent="saveRenameContact"
                  />
                  <label for="ct-rename" class="tg-field-label">{{ $t('messenger.renameContact') }}</label>
                </div>
              </div>
              <p class="px-5 text-[12.5px] text-[#a2acb4] mb-3">{{ $t('messenger.renameContactHint') }}</p>
              <div class="tg-form-footer">
                <button
                  type="button"
                  class="tg-form-btn tg-form-btn--primary tg-form-btn--full"
                  :disabled="savingRename"
                  @click="saveRenameContact"
                >
                  {{ savingRename ? '...' : $t('messenger.save') }}
                </button>
              </div>
            </div>
          </template>

          <!-- MY COMMUNITIES (groups/channels I manage) -->
          <template v-else-if="view === 'communities'">
            <div class="pt-3 pb-5">
              <div class="tg-card mx-3 mb-3 overflow-hidden">
                <MessengerSkeleton v-if="loading && !myCommunities.length" variant="users" :count="4" />
                <div v-else-if="!myCommunities.length" class="px-4 py-10 text-center text-[13px] text-[#a2acb4]">
                  {{ $t('messenger.noManagedCommunities') }}
                </div>
                <div
                  v-for="(c, idx) in myCommunities"
                  :key="c.id"
                  :class="['w-full flex items-center gap-2.5 px-3 py-2 hover:bg-black/[0.04] dark:hover:bg-white/5 transition', idx < myCommunities.length - 1 ? 'border-b border-black/[0.06] dark:border-white/[0.06]' : '']"
                >
                  <button
                    type="button"
                    class="flex-1 min-w-0 flex items-center gap-2.5 text-start"
                    @click="openManagedCommunity(c)"
                  >
                    <MessengerAvatar :src="c.avatar" :name="c.title" size="md" />
                    <div class="flex-1 min-w-0">
                      <div class="text-[13px] font-medium text-gray-900 dark:text-gray-100 truncate">{{ c.title }}</div>
                      <div class="text-[12px] text-[#a2acb4] truncate">
                        {{ c.type === 'channel' ? $t('messenger.channel') : $t('messenger.group') }}
                        <span v-if="communityRoleLabel(c)"> · {{ communityRoleLabel(c) }}</span>
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    class="p-1.5 rounded-full text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] hover:bg-[rgba(var(--tg-blue-rgb),0.1)] flex-shrink-0"
                    :title="$t('messenger.communityInfo')"
                    @click="openManagedCommunityInfo(c)"
                  >
                    <svg class="w-[15px] h-[15px]" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                  </button>
                </div>
              </div>
              <div class="tg-card mx-3 overflow-hidden">
                <button type="button" class="menu-row border-b border-black/[0.06] dark:border-white/[0.06]" @click="goCreate('group')">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(245, 158, 11, 0.14); color: #f59e0b;">
                    <SolarIcon name="usersGroupBold" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="menu-row-label">{{ $t('messenger.newGroup') }}</span>
                </button>
                <button type="button" class="menu-row" @click="goCreate('channel')">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(236, 72, 153, 0.14); color: #ec4899;">
                    <SolarIcon name="channelBold" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="menu-row-label">{{ $t('messenger.newChannel') }}</span>
                </button>
              </div>
            </div>
          </template>

          <!-- JOIN COMMUNITY -->
          <template v-else-if="view === 'joinCommunity'">
            <div class="pt-3 pb-5">
              <div class="tg-card mx-3 p-4">
                <p class="text-[13px] text-[#707579] mb-3">{{ $t('messenger.joinCommunityHint') }}</p>
                <input
                  ref="joinInput"
                  v-model="join.identifier"
                  @keydown.enter.prevent="doJoinCommunity"
                  :placeholder="$t('messenger.joinCommunityPlaceholder')"
                  class="w-full px-4 py-2.5 text-[13px] rounded-2xl bg-[#f4f4f5] dark:bg-[#0e1621] border-0 focus:ring-2 focus:ring-[rgba(var(--tg-blue-rgb),0.3)] focus:outline-none text-gray-800 dark:text-gray-100"
                  dir="ltr"
                />
                <p v-if="join.message" :class="['mt-2 text-[12px]', join.error ? 'text-red-500' : 'text-green-600']">{{ join.message }}</p>
                <button
                  type="button"
                  @click="doJoinCommunity"
                  :disabled="join.busy || join.identifier.trim().length < 2"
                  class="mt-3 w-full py-2.5 rounded-2xl bg-[var(--tg-blue)] hover:bg-[var(--tg-blue-hover)] disabled:opacity-50 text-[var(--tg-on-accent,#fff)] font-semibold text-[14px] transition"
                >
                  {{ join.busy ? '...' : $t('messenger.join') }}
                </button>
              </div>
            </div>
          </template>

          <!-- ADD CONTACT -->
          <section v-else-if="view === 'addContact'" class="pt-3 pb-0 px-0 min-h-full flex flex-col">
            <div class="tg-card mx-3 p-4 flex-1">
            <template v-if="ac.stage === 'input'">
              <p class="text-sm text-gray-500 dark:text-gray-400 mb-4">{{ $t('messenger.addContactHint') }}</p>
              <input
                ref="acInput"
                v-model="ac.identifier"
                @keydown.enter.prevent="acLookup"
                :placeholder="$t('messenger.addContactPlaceholder')"
                class="w-full px-4 py-3 text-sm rounded-2xl bg-[#f4f4f5] dark:bg-[#0e1621] border-0 focus:ring-2 focus:ring-[var(--tg-blue)] focus:outline-none text-gray-800 dark:text-gray-100"
                dir="auto"
              />
              <p v-if="ac.message" class="mt-3 text-sm text-red-500">{{ ac.message }}</p>
            </template>

            <template v-else-if="ac.stage === 'found'">
              <div class="flex items-center gap-3 p-3 rounded-2xl bg-[#f4f4f5] dark:bg-[#0e1621] mb-4">
                <MessengerAvatar :user="ac.foundUser" size="lg" />
                <div class="min-w-0">
                  <p class="text-sm font-bold text-gray-800 dark:text-gray-100 truncate">{{ acFoundName }}</p>
                  <p v-if="ac.foundUser?.username" class="text-xs text-gray-500 truncate">@{{ ac.foundUser.username }}</p>
                </div>
              </div>
              <label class="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">{{ $t('messenger.customNameLabel') }}</label>
              <input
                v-model="ac.customName"
                :placeholder="acFoundName"
                class="w-full px-4 py-3 text-sm rounded-2xl bg-[#f4f4f5] dark:bg-[#0e1621] border-0 focus:ring-2 focus:ring-[var(--tg-blue)] focus:outline-none text-gray-800 dark:text-gray-100"
                dir="auto"
              />
              <p class="mt-1 text-xs text-gray-400">{{ $t('messenger.customNameHint') }}</p>
            </template>

            <template v-else-if="ac.stage === 'invite'">
              <div class="text-center py-2">
                <div class="mx-auto w-12 h-12 rounded-full bg-[rgba(var(--tg-blue-rgb),0.1)] flex items-center justify-center mb-3">
                  <svg class="w-6 h-6 text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/></svg>
                </div>
                <p class="text-sm text-gray-700 dark:text-gray-200 font-bold">{{ $t('messenger.notMemberTitle') }}</p>
                <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">{{ $t('messenger.notMemberInvite', { channel: $t('messenger.channel_' + ac.inviteChannel) }) }}</p>
              </div>
              <p v-if="ac.message" :class="['mt-3 text-sm text-center', ac.error ? 'text-red-500' : 'text-green-600 dark:text-green-400']">{{ ac.message }}</p>
            </template>
            </div>

            <div class="tg-form-footer mt-3">
              <template v-if="ac.stage === 'input'">
                <button
                  type="button"
                  class="tg-form-btn tg-form-btn--primary tg-form-btn--full"
                  :disabled="ac.busy || ac.identifier.trim().length < 2"
                  @click="acLookup"
                >
                  <span class="inline-flex items-center justify-center gap-2">
                    <svg v-if="ac.busy" class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg>
                    {{ $t('messenger.continue') }}
                  </span>
                </button>
              </template>
              <template v-else-if="ac.stage === 'found'">
                <button type="button" class="tg-form-btn tg-form-btn--muted" :disabled="ac.busy" @click="acReset">{{ $t('messenger.back') }}</button>
                <button type="button" class="tg-form-btn tg-form-btn--primary tg-form-btn--grow" :disabled="ac.busy" @click="acConfirmAdd">
                  <span class="inline-flex items-center justify-center gap-2">
                    <svg v-if="ac.busy" class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg>
                    {{ $t('messenger.saveContact') }}
                  </span>
                </button>
              </template>
              <template v-else-if="ac.stage === 'invite'">
                <button type="button" class="tg-form-btn tg-form-btn--muted" @click="acReset">{{ $t('messenger.back') }}</button>
                <button type="button" class="tg-form-btn tg-form-btn--primary tg-form-btn--grow" :disabled="ac.busy" @click="acConfirmInvite">
                  <span class="inline-flex items-center justify-center gap-2">
                    <svg v-if="ac.busy" class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg>
                    {{ $t('messenger.sendInvite') }}
                  </span>
                </button>
              </template>
            </div>
          </section>

          <!-- EDIT PROFILE (Telegram-style) -->
          <section v-else-if="view === 'profile'" class="pb-5">
            <div class="mx-3 mt-3 mb-3 rounded-2xl bg-white dark:bg-[#17212b] px-4 py-5 flex flex-col items-center text-center shadow-sm">
              <div class="relative mb-3">
                <button
                  type="button"
                  class="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--tg-blue-rgb),0.5)]"
                  @click="openMyAvatarViewer"
                >
                  <MessengerAvatar :user="userInfo" size="xl" />
                </button>
                <button
                  type="button"
                  class="absolute bottom-2 end-2 z-[5] w-7 h-7 rounded-full bg-[var(--tg-blue)] text-[var(--tg-on-accent,#fff)] shadow-md flex items-center justify-center border-2 border-white dark:border-[#17212b] hover:bg-[var(--tg-blue-hover)] transition translate-x-0.5 translate-y-0.5"
                  :title="$t('messenger.changePhoto')"
                  @click="$refs.avatarInput.click()"
                >
                  <svg v-if="!uploading" class="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M9 2 7.17 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3.17L15 2H9Zm3 15a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4Z" />
                  </svg>
                  <svg v-else class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg>
                </button>
                <input ref="avatarInput" type="file" accept="image/*" class="hidden" @change="onAvatarChange" />
              </div>
              <div class="text-[16px] font-bold text-gray-900 dark:text-gray-100 truncate max-w-full">
                {{ `${form.first_name || ''} ${form.last_name || ''}`.trim() || myFullName }}
              </div>
              <div v-if="form.username || userInfo?.mobile" class="mt-0.5 flex flex-wrap items-center justify-center gap-1.5 text-[13px] text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)]">
                <span v-if="form.username" dir="ltr">@{{ form.username }}</span>
                <span v-if="form.username && userInfo?.mobile" class="opacity-50" aria-hidden="true">|</span>
                <bdi v-if="userInfo?.mobile" dir="ltr" class="msg-plain-nums" style="unicode-bidi: isolate; direction: ltr;">{{ displayMobile }}</bdi>
              </div>
              <button
                v-if="userInfo?.username"
                type="button"
                class="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-medium bg-[rgba(var(--tg-blue-rgb),0.1)] text-[var(--tg-blue)] dark:bg-[rgba(var(--tg-blue-rgb),0.18)] dark:text-[var(--tg-blue-dark)] hover:bg-[rgba(var(--tg-blue-rgb),0.16)] transition"
                @click="onHeaderMenuAction('copy-profile-link')"
              >
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
                <span>{{ copiedMenuKey === 'profile-link' ? $t('messenger.linkCopied') : $t('messenger.copyProfileLink') }}</span>
              </button>
            </div>

            <!-- Name + bio card -->
            <div class="tg-card mx-3 mb-2">
              <div class="tg-field">
                <input id="pf-first" v-model="form.first_name" v-no-autofill="'strong'" name="messenger-first-name" class="tg-field-input" placeholder=" " />
                <label for="pf-first" class="tg-field-label">{{ $t('messenger.firstName') }}</label>
              </div>
              <div class="tg-field">
                <input id="pf-last" v-model="form.last_name" v-no-autofill="'strong'" name="messenger-last-name" class="tg-field-input" placeholder=" " />
                <label for="pf-last" class="tg-field-label">{{ $t('messenger.lastName') }}</label>
              </div>
              <div class="tg-field">
                <textarea
                  id="pf-bio"
                  :value="form.bio"
                  rows="1"
                  wrap="off"
                  maxlength="70"
                  class="tg-field-input messenger-hline"
                  placeholder=" "
                  @keydown.enter.prevent
                  @wheel="onHlineWheel"
                  @input="onBioInput"
                ></textarea>
                <label for="pf-bio" class="tg-field-label">{{ $t('messenger.bio') }}</label>
                <span class="tg-field-counter">{{ bioCharsLeft }}</span>
              </div>
            </div>
            <p class="px-5 mb-4 text-[13px] text-[#707579] leading-snug">{{ $t('messenger.bioHelper') }}</p>

            <!-- Username section -->
            <p class="px-5 pb-1.5 text-[13px] text-[#707579]">{{ $t('messenger.username') }}</p>
            <div class="tg-card mx-3 mb-2" :class="usernameBorderClass">
              <div class="tg-field">
                <input
                  id="pf-user"
                  v-no-autofill="'strong'"
                  name="messenger-username"
                  :value="form.username"
                  class="tg-field-input"
                  dir="ltr"
                  placeholder=" "
                  maxlength="50"
                  @input="onUsernameInput"
                  @keydown.enter.prevent
                />
                <label for="pf-user" class="tg-field-label">{{ $t('messenger.username') }}</label>
              </div>
            </div>
            <p v-if="usernameStatus === 'checking'" class="px-5 mb-1 text-[13px] text-[#707579]">{{ $t('messenger.usernameChecking') }}</p>
            <p v-else-if="usernameStatus === 'available'" class="px-5 mb-1 text-[13px] text-green-600">{{ $t('messenger.usernameAvailable') }}</p>
            <p v-else-if="usernameStatus === 'taken'" class="px-5 mb-1 text-[13px] text-red-500">{{ $t('messenger.usernameTaken') }}</p>
            <p v-else-if="usernameStatus === 'invalid'" class="px-5 mb-1 text-[13px] text-red-500">{{ $t('messenger.usernameInvalid') }}</p>
            <p class="px-5 mb-3 text-[13px] text-[#707579] leading-snug">{{ $t('messenger.usernameHelper') }}</p>

            <div class="tg-form-footer">
              <button
                type="button"
                class="tg-form-btn tg-form-btn--primary tg-form-btn--full"
                :disabled="savingProfile || !canSaveProfile"
                @click="saveProfile"
              >
                {{ savingProfile ? '...' : $t('messenger.saveProfile') }}
              </button>
            </div>
          </section>

          <!-- ACTIVE SESSIONS / DEVICES (Telegram-style) -->
          <section v-else-if="view === 'devices'" class="session-view pt-1 pb-4">
            <MessengerSkeleton v-if="sessionsLoading" variant="blocked" :count="3" embedded class="mx-3" />
            <template v-else>
              <p class="session-section-label">{{ $t('profile.login.thisDevice') }}</p>
              <div v-if="currentToken" class="tg-card mx-3 mb-2 overflow-hidden">
                <div class="session-row">
                  <SessionDeviceIcon :token="currentToken" />
                  <div class="session-body">
                    <div class="session-head">
                      <span class="session-title">{{ sessionDeviceTitle(currentToken) }}</span>
                      <span class="session-online">{{ $t('profile.login.online') }}</span>
                    </div>
                    <p v-if="sessionMetaParts(currentToken).length" class="session-meta" dir="ltr">{{ sessionMetaParts(currentToken).join(' · ') }}</p>
                  </div>
                </div>
              </div>

              <template v-if="hasOtherSessions">
                <p class="session-section-label">{{ $t('profile.login.activeSessions') }}</p>
                <div class="tg-card mx-3 mb-2 overflow-hidden">
                  <div
                    v-for="(token, idx) in otherSessions"
                    :key="token.id"
                    :class="['session-row', idx < otherSessions.length - 1 ? 'session-row--bordered' : '']"
                  >
                    <SessionDeviceIcon :token="token" />
                    <div class="session-body">
                      <div class="session-head">
                        <span class="session-title">{{ sessionDeviceTitle(token) }}</span>
                        <button
                          type="button"
                          class="session-terminate-btn"
                          :title="$t('profile.login.deleteSession')"
                          :disabled="sessionTerminateLoading[token.id]"
                          @click="terminateSession(token.id)"
                        >
                          <svg v-if="!sessionTerminateLoading[token.id]" class="w-[15px] h-[15px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                          </svg>
                          <svg v-else class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" />
                            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                        </button>
                      </div>
                      <p v-if="sessionMetaParts(token, true).length" class="session-meta" dir="ltr">{{ sessionMetaParts(token, true).join(' · ') }}</p>
                    </div>
                  </div>
                </div>

                <div class="tg-card mx-3 overflow-hidden">
                  <button
                    type="button"
                    class="session-terminate-all-btn"
                    :disabled="sessionTerminateAllLoading"
                    @click="terminateAllSessions"
                  >
                    <svg v-if="sessionTerminateAllLoading" class="w-4 h-4 animate-spin flex-shrink-0" viewBox="0 0 24 24" fill="none">
                      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" />
                      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    <span>{{ $t('profile.login.terminateAllOthers') }}</span>
                  </button>
                </div>
                <p class="session-hint">{{ $t('profile.login.terminateAllHint') }}</p>
              </template>

              <div v-else class="tg-card mx-3 overflow-hidden">
                <div class="session-empty">
                  <svg class="session-empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <p class="session-empty-title">{{ $t('profile.login.noOtherSessions') }}</p>
                  <p class="session-empty-desc">{{ $t('profile.login.noOtherSessionsDesc1') }}</p>
                </div>
              </div>

              <p v-if="sessionFeedback.message" :class="['session-feedback', sessionFeedback.error ? 'is-error' : 'is-success']">
                {{ sessionFeedback.message }}
              </p>
            </template>
          </section>

          <!-- PRIVACY -->
          <section v-else-if="view === 'privacy'" class="pt-2 pb-5">
            <p class="menu-section-title">{{ $t('messenger.privacy') }}</p>
            <div class="tg-card mx-3 mb-3 overflow-hidden">
              <button
                v-for="(row, idx) in privacyRows"
                :key="row.key"
                type="button"
                :class="['menu-row w-full text-start', idx < privacyRows.length - 1 ? 'border-b border-black/[0.06] dark:border-white/[0.06]' : '']"
                @click="openPrivacyDetail(row.key)"
              >
                <span class="menu-row-label">{{ $t(row.labelKey) }}</span>
                <span class="text-[13px] text-[#a2acb4] me-1">{{ privacyRuleLabel(row.key) }}</span>
                <svg class="menu-row-chevron rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
              </button>
            </div>
            <div class="menu-settings-group mb-3">
              <div class="menu-settings-row border-b border-black/[0.06] dark:border-white/[0.06]">
                <span>{{ $t('messenger.showEmail') }}</span>
                <MessengerToggle :model-value="!!settings.show_email" @update:modelValue="toggleSetting('show_email', $event)" />
              </div>
              <div class="menu-settings-row menu-settings-row-last">
                <span>{{ $t('messenger.showProfileChat') }}</span>
                <MessengerToggle :model-value="settings.show_profile_chat !== false" @update:modelValue="toggleSetting('show_profile_chat', $event)" />
              </div>
            </div>
            <p class="menu-section-title">{{ $t('messenger.security') }}</p>
            <div class="tg-card mx-3 mb-3 overflow-hidden">
              <button type="button" class="menu-row border-b border-black/[0.06] dark:border-white/[0.06]" @click="go('passcode')">
                <span class="menu-row-label">{{ $t('messenger.passcodeLock') }}</span>
                <span class="text-[13px] text-[#a2acb4] me-1">{{ appLock.enabled ? $t('messenger.on') : $t('messenger.off') }}</span>
                <svg class="menu-row-chevron rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
              </button>
              <button type="button" class="menu-row border-b border-black/[0.06] dark:border-white/[0.06]" @click="go('e2eRecovery')">
                <span class="menu-row-label">{{ $t('messenger.e2eRecovery') }}</span>
                <span class="text-[13px] text-[#a2acb4] me-1">{{ e2eRecoveryStatusLabel }}</span>
                <svg class="menu-row-chevron rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
              </button>
              <button type="button" class="menu-row" @click="go('blocked')">
                <span class="menu-row-label">{{ $t('messenger.blockedUsers') }}</span>
                <svg class="menu-row-chevron rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
              </button>
            </div>
          </section>

          <PrivacyRulePanel
            v-else-if="view === 'privacyDetail' && privacyKey"
            ref="privacyRulePanel"
            :setting-key="privacyKey"
            @exception-mode="privacyExceptionMode = $event"
          />

          <ContactSyncPanel
            v-else-if="view === 'contactSync'"
            ref="contactSyncPanel"
            @open-user="onSyncedUserOpen"
          />

          <!-- PASSCODE LOCK -->
          <section v-else-if="view === 'passcode'" class="pt-2 pb-5">
            <template v-if="passcodeFlow.step === 'menu'">
              <template v-if="!appLock.enabled">
                <p class="px-5 pb-3 text-[13px] leading-5 text-gray-500 dark:text-gray-400">{{ $t('messenger.passcodeLockHint') }}</p>
                <div class="tg-card mx-3">
                  <button type="button" class="menu-row" @click="startEnablePasscode">
                    <span class="menu-row-label text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)]">{{ $t('messenger.enablePasscode') }}</span>
                  </button>
                </div>
              </template>
              <template v-else>
                <div class="tg-card mx-3 mb-3">
                  <button type="button" class="menu-row border-b border-black/[0.06] dark:border-white/[0.06]" @click="startChangePasscode">
                    <span class="menu-row-label">{{ $t('messenger.changePasscode') }}</span>
                    <svg class="menu-row-chevron rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                  </button>
                  <button type="button" class="menu-row border-b border-black/[0.06] dark:border-white/[0.06]" @click="go('autoLock')">
                    <span class="menu-row-label">{{ $t('messenger.autoLock') }}</span>
                    <span class="text-[13px] text-gray-400 me-1">{{ autoLockLabel }}</span>
                    <svg class="menu-row-chevron rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                  </button>
                  <div class="menu-row">
                    <span class="menu-row-label flex-1">{{ biometricToggleLabel }}</span>
                    <MessengerToggle
                      :model-value="appLock.biometricEnabled"
                      :disabled="passcodeBusy || (!biometricAvailable && !appLock.biometricEnabled)"
                      @update:modelValue="onBiometricToggle"
                    />
                  </div>
                </div>
                <p v-if="!biometricAvailable" class="px-5 pb-2 text-[12px] text-gray-400">{{ $t('messenger.biometricUnavailable') }}</p>
                <p v-if="passcodeFeedback" class="px-5 pb-2 text-[12px]" :class="passcodeFeedbackError ? 'text-red-500' : 'text-green-600 dark:text-green-400'">{{ passcodeFeedback }}</p>
                <div class="tg-card mx-3">
                  <button type="button" class="menu-row" @click="startDisablePasscode">
                    <span class="menu-row-label text-red-500">{{ $t('messenger.disablePasscode') }}</span>
                  </button>
                </div>
              </template>
            </template>

            <div v-else class="passcode-setup">
              <div class="passcode-setup__hero">
                <div class="passcode-setup__icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" d="M8 11V8a4 4 0 118 0v3" />
                    <rect x="5.5" y="11" width="13" height="9.5" rx="2.5" stroke="currentColor" stroke-width="1.75" />
                    <circle cx="12" cy="15.5" r="1.35" fill="currentColor" />
                  </svg>
                </div>
                <p class="passcode-setup__title">{{ passcodeFlowTitle }}</p>
              </div>
              <PasscodePad
                v-model="passcodeFlow.pin"
                compact
                :hint="passcodeFlowHint"
                :error="passcodeFlow.error"
                :busy="passcodeBusy"
                :biometric="false"
                :backspace-label="$t('messenger.passcodeBackspace')"
                :aria-label="$t('messenger.enterPasscode')"
                @complete="onPasscodeFlowComplete"
              />
              <button
                type="button"
                class="passcode-setup__cancel"
                :disabled="passcodeBusy"
                @click="cancelPasscodeFlow"
              >{{ $t('messenger.cancel') }}</button>
            </div>
          </section>

          <!-- E2E RECOVERY PHRASE -->
          <section v-else-if="view === 'e2eRecovery'" class="pt-2 pb-5">
            <p class="px-5 pb-3 text-[13px] leading-5 text-gray-500 dark:text-gray-400">
              {{ e2eRecoveryPageHint }}
            </p>
            <div v-if="e2eRecoveryForm.mode === 'locked'" class="tg-card mx-3 mb-3">
              <p class="px-4 py-3 text-[13px] text-gray-500 dark:text-gray-400">{{ $t('messenger.e2eRecoveryNoKeyHint') }}</p>
            </div>
            <div v-else class="tg-card mx-3 mb-3 overflow-hidden px-4 py-3">
              <label class="block text-[12px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                {{ $t('messenger.e2eRecoveryPhrase') }}
              </label>
              <input
                v-model="e2eRecoveryForm.phrase"
                type="password"
                autocomplete="new-password"
                class="w-full h-11 px-3 rounded-xl bg-[#f4f4f5] dark:bg-white/5 border-0 text-[15px] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[var(--tg-blue)]"
                :placeholder="$t('messenger.e2eRecoveryPlaceholder')"
              />
              <template v-if="e2eRecoveryForm.mode !== 'restore'">
                <label class="block text-[12px] font-medium text-gray-500 dark:text-gray-400 mt-3 mb-1">
                  {{ $t('messenger.e2eRecoveryConfirm') }}
                </label>
                <input
                  v-model="e2eRecoveryForm.confirm"
                  type="password"
                  autocomplete="new-password"
                  class="w-full h-11 px-3 rounded-xl bg-[#f4f4f5] dark:bg-white/5 border-0 text-[15px] text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[var(--tg-blue)]"
                  :placeholder="$t('messenger.e2eRecoveryConfirmPlaceholder')"
                />
              </template>
              <p v-if="e2eRecoveryForm.error" class="mt-2 text-[13px] text-red-500">{{ e2eRecoveryForm.error }}</p>
              <p v-else-if="e2eRecoveryForm.ok" class="mt-2 text-[13px] text-green-600 dark:text-green-400">{{ e2eRecoveryForm.ok }}</p>
              <button
                type="button"
                class="mt-3 w-full h-11 rounded-xl bg-[var(--tg-blue)] hover:bg-[var(--tg-blue-hover)] text-[var(--tg-on-accent,#fff)] text-[15px] font-semibold disabled:opacity-60 transition"
                :disabled="e2eRecoveryForm.busy"
                @click="submitE2eRecoveryForm"
              >
                {{ e2eRecoveryForm.busy ? $t('messenger.e2eRecoveryWorking') : e2eRecoverySubmitLabel }}
              </button>
            </div>
          </section>

          <!-- AUTO-LOCK -->
          <section v-else-if="view === 'autoLock'" class="pt-2 pb-5">
            <p class="px-5 pb-3 text-[13px] leading-5 text-gray-500 dark:text-gray-400">{{ $t('messenger.autoLockHint') }}</p>
            <div class="menu-settings-group">
              <button
                v-for="(opt, idx) in autoLockOptions"
                :key="String(opt.value)"
                type="button"
                @click="applyAutoLock(opt.value)"
                :class="['menu-settings-row menu-settings-row-btn w-full text-start', idx === autoLockOptions.length - 1 ? 'menu-settings-row-last' : '']"
              >
                <span>{{ $t(opt.labelKey) }}</span>
                <svg v-if="appLock.autoLockSeconds === opt.value" class="w-5 h-5 text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
              </button>
            </div>
          </section>

          <!-- BLOCKED -->
          <section v-else-if="view === 'blocked'" class="pt-3 pb-5">
            <div class="tg-card mx-3 overflow-hidden">
              <MessengerSkeleton v-if="blockedLoading && !blockedContacts.length" variant="blocked" :count="5" />
              <div v-else-if="!blockedContacts.length" class="px-4 py-10 text-center text-sm text-gray-400">{{ $t('messenger.noBlockedUsers') }}</div>
              <div
                v-for="(b, idx) in blockedContacts"
                :key="b.id"
                :class="['flex items-center gap-3 px-4 py-2.5 hover:bg-black/[0.04] dark:hover:bg-white/5 transition', idx < blockedContacts.length - 1 ? 'border-b border-black/[0.06] dark:border-white/[0.06]' : '']"
              >
                <MessengerAvatar :user="b.contact_user" :name="b.name" size="md" />
                <div class="flex-1 min-w-0">
                  <div class="text-sm font-bold text-gray-800 dark:text-gray-100 truncate">{{ b.name }}</div>
                  <div class="text-xs text-gray-400 truncate">@{{ b.contact_user?.username }}</div>
                </div>
                <button @click="unblock(b)" class="px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition">{{ $t('messenger.unblock') }}</button>
              </div>
            </div>
          </section>

          <!-- APPEARANCE -->
          <section v-else-if="view === 'appearance'" class="pt-2 pb-5">
            <p class="menu-section-title">{{ $t('messenger.theme') }}</p>
            <p class="px-4 pb-2 text-[12px] text-gray-500 dark:text-gray-400 leading-snug">
              {{ $t('messenger.themeAutoHint') }}
            </p>
            <div class="tg-theme-cards mx-3 mb-3">
              <button
                v-for="opt in themeSelectOptions"
                :key="opt.value"
                type="button"
                :class="['tg-theme-card', theme === opt.value ? 'is-on' : '']"
                @click="applyTheme(opt.value, $event)"
              >
                <span class="tg-theme-preview" :data-theme="opt.value" aria-hidden="true">
                  <span class="tg-theme-preview-bar" />
                  <span class="tg-theme-preview-bubbles">
                    <span class="tg-theme-preview-in" />
                    <span class="tg-theme-preview-out" />
                  </span>
                </span>
                <span class="tg-theme-card-label">{{ opt.label }}</span>
                <svg v-if="theme === opt.value" class="tg-theme-check" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
              </button>
            </div>

            <!-- Telegram-style Live Chat Preview (exact 1:1 copy of ChatArea background) -->
            <div class="tg-live-preview relative mx-3 mb-3 h-[210px] rounded-2xl overflow-hidden border border-black/[0.08] dark:border-white/10 p-3 flex flex-col justify-center gap-2" :style="liveWallpaperPreviewStyle">
              <div class="absolute inset-0 overflow-hidden pointer-events-none">
                <div class="w-full h-full" :style="liveWallpaperImageStyle" />
              </div>
              <div class="absolute inset-0 pointer-events-none" :style="liveWallpaperDimStyle" />
              <div class="absolute inset-0 pointer-events-none" :style="liveWallpaperPatternStyle" />
              <div class="absolute inset-0 pointer-events-none" :style="liveWallpaperGlowStyle" />

              <div class="relative z-10 self-start max-w-[78%] px-3 py-1.5 text-gray-900 dark:text-gray-100 shadow-sm" :style="{ backgroundColor: isPreviewDark ? chatAppearance.bubbleInDark : chatAppearance.bubbleIn, borderRadius: `${chatAppearance.bubbleRadius}px`, borderEndStartRadius: '4px', fontSize: `${chatAppearance.messageFontSize}px` }">
                {{ $t('messenger.appearancePreview1') }}
              </div>
              <div class="relative z-10 self-end max-w-[78%] px-3 py-1.5 text-gray-900 dark:text-gray-100 shadow-sm" :style="{ backgroundColor: isPreviewDark ? chatAppearance.bubbleOutDark : chatAppearance.bubbleOut, borderRadius: `${chatAppearance.bubbleRadius}px`, borderEndEndRadius: '4px', fontSize: `${chatAppearance.messageFontSize}px` }">
                {{ $t('messenger.appearancePreview2') }}
              </div>
              <div class="relative z-10 self-start max-w-[78%] px-3 py-1.5 text-gray-900 dark:text-gray-100 shadow-sm" :style="{ backgroundColor: isPreviewDark ? chatAppearance.bubbleInDark : chatAppearance.bubbleIn, borderRadius: `${chatAppearance.bubbleRadius}px`, borderEndStartRadius: '4px', fontSize: `${chatAppearance.messageFontSize}px` }">
                {{ $t('messenger.appearancePreview3') }}
              </div>
            </div>

            <!-- Ready-made Telegram Themes (2 colors: incoming + outgoing) -->
            <p class="menu-section-title">{{ $t('messenger.readyColorThemes') }}</p>
            <div class="grid grid-cols-3 gap-2 mx-3 mb-3">
              <button
                v-for="th in telegramChatThemes"
                :key="th.id"
                type="button"
                class="flex flex-col items-center gap-1.5 p-2 rounded-xl border-2 transition"
                :class="chatAppearance.bubbleOut === th.bubbleOut ? 'border-[var(--tg-blue)] bg-[rgba(var(--tg-blue-rgb),0.1)]' : 'border-transparent bg-black/[0.04] dark:bg-white/[0.05]'"
                @click="applyTelegramChatTheme(th, $event)"
              >
                <span class="w-full h-7 rounded-lg flex items-center justify-between px-1.5 shadow-inner" :style="themeSwatchStyle(th)">
                  <span class="w-3.5 h-2.5 rounded-full border border-black/10 dark:border-white/15" :style="{ backgroundColor: (th.id === 'night' || isPreviewDark) ? th.bubbleInDark : th.bubbleIn }" />
                  <span class="w-4 h-2.5 rounded-full border border-black/10 dark:border-white/15" :style="{ backgroundColor: (th.id === 'night' || isPreviewDark) ? th.bubbleOutDark : th.bubbleOut }" />
                </span>
                <span class="text-[11px] font-semibold text-gray-700 dark:text-gray-200 truncate w-full text-center">{{ $t('messenger.chatTheme_' + th.id) }}</span>
              </button>
            </div>

            <!-- Telegram-style Accent Color row -->
            <div class="flex items-center justify-center gap-2 px-4 pb-3 flex-wrap">
              <button
                v-for="ac in accentPresets"
                :key="ac.id"
                type="button"
                class="w-7 h-7 rounded-full flex items-center justify-center transition-transform active:scale-90"
                :class="chatAppearance.accentColor === ac.color ? 'ring-2 ring-offset-2 ring-[var(--tg-blue)] dark:ring-offset-[#1c242f] scale-110' : ''"
                :style="{ backgroundColor: ac.color }"
                :aria-label="ac.id"
                @click="setAccentColor(ac.color)"
              />
              <label class="w-7 h-7 rounded-full border border-dashed border-gray-400 dark:border-white/30 flex items-center justify-center cursor-pointer text-xs font-bold text-gray-500 dark:text-gray-300" :title="$t('messenger.customColor')">
                <input type="color" class="sr-only" :value="chatAppearance.accentColor" @input="setAccentColor($event.target.value)" />
                +
              </label>
            </div>

            <!-- Telegram-style Message Corners slider + quick presets -->
            <p class="menu-section-title">{{ $t('messenger.messageBubbleCorners') }}</p>
            <div class="menu-settings-group px-4 py-3">
              <div class="flex items-center justify-between gap-2 mb-2.5">
                <div class="flex items-center gap-1.5">
                  <button
                    v-for="r in [6, 12, 16, 20]"
                    :key="r"
                    type="button"
                    class="px-2 py-0.5 rounded-lg text-[11px] font-semibold tabular-nums transition"
                    :class="chatAppearance.bubbleRadius === r ? 'bg-[var(--tg-blue)] text-[var(--tg-on-accent,#fff)]' : 'bg-black/[0.06] dark:bg-white/10 text-gray-600 dark:text-gray-300'"
                    @click="setBubbleRadius(r)"
                  >{{ r }}px</button>
                </div>
                <span class="text-xs font-bold tabular-nums text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] flex-shrink-0">{{ chatAppearance.bubbleRadius }}px</span>
              </div>
              <input
                type="range"
                min="4"
                max="22"
                step="1"
                :value="chatAppearance.bubbleRadius"
                class="tg-range w-full cursor-pointer"
                :style="cornerRangeStyle"
                @input="setBubbleRadius(Number($event.target.value))"
              />
            </div>

            <!-- Message Text Size slider -->
            <p class="menu-section-title">{{ $t('messenger.messageTextSize') }}</p>
            <div class="menu-settings-group px-4 py-3">
              <div class="flex items-center justify-between gap-2 mb-2.5">
                <div class="flex items-center gap-1.5">
                  <button
                    v-for="fs in [13, 15, 17, 19]"
                    :key="fs"
                    type="button"
                    class="px-2 py-0.5 rounded-lg text-[11px] font-semibold tabular-nums transition"
                    :class="chatAppearance.messageFontSize === fs ? 'bg-[var(--tg-blue)] text-[var(--tg-on-accent,#fff)]' : 'bg-black/[0.06] dark:bg-white/10 text-gray-600 dark:text-gray-300'"
                    @click="setMessageFontSize(fs)"
                  >{{ fs }}px</button>
                </div>
                <span class="text-xs font-bold tabular-nums text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] flex-shrink-0">{{ chatAppearance.messageFontSize }}px</span>
              </div>
              <input
                type="range"
                min="12"
                max="20"
                step="1"
                :value="chatAppearance.messageFontSize"
                class="tg-range w-full cursor-pointer"
                :style="fontSizeRangeStyle"
                @input="setMessageFontSize(Number($event.target.value))"
              />
            </div>

            <p class="menu-section-title">{{ $t('messenger.animations') }}</p>
            <div class="menu-settings-group">
              <div class="menu-settings-row">
                <span>{{ $t('messenger.animations') }}</span>
                <MessengerToggle :model-value="animations" @update:modelValue="setAnimations" />
              </div>
              <div class="menu-settings-row menu-settings-row-last">
                <span>{{ $t('messenger.largeEmoji') }}</span>
                <MessengerToggle :model-value="chatAppearance.largeEmoji !== false" @update:modelValue="setLargeEmoji" />
              </div>
            </div>

            <p class="menu-section-title">{{ $t('messenger.font') }}</p>
            <div class="menu-settings-group">
              <button type="button" @click="go('fonts')" class="menu-settings-row menu-settings-row-btn menu-settings-row-last w-full text-start">
                <span class="flex items-center gap-3 min-w-0">
                  <svg class="w-[21px] h-[21px] text-[#707579] flex-shrink-0" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 7h10M4 12h16M4 17h8"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 17l3-10 3 10M16.2 14h3.6"/></svg>
                  <span class="min-w-0">
                    <span class="block">{{ $t('messenger.fonts') }}</span>
                    <span class="block text-xs text-gray-400 truncate">{{ fontsSummary }}</span>
                  </span>
                </span>
                <svg class="menu-row-chevron rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
              </button>
            </div>

            <template v-if="canMessengerFeature('wallpapers')">
              <p class="menu-section-title">{{ $t('messenger.chatBackground') }}</p>
              <div class="menu-settings-group">
                <button @click="go('wallpaper')" class="menu-settings-row menu-settings-row-btn menu-settings-row-last w-full text-start">
                  <span class="flex items-center gap-3 min-w-0">
                    <svg class="w-[21px] h-[21px] text-[#707579] flex-shrink-0" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                    <span class="min-w-0">
                      <span class="block">{{ $t('messenger.chatBackground') }}</span>
                      <span class="block text-xs text-gray-400 truncate">{{ $t('messenger.chatBackgroundHint') }}</span>
                    </span>
                  </span>
                  <svg class="menu-row-chevron rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>
              </div>
            </template>
          </section>

          <!-- FONTS (slot list) -->
          <section v-else-if="view === 'fonts'" class="pt-2 pb-5">
            <template v-for="group in fontSlotGroupedOptions" :key="group.id">
              <p class="menu-section-title">{{ group.label }}</p>
              <div class="menu-settings-group">
                <button
                  v-for="(slot, idx) in group.slots"
                  :key="slot.id"
                  type="button"
                  @click="openFontSlot(slot.id)"
                  :class="['menu-settings-row menu-settings-row-btn w-full text-start', idx === group.slots.length - 1 ? 'menu-settings-row-last' : '']"
                >
                  <span class="min-w-0">
                    <span class="block text-sm">{{ slot.label }}</span>
                    <span class="block text-xs text-gray-400 truncate" :style="{ fontFamily: slot.currentFamily }">{{ slot.currentLabel }}</span>
                  </span>
                  <svg class="menu-row-chevron rtl:rotate-180 flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>
              </div>
            </template>
            <div class="menu-settings-group">
              <button
                type="button"
                @click="resetAllFonts"
                class="menu-settings-row menu-settings-row-btn menu-settings-row-last w-full text-start"
              >
                <span class="text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)]">{{ $t('messenger.fontResetAll') }}</span>
              </button>
            </div>
          </section>

          <!-- FONT SLOT picker (replaces menu — Telegram nested settings) -->
          <section v-else-if="view === 'fontSlot'" class="pt-2 pb-5">
            <p class="px-4 pb-2 text-[12px] text-gray-500 dark:text-gray-400 leading-snug">
              {{ $t('messenger.fontSlotHint') }}
            </p>
            <div class="menu-settings-group">
              <button
                v-for="(f, idx) in fontSelectOptions"
                :key="f.value"
                type="button"
                @click="applyFontSlot(fontSlotEdit, f.value)"
                :class="['menu-settings-row menu-settings-row-btn w-full text-start', idx === fontSelectOptions.length - 1 ? 'menu-settings-row-last' : '']"
              >
                <span class="min-w-0">
                  <span class="block text-[15px]" :style="{ fontFamily: f.family }">{{ f.label }}</span>
                  <span class="block text-[12px] text-gray-400 truncate mt-0.5" :style="{ fontFamily: f.family }" dir="auto">
                    {{ $t('messenger.fontPreviewSample') }}
                  </span>
                </span>
                <svg
                  v-if="(fontSlots?.[fontSlotEdit] || 'system') === f.value"
                  class="w-5 h-5 text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.5"
                  viewBox="0 0 24 24"
                ><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
              </button>
            </div>
          </section>

          <!-- LANGUAGE -->
          <section v-else-if="view === 'language'" class="pt-2 pb-5">
            <div class="menu-settings-group">
              <button
                v-for="(l, idx) in langOptions"
                :key="l.locale"
                @click="applyLocale(l)"
                :class="['menu-settings-row w-full text-start', idx === langOptions.length - 1 ? 'menu-settings-row-last' : '']"
              >
                <span>{{ l.label }}</span>
                <svg v-if="currentLocale === l.locale" class="w-5 h-5 text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
              </button>
            </div>
          </section>

          <!-- NOTIFICATIONS -->
          <section v-else-if="view === 'notifications'" class="pt-2 pb-5">
            <p class="menu-section-title">{{ $t('messenger.notifForChatsTitle') }}</p>
            <div class="menu-settings-group">
              <button
                type="button"
                class="menu-settings-row menu-settings-row-btn w-full text-start"
                @click="go('notifPrivate')"
              >
                <span class="flex items-center gap-3 min-w-0">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(59, 130, 246, 0.14); color: #3b82f6;">
                    <SolarIcon name="user" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="flex flex-col min-w-0">
                    <span>{{ $t('messenger.autoDownloadPrivate') }}</span>
                    <span class="text-[11px] text-gray-400 truncate mt-0.5">{{ notifContextSummary('private') }}</span>
                  </span>
                </span>
                <svg class="w-4 h-4 shrink-0 opacity-40 rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
              </button>
              <button
                type="button"
                class="menu-settings-row menu-settings-row-btn w-full text-start"
                @click="go('notifGroups')"
              >
                <span class="flex items-center gap-3 min-w-0">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(16, 185, 129, 0.14); color: #10b981;">
                    <SolarIcon name="usersGroup" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="flex flex-col min-w-0">
                    <span>{{ $t('messenger.autoDownloadGroups') }}</span>
                    <span class="text-[11px] text-gray-400 truncate mt-0.5">{{ notifContextSummary('groups') }}</span>
                  </span>
                </span>
                <svg class="w-4 h-4 shrink-0 opacity-40 rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
              </button>
              <button
                type="button"
                class="menu-settings-row menu-settings-row-btn menu-settings-row-last w-full text-start"
                @click="go('notifChannels')"
              >
                <span class="flex items-center gap-3 min-w-0">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(139, 92, 246, 0.14); color: #8b5cf6;">
                    <SolarIcon name="channel" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="flex flex-col min-w-0">
                    <span>{{ $t('messenger.autoDownloadChannels') }}</span>
                    <span class="text-[11px] text-gray-400 truncate mt-0.5">{{ notifContextSummary('channels') }}</span>
                  </span>
                </span>
                <svg class="w-4 h-4 shrink-0 opacity-40 rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>

            <p class="menu-section-title mt-4">{{ $t('messenger.notifGeneralTitle') }}</p>
            <div class="menu-settings-group">
              <button
                type="button"
                class="menu-settings-row menu-settings-row-btn w-full text-start"
                @click="go('notifInChat')"
              >
                <span class="flex items-center gap-3 min-w-0">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(16, 185, 129, 0.14); color: #10b981;">
                    <SolarIcon name="volumeLoudBold" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="flex flex-col min-w-0">
                    <span>{{ $t('messenger.inChatSoundsTitle') }}</span>
                    <span class="text-[11px] text-gray-400 truncate mt-0.5">{{ notif.inChatSounds !== false && notif.soundMode !== 'off' ? $t('messenger.on') : $t('messenger.off') }}</span>
                  </span>
                </span>
                <svg class="w-4 h-4 shrink-0 opacity-40 rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
              </button>
              <div class="menu-settings-row">
                <span class="flex items-center gap-3 min-w-0">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(245, 158, 11, 0.14); color: #f59e0b;">
                    <SolarIcon name="volumeLoudBold" class="w-[15px] h-[15px]" />
                  </span>
                  <span>{{ $t('messenger.notifSound') }}</span>
                </span>
                <MessengerToggle :model-value="notif.sound" @update:modelValue="setNotif('sound', $event)" />
              </div>
              <div class="menu-settings-row menu-settings-row-last">
                <span class="flex items-center gap-3 min-w-0">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(6, 182, 212, 0.14); color: #06b6d4;">
                    <SolarIcon name="chatPlus" class="w-[15px] h-[15px]" />
                  </span>
                  <span>{{ $t('messenger.notifPreview') }}</span>
                </span>
                <MessengerToggle :model-value="notif.preview" @update:modelValue="setNotif('preview', $event)" />
              </div>
            </div>

            <p class="menu-section-title mt-4">{{ $t('messenger.browserPushTitle') }}</p>
            <div class="menu-settings-group">
              <div
                class="menu-settings-row menu-settings-row-last"
                :class="{ 'cursor-pointer hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition': browserNotifPermission !== 'granted' && browserNotifPermission !== 'unsupported' }"
                @click="browserNotifPermission !== 'granted' && browserNotifPermission !== 'unsupported' && enableBrowserNotifications()"
              >
                <span class="flex items-center gap-3 min-w-0">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(236, 72, 153, 0.14); color: #ec4899;">
                    <SolarIcon name="bell" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="flex flex-col min-w-0">
                    <span>{{ $t('messenger.browserPushLabel') }}</span>
                    <span class="text-[11px] text-gray-400 truncate mt-0.5">{{ browserNotifStatusText }}</span>
                  </span>
                </span>
                <button
                  v-if="browserNotifPermission === 'default' || browserNotifPermission === 'denied'"
                  type="button"
                  class="px-3 py-1.5 rounded-xl text-[12px] font-semibold transition active:scale-95 shrink-0"
                  :class="browserNotifPermission === 'default'
                    ? 'bg-[var(--tg-blue)] hover:bg-[var(--tg-blue-hover)] text-[var(--tg-on-accent,#fff)]'
                    : 'bg-red-500/12 text-red-500 hover:bg-red-500/20'"
                  @click.stop="enableBrowserNotifications"
                >
                  {{ browserNotifPermission === 'default' ? $t('messenger.enable') : $t('messenger.off') }}
                </button>
                <span
                  v-else
                  class="text-[12px] font-semibold shrink-0"
                  :class="browserNotifPermission === 'granted' ? 'text-emerald-500' : 'text-gray-400'"
                >
                  {{ browserNotifPermission === 'granted' ? $t('messenger.on') : $t('messenger.off') }}
                </span>
              </div>
            </div>
            <div
              v-if="browserPushDeniedHelp && browserNotifPermission === 'denied'"
              class="mt-2 px-3.5 py-2.5 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[11.5px] leading-relaxed"
            >
              {{ $t('messenger.browserPushDeniedHint') }}
            </div>
          </section>

          <!-- IN-CHAT SOUNDS SUB-PAGE -->
          <section v-else-if="view === 'notifInChat'" class="pt-2 pb-5">
            <p class="menu-section-title">{{ $t('messenger.inChatSoundsTitle') }}</p>
            <div class="menu-settings-group">
              <div class="menu-settings-row">
                <span>{{ $t('messenger.inChatSoundsToggle') }}</span>
                <MessengerToggle :model-value="notif.inChatSounds !== false" @update:modelValue="setNotif('inChatSounds', $event)" />
              </div>
              <div class="menu-settings-row">
                <span class="flex items-center gap-2 min-w-0">
                  <span>{{ $t('messenger.inChatIncoming') }}</span>
                  <button
                    type="button"
                    class="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-[rgba(var(--tg-blue-rgb),0.12)] text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] hover:opacity-85 active:scale-95 transition"
                    @click.stop="testInChatSound('incoming')"
                  >{{ $t('messenger.inChatTest') }}</button>
                </span>
                <MessengerToggle :model-value="notif.inChatIncomingSound !== false" @update:modelValue="setNotif('inChatIncomingSound', $event)" />
              </div>
              <div class="menu-settings-row menu-settings-row-last">
                <span class="flex items-center gap-2 min-w-0">
                  <span>{{ $t('messenger.inChatOutgoing') }}</span>
                  <button
                    type="button"
                    class="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-[rgba(var(--tg-blue-rgb),0.12)] text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] hover:opacity-85 active:scale-95 transition"
                    @click.stop="testInChatSound('outgoing')"
                  >{{ $t('messenger.inChatTest') }}</button>
                </span>
                <MessengerToggle :model-value="notif.inChatOutgoingSound !== false" @update:modelValue="setNotif('inChatOutgoingSound', $event)" />
              </div>
            </div>

            <p class="menu-section-title mt-4">{{ $t('messenger.soundModeTitle') }}</p>
            <div class="menu-settings-group">
              <button
                v-for="(mode, idx) in soundModeOptions()"
                :key="mode.value"
                type="button"
                class="menu-settings-row menu-settings-row-btn w-full text-start"
                :class="{ 'menu-settings-row-last': idx === soundModeOptions().length - 1 }"
                @click="setSoundMode(mode.value)"
              >
                <span>{{ $t(mode.label) }}</span>
                <SolarIcon v-if="(notif.soundMode || 'system') === mode.value" name="check" class="w-4 h-4 text-[var(--tg-blue)]" />
              </button>
            </div>

            <p class="menu-section-title mt-4">{{ $t('messenger.soundScopeTitle') }}</p>
            <div class="menu-settings-group">
              <div class="menu-settings-row">
                <span>{{ $t('messenger.autoDownloadPrivate') }}</span>
                <MessengerToggle :model-value="notif.private?.sound !== false" @update:modelValue="setNotifScopeSound('private', $event)" />
              </div>
              <div class="menu-settings-row">
                <span>{{ $t('messenger.autoDownloadGroups') }}</span>
                <MessengerToggle :model-value="notif.groups?.sound !== false" @update:modelValue="setNotifScopeSound('groups', $event)" />
              </div>
              <div class="menu-settings-row menu-settings-row-last">
                <span>{{ $t('messenger.autoDownloadChannels') }}</span>
                <MessengerToggle :model-value="notif.channels?.sound !== false" @update:modelValue="setNotifScopeSound('channels', $event)" />
              </div>
            </div>
            <p class="px-4 pt-2 text-[11px] text-gray-400 leading-relaxed">{{ $t('messenger.inChatSoundsDesc') }}</p>
          </section>

          <!-- Per-chat-type Notification settings -->
          <section
            v-else-if="view === 'notifPrivate' || view === 'notifGroups' || view === 'notifChannels'"
            class="pt-2 pb-5"
          >
            <p class="menu-section-title">{{ notifContextTitle }}</p>
            <div class="menu-settings-group">
              <div class="menu-settings-row">
                <span>{{ $t('messenger.notifShowAlerts') }}</span>
                <MessengerToggle :model-value="notifCtxFlag('enabled')" @update:modelValue="setNotifCtx('enabled', $event)" />
              </div>
              <div class="menu-settings-row" :class="{ 'opacity-45 pointer-events-none': !notifCtxFlag('enabled') }">
                <span>{{ $t('messenger.notifSound') }}</span>
                <MessengerToggle :model-value="notifCtxFlag('sound')" @update:modelValue="setNotifCtx('sound', $event)" />
              </div>
              <div class="menu-settings-row menu-settings-row-last" :class="{ 'opacity-45 pointer-events-none': !notifCtxFlag('enabled') }">
                <span>{{ $t('messenger.notifPreview') }}</span>
                <MessengerToggle :model-value="notifCtxFlag('preview')" @update:modelValue="setNotifCtx('preview', $event)" />
              </div>
            </div>
          </section>

          <!-- CHAT SETTINGS -->
          <section v-else-if="view === 'chat'" class="pt-2 pb-5">
            <p class="menu-section-title">{{ $t('messenger.chatSettings') }}</p>
            <div class="menu-settings-group">
              <div class="menu-settings-row">
                <span>{{ $t('messenger.enterToSend') }}</span>
                <MessengerToggle :model-value="!!settings.enter_to_send" @update:modelValue="toggleSetting('enter_to_send', $event)" />
              </div>
              <div class="menu-settings-row">
                <span>{{ $t('messenger.quoteWithTitle') }}</span>
                <MessengerToggle :model-value="!!settings.quote_with_title" @update:modelValue="toggleSetting('quote_with_title', $event)" />
              </div>
              <div class="menu-settings-row menu-settings-row-last">
                <span>{{ $t('messenger.forwardTapToChat') }}</span>
                <MessengerToggle :model-value="!!settings.forward_tap_to_chat" @update:modelValue="toggleSetting('forward_tap_to_chat', $event)" />
              </div>
            </div>

            <p class="menu-section-title mt-4">{{ $t('messenger.swipeActionTitle') }}</p>
            <p class="px-4 pb-2 text-[12px] text-gray-500 dark:text-gray-400 leading-snug">
              {{ $t('messenger.swipeActionHint') }}
            </p>
            <div class="menu-settings-group">
              <button
                v-for="(opt, idx) in chatSwipeOptions"
                :key="opt.value"
                type="button"
                class="menu-settings-row menu-settings-row-btn w-full text-start"
                :class="{ 'menu-settings-row-last': idx === chatSwipeOptions.length - 1 }"
                @click="setChatSwipeAction(opt.value)"
              >
                <span class="flex items-center gap-3 min-w-0">
                  <span
                    class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0"
                    :style="{ backgroundColor: opt.bg, color: opt.color }"
                  >
                    <SolarIcon :name="opt.icon" class="w-[15px] h-[15px]" />
                  </span>
                  <span>{{ $t(opt.label) }}</span>
                </span>
                <span
                  v-if="chatSwipeAction === opt.value"
                  class="w-5 h-5 rounded-full bg-[var(--tg-blue)] text-white inline-flex items-center justify-center shrink-0"
                >
                  <SolarIcon name="check" class="w-3 h-3" />
                </span>
              </button>
            </div>
          </section>

          <!-- DATA & STORAGE -->
          <section v-else-if="view === 'data'" class="pt-2 pb-5">
            <p class="menu-section-title">{{ $t('messenger.diskAndNetworkUsage') }}</p>
            <div class="menu-settings-group mb-4">
              <button
                type="button"
                class="menu-settings-row menu-settings-row-btn w-full text-start"
                @click="go('storageUsage')"
              >
                <span class="flex items-center gap-3 min-w-0">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(59, 130, 246, 0.14); color: #3b82f6;">
                    <SolarIcon name="pieChartBold" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="flex flex-col min-w-0">
                    <span>{{ $t('messenger.storageUsage') }}</span>
                    <span v-if="storageSummaryText" class="text-[11px] text-gray-400 truncate mt-0.5">{{ storageSummaryText }}</span>
                  </span>
                </span>
                <svg class="w-4 h-4 shrink-0 opacity-40 rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
              </button>
              <button
                type="button"
                class="menu-settings-row menu-settings-row-btn menu-settings-row-last w-full text-start"
                @click="go('dataUsage')"
              >
                <span class="flex items-center gap-3 min-w-0">
                  <span class="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0" style="background-color: rgba(16, 185, 129, 0.14); color: #10b981;">
                    <SolarIcon name="transferVerticalBold" class="w-[15px] h-[15px]" />
                  </span>
                  <span class="flex flex-col min-w-0">
                    <span>{{ $t('messenger.dataUsage') }}</span>
                    <span v-if="dataUsageSummaryText" class="text-[11px] text-gray-400 truncate mt-0.5">{{ dataUsageSummaryText }}</span>
                  </span>
                </span>
                <svg class="w-4 h-4 shrink-0 opacity-40 rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>

            <p class="menu-section-title">{{ $t('messenger.autoDownloadTitle') }}</p>
            <p class="px-4 pb-2 text-[12px] text-gray-500 dark:text-gray-400 leading-snug">
              {{ $t('messenger.autoDownloadHint') }}
            </p>
            <div class="menu-settings-group">
              <button
                type="button"
                class="menu-settings-row menu-settings-row-btn w-full text-start"
                @click="go('dataPrivate')"
              >
                <span class="flex flex-col min-w-0">
                  <span>{{ $t('messenger.autoDownloadPrivate') }}</span>
                  <span class="text-[11px] text-gray-400 truncate mt-0.5">{{ autoDlSummary('private') }}</span>
                </span>
                <svg class="w-4 h-4 shrink-0 opacity-40 rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
              </button>
              <button
                type="button"
                class="menu-settings-row menu-settings-row-btn w-full text-start"
                @click="go('dataGroups')"
              >
                <span class="flex flex-col min-w-0">
                  <span>{{ $t('messenger.autoDownloadGroups') }}</span>
                  <span class="text-[11px] text-gray-400 truncate mt-0.5">{{ autoDlSummary('groups') }}</span>
                </span>
                <svg class="w-4 h-4 shrink-0 opacity-40 rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
              </button>
              <button
                type="button"
                class="menu-settings-row menu-settings-row-btn menu-settings-row-last w-full text-start"
                @click="go('dataChannels')"
              >
                <span class="flex flex-col min-w-0">
                  <span>{{ $t('messenger.autoDownloadChannels') }}</span>
                  <span class="text-[11px] text-gray-400 truncate mt-0.5">{{ autoDlSummary('channels') }}</span>
                </span>
                <svg class="w-4 h-4 shrink-0 opacity-40 rtl:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>

            <p class="menu-section-title mt-4">{{ $t('messenger.autoPlayTitle') }}</p>
            <p class="px-4 pb-2 text-[12px] text-gray-500 dark:text-gray-400 leading-snug">
              {{ $t('messenger.autoPlayHint') }}
            </p>
            <div class="menu-settings-group">
              <div class="menu-settings-row">
                <span>{{ $t('messenger.autoPlayGifs') }}</span>
                <MessengerToggle :model-value="!!settings.auto_play?.gifs" @update:modelValue="toggleAutoPlay('gifs', $event)" />
              </div>
              <div class="menu-settings-row menu-settings-row-last">
                <span>{{ $t('messenger.autoPlayVideos') }}</span>
                <MessengerToggle :model-value="!!settings.auto_play?.videos" @update:modelValue="toggleAutoPlay('videos', $event)" />
              </div>
            </div>
          </section>

          <!-- Storage & Data Usage subpages -->
          <DataUsagePanel
            ref="dataUsagePanel"
            v-else-if="view === 'storageUsage' || view === 'dataUsage'"
            :mode="view === 'dataUsage' ? 'data' : 'storage'"
            @updated="refreshStorageSummary"
          />

          <!-- Auto-download context subpages -->
          <section
            v-else-if="view === 'dataPrivate' || view === 'dataGroups' || view === 'dataChannels'"
            class="pt-2 pb-5"
          >
            <p class="menu-section-title">{{ dataContextTitle }}</p>
            <p class="px-4 pb-2 text-[12px] text-gray-500 dark:text-gray-400 leading-snug">
              {{ $t('messenger.autoDownloadContextHint') }}
            </p>
            <div class="menu-settings-group">
              <div class="menu-settings-row">
                <span>{{ $t('messenger.autoDownloadPhotos') }}</span>
                <MessengerToggle :model-value="!!autoDlFlag('photos')" @update:modelValue="toggleAutoDl('photos', $event)" />
              </div>
              <div class="menu-settings-row">
                <span>{{ $t('messenger.autoDownloadVideos') }}</span>
                <MessengerToggle :model-value="!!autoDlFlag('videos')" @update:modelValue="toggleAutoDl('videos', $event)" />
              </div>
              <div class="menu-settings-row">
                <span>{{ $t('messenger.autoDownloadFiles') }}</span>
                <MessengerToggle :model-value="!!autoDlFlag('files')" @update:modelValue="toggleAutoDl('files', $event)" />
              </div>
              <div class="menu-settings-row">
                <span>{{ $t('messenger.autoDownloadVoice') }}</span>
                <MessengerToggle :model-value="!!autoDlFlag('voice')" @update:modelValue="toggleAutoDl('voice', $event)" />
              </div>
              <div class="menu-settings-row menu-settings-row-last">
                <span>{{ $t('messenger.autoDownloadAudio') }}</span>
                <MessengerToggle :model-value="!!autoDlFlag('audio')" @update:modelValue="toggleAutoDl('audio', $event)" />
              </div>
            </div>
          </section>

          <!-- HELP hub removed: FAQ / Support are external links; About stays below -->

          <!-- ABOUT -->
          <section v-else-if="view === 'about'" class="pt-2 pb-5">
            <div class="flex flex-col items-center pt-6 pb-5 px-4">
              <div class="w-20 h-20 rounded-[22px] bg-gradient-to-br from-[var(--tg-blue)] to-[var(--tg-blue-active)] shadow-lg flex items-center justify-center mb-4">
                <svg class="w-10 h-10 text-white" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2C6.48 2 2 6.05 2 11.05c0 2.78 1.35 5.26 3.47 6.95V22l3.3-1.81c.99.27 2.04.42 3.23.42 5.52 0 10-4.05 10-9.05S17.52 2 12 2zm1.1 12.2l-2.55-2.72-4.98 2.72L12.9 7.8l2.6 2.72 4.93-2.72-7.33 6.4z"/>
                </svg>
              </div>
              <h3 class="text-[18px] font-semibold text-gray-900 dark:text-white">{{ $t('messenger.title') }}</h3>
              <p class="mt-1 text-[13px] text-[#707579]">{{ $t('messenger.aboutVersion', { version: appVersion }) }}</p>
            </div>
            <div class="menu-settings-group">
              <div class="menu-settings-row">
                <span>{{ $t('messenger.aboutAppName') }}</span>
                <span class="text-[14px] text-[#707579]">Zanburak</span>
              </div>
              <div class="menu-settings-row menu-settings-row-last">
                <span>{{ $t('messenger.aboutPlatform') }}</span>
                <span class="text-[14px] text-[#707579]">Web</span>
              </div>
            </div>
            <p class="px-5 pt-2 text-[12px] text-[#a2acb4] leading-relaxed text-center">{{ $t('messenger.aboutFooter') }}</p>
          </section>

          <!-- WALLPAPER -->
          <WallpaperPicker v-else-if="view === 'wallpaper'" />

          <!-- AVATAR CROP (inline, same menu — not a modal) -->
          <template v-else-if="view === 'avatarEdit'">
            <AvatarCropEditor
              v-if="avatarEditSrc"
              class="flex-1 min-h-0"
              :image-src="avatarEditSrc"
              :uploading="uploading"
              :upload-percentage="avatarUploadPct"
              @confirm="onAvatarCropConfirm"
              @cancel="closeAvatarEdit"
            />
          </template>

          <!-- CREATE GROUP / CHANNEL (sidebar page, not bottom sheet) -->
          <CreateCommunityForm
            v-else-if="view === 'createGroup' || view === 'createChannel'"
            :kind="view === 'createChannel' ? 'channel' : 'group'"
            @created="onCommunityCreated"
          />

          <!-- PROFILE QR CODE (Telegram-style) -->
          <ProfileQrView
            v-else-if="view === 'qrCode'"
            :user-info="userInfo"
            @edit-profile="go('profile')"
          />
        </div>
      </transition>
    </div>

    <!-- Add-contact FAB (contacts view) -->
    <button
      v-if="view === 'contacts'"
      @click="goAddContact"
      class="absolute bottom-5 rtl:left-5 ltr:right-5 w-14 h-14 rounded-full bg-[var(--tg-blue)] hover:bg-[var(--tg-blue-hover)] text-[var(--tg-on-accent,#fff)] shadow-lg active:scale-95 transition flex items-center justify-center z-20"
      :title="$t('messenger.addContact')"
    >
      <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h9m5-6v6m3-3h-6"/></svg>
    </button>

    <!-- New Call FAB (calls view — hides on scroll down, shows on scroll up) -->
    <transition name="tg-fab">
      <button
        v-if="view === 'calls' && callsFabVisible && (canAudioCall || canVideoCall)"
        type="button"
        class="absolute bottom-5 rtl:left-5 ltr:right-5 w-14 h-14 rounded-full bg-[var(--tg-blue)] hover:bg-[var(--tg-blue-hover)] text-[var(--tg-on-accent,#fff)] shadow-lg active:scale-95 transition flex items-center justify-center z-20"
        :title="$t('messenger.newCall')"
        @click="go('newCall')"
      >
        <SolarIcon name="phonePlusBold" class="w-6 h-6" />
      </button>
    </transition>

    <!-- Call type picker bottom sheet (Voice vs Video) -->
    <transition name="tg-sheet">
      <div
        v-if="callPicker.open"
        class="fixed inset-0 z-[120] flex items-end justify-center bg-black/40 backdrop-blur-[2px] sm:px-3"
        @click="callPicker.open = false"
      >
        <div
          class="call-picker-sheet w-full sm:max-w-[390px] rounded-t-[24px] sm:rounded-[24px] sm:mb-4 p-4 pb-5 space-y-3.5"
          @click.stop
        >
          <div class="w-9 h-1 rounded-full bg-gray-400/40 mx-auto -mt-1 sm:hidden" />
          <div class="flex items-center gap-3 pb-2.5 border-b border-black/[0.06] dark:border-white/[0.08]">
            <MessengerAvatar :user="callPicker.peer" size="md" />
            <div class="min-w-0 flex-1">
              <div class="text-[14.5px] font-bold text-gray-900 dark:text-gray-100 truncate">
                {{ callPicker.displayName || callPeerName(callPicker.peer) }}
              </div>
              <div class="text-[12px] text-gray-500 dark:text-gray-400">
                {{ $t('messenger.chooseCallType') }}
              </div>
            </div>
          </div>
          <div class="grid gap-2" :class="(canAudioCall && canVideoCall) ? 'grid-cols-2' : 'grid-cols-1'">
            <button
              v-if="canAudioCall"
              type="button"
              class="call-glass-action call-glass-action--audio flex items-center justify-center gap-1.5 h-9 rounded-xl text-[13px] font-semibold transition active:scale-[0.97]"
              @click="startCallFromPicker('audio')"
            >
              <SolarIcon name="phone" class="w-4 h-4 shrink-0" />
              <span>{{ $t('messenger.voiceCall') }}</span>
            </button>
            <button
              v-if="canVideoCall"
              type="button"
              class="call-glass-action call-glass-action--video flex items-center justify-center gap-1.5 h-9 rounded-xl text-[13px] font-semibold transition active:scale-[0.97]"
              @click="startCallFromPicker('video')"
            >
              <SolarIcon name="videoLinear" class="w-4 h-4 shrink-0" />
              <span>{{ $t('messenger.videoCall') }}</span>
            </button>
          </div>
          <button
            type="button"
            class="w-full h-9 rounded-xl text-[12.5px] font-semibold text-gray-600 dark:text-gray-300 bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.07] dark:hover:bg-white/[0.1] transition"
            @click="callPicker.open = false"
          >
            {{ $t('messenger.cancel') }}
          </button>
        </div>
      </div>
    </transition>

    <!-- Call delete confirmation bottom sheet -->
    <transition name="tg-sheet">
      <div
        v-if="callDeleteSheet.open"
        class="fixed inset-0 z-[125] flex items-end justify-center bg-black/40 backdrop-blur-[2px] sm:px-3"
        @click="callDeleteSheet.open = false"
      >
        <div
          class="call-picker-sheet w-full sm:max-w-[390px] rounded-t-[24px] sm:rounded-[24px] sm:mb-4 p-4 pb-5 space-y-3.5"
          @click.stop
        >
          <div class="w-9 h-1 rounded-full bg-gray-400/40 mx-auto -mt-1 sm:hidden" />
          <div class="space-y-1">
            <h3 class="text-[15px] font-bold text-gray-900 dark:text-gray-100">
              {{ callDeleteSheet.all ? $t('messenger.deleteAllCalls') : $t('messenger.deleteCallsTitle') }}
            </h3>
            <p class="text-[12.5px] text-gray-500 dark:text-gray-400">
              {{ callDeleteSheet.all
                ? $t('messenger.deleteAllCallsConfirm')
                : $t('messenger.deleteSelectedCallsConfirm', { count: selectedCallUuids.length }) }}
            </p>
          </div>
          <button
            type="button"
            class="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.06] dark:hover:bg-white/[0.09] transition text-start select-none"
            role="checkbox"
            :aria-checked="callDeleteSheet.forEveryone ? 'true' : 'false'"
            @click="callDeleteSheet.forEveryone = !callDeleteSheet.forEveryone"
          >
            <span
              class="w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all duration-150"
              :class="callDeleteSheet.forEveryone
                ? 'bg-[var(--tg-blue)] text-white shadow-sm scale-100'
                : 'bg-black/[0.08] dark:bg-white/[0.12] text-transparent'"
            >
              <SolarIcon name="check" class="w-3 h-3" />
            </span>
            <span class="text-[13px] font-medium text-gray-800 dark:text-gray-200">
              {{ $t('messenger.deleteForEveryoneCalls') }}
            </span>
          </button>
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              class="h-9 rounded-xl text-[12.5px] font-semibold text-gray-700 dark:text-gray-200 bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] transition"
              :disabled="callDeleteSheet.busy"
              @click="callDeleteSheet.open = false"
            >
              {{ $t('messenger.cancel') }}
            </button>
            <button
              type="button"
              class="h-9 rounded-xl text-[12.5px] font-semibold text-white bg-red-500/90 hover:bg-red-500 backdrop-blur-md transition active:scale-[0.98] disabled:opacity-60"
              :disabled="callDeleteSheet.busy"
              @click="confirmCallDelete"
            >
              {{ $t('messenger.delete') }}
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- Call permission / privacy error toast -->
    <transition name="tg-pop">
      <div
        v-if="callsError"
        class="absolute top-16 inset-x-4 z-30 px-3.5 py-2.5 rounded-2xl bg-red-500/95 text-white text-[12.5px] font-medium shadow-lg text-center"
      >
        {{ callsError }}
      </div>
    </transition>

    <ContextMenu
      :visible="contactCtx.visible"
      :x="contactCtx.x"
      :y="contactCtx.y"
      :items="contactCtxItems"
      @select="onContactCtxSelect"
      @close="contactCtx.visible = false"
    />

    <MediaViewerOverlay
      ref="avatarViewerOverlay"
      :open="avatarViewer.open"
      :src="avatarViewer.src"
      media-type="photo"
      profile-mode
      :show-delete="hasRealAvatar"
      :show-change-photo="true"
      @close="avatarViewer.open = false"
      @delete="deleteMyAvatar"
      @change-photo="onAvatarViewerChangePhoto"
    />

    <ActionSheet
      :open="iosInstallSheet"
      :title="installSheetTitle"
      :message="installSheetMessage"
      :actions="[]"
      @close="iosInstallSheet = false"
    />
  </div>
</template>

<script>
import { useAuthStore } from '@/stores/auth'
import { useMessengerStore } from '@/stores/messenger'
import { mapState } from 'pinia'
import UAParser from 'ua-parser-js';
import axiosInstance from '@/store/axiosInstance';
import { getMyProfile, updateMyProfile, uploadProfilePic, deleteProfilePic, checkUserUsername, previewJoin } from '@/services/messenger';
import WallpaperPicker from './WallpaperPicker.vue';
import MessengerAvatar from './MessengerAvatar.vue';
import MessengerToggle from './MessengerToggle.vue';
import ContextMenu from './ContextMenu.vue';
import AvatarCropEditor from './AvatarCropEditor.vue';
import MediaViewerOverlay from './MediaViewerOverlay.vue';
import ActionSheet from './ActionSheet.vue';
import MessengerSkeleton from './MessengerSkeleton.vue';
import SessionDeviceIcon from './SessionDeviceIcon.vue';
import CreateCommunityForm from './CreateCommunityForm.vue';
import ContactSyncPanel from './ContactSyncPanel.vue';
import PrivacyRulePanel from './PrivacyRulePanel.vue';
import SolarIcon from './SolarIcon.vue';
import ProfileQrView from './ProfileQrView.vue';
import DataUsagePanel from './DataUsagePanel.vue';
import { analyzeStorageUsage, analyzeDataUsage, formatStorageBytes } from './storageUsage';
import {
  getNotificationPermissionState,
  requestNotificationPermission,
  readNotificationPrefs,
  writeNotificationPrefs,
  playNotificationSound,
  playInChatIncomingSound,
  playInChatOutgoingSound,
  unlockNotificationAudio,
  subscribeWebPush,
} from '@/utils/messengerNotifications';
import { getPushVapidPublicKey, savePushSubscription, getCallHistory, deleteCallHistory, createConversation, initiateCall, endCall } from '@/services/messenger';
import { primeCallMedia, clearPrimedCallMedia } from '@/views/components/messenger/callMedia';
import { formatCallDurationClock } from '@/views/components/messenger/callLogHelpers';
import { readChatSwipeAction, writeChatSwipeAction } from './chatSwipeSettings';
import { formatPresenceText } from '@/utils/messengerPresence';
import { shouldPeriodicSync, contactsFromCache } from '@/utils/contactSync';
import { FONTS, FONT_SLOTS, FONT_SLOT_GROUPS, ACCENT_PRESETS, TELEGRAM_CHAT_THEMES, loadChatAppearance, saveChatAppearance, fontFamily, getFontSlot, defaultFontId, shapeUiDigits } from './appearance';
import { buildWallpaperStyle, buildWallpaperImageStyle, buildWallpaperDimStyle, buildWallpaperPatternStyle, buildWallpaperGlowStyle, buildThemeSwatchStyle, saveWallpaper } from './wallpaper';
import { toSingleLine, onHorizontalWheel } from './textHelpers';
import { autoDownloadContextSummary } from './autoDownloadSettings';
import { applyThemePreference, runThemeViewTransition } from '@/utils/themePreference';
import { userProfileUrl, copyText } from './inviteLinks';
import { bindCopyOnPress } from './clipboardPress';
import { promptPwaInstallDetailed, getPwaInstallState } from '@/composables/usePwaInstall';
import PasscodePad from './PasscodePad.vue';
import {
  AUTO_LOCK_OPTIONS,
  getLockSnapshot,
  subscribeAppLock,
  enableAppLock,
  changeAppLockPin,
  disableAppLock,
  verifyAppLockPin,
  setAutoLockSeconds,
  enableBiometric,
  disableBiometric,
  isBiometricAvailable,
  detectBiometricKind,
} from './appLock';
import { avatarInitials } from './avatarInitials';

const DEFAULT_AVATAR = 'https://static.zanburak.ir/images/avatar/default.png';

const NOTIF_KEY = 'messenger_notifications';

function readNotif() {
  return readNotificationPrefs();
}

export default {
		setup() { return { authStore: useAuthStore(), messengerStore: useMessengerStore() } },
  components: { WallpaperPicker, MessengerAvatar, MessengerToggle, ContextMenu, AvatarCropEditor, MediaViewerOverlay, ActionSheet, MessengerSkeleton, SessionDeviceIcon, CreateCommunityForm, PasscodePad, ContactSyncPanel, PrivacyRulePanel, SolarIcon, ProfileQrView, DataUsagePanel },
  props: {
    contacts: { type: Array, default: () => [] },
  },
  emits: ['close', 'start-chat', 'rename-contact', 'delete-contact', 'update-contact', 'block-user', 'unblock-user', 'exit', 'request-logout', 'contact-menu', 'open-saved', 'community-created', 'select-conversation', 'open-community-info', 'open-message'],
  data() {
    return {
      view: 'root',
      profileBackTo: 'root',
      qrBackTo: 'settings',
      createBackTo: 'root',
      avatarEditSrc: '',
      avatarUploadPct: 0,
      contactQuery: '',
      indexBubbleLetter: '',
      indexBubbleY: 0,
      indexBubbleIndex: -1,
      indexDragging: false,
      indexBubbleTimer: null,
      contactScrollTop: 0,
      contactScrollHeight: 1,
      contactClientHeight: 0,
      ctLpTimer: null,
      ctLpStartPos: null,
      ctSuppressClick: false,
      contactCtx: { visible: false, x: 0, y: 0, contact: null },
      renameTarget: null,
      renameName: '',
      savingRename: false,
      join: { identifier: '', busy: false, message: '', error: false },
      form: { first_name: '', last_name: '', username: '', bio: '' },
      originalUsername: '',
      usernameStatus: '', // '' | checking | available | taken | invalid
      usernameTimer: null,
      savingProfile: false,
      uploading: false,
      ac: { stage: 'input', identifier: '', busy: false, message: '', error: false, foundUser: null, customName: '', inviteChannel: 'email' },
      theme: localStorage.getItem('theme') || 'system',
      currentLocale: localStorage.getItem('locale') || 'fa',
      themeOptions: [{ value: 'system' }, { value: 'light' }, { value: 'dark' }],
      accentPresets: ACCENT_PRESETS,
      telegramChatThemes: TELEGRAM_CHAT_THEMES,
      chatAppearance: loadChatAppearance(),
      previewTick: 0,
      nightPrevThemePref: null,
      fontOptions: FONTS,
      fontSlotEdit: null,
      langOptions: [
        { locale: 'fa', dir: 'rtl', label: 'فارسی' },
        { locale: 'en', dir: 'ltr', label: 'English' },
      ],
      notif: readNotif(),
      headerMenuOpen: false,
      avatarViewer: { open: false, src: '' },
      unbindCopy: [],
      pwaInstalling: false,
      copiedMenuKey: null,
      iosInstallSheet: false,
      installSheetKind: 'ios',
      usernameCopied: false,
      bioCopied: false,
      usernameCopiedTimer: null,
      bioCopiedTimer: null,
      sessionsLoading: false,
      accessTokens: [],
      currentToken: null,
      sessionTerminateLoading: {},
      sessionTerminateAllLoading: false,
      sessionFeedback: { message: '', error: false },
      sessionFeedbackTimer: null,
      appLock: getLockSnapshot(),
      biometricAvailable: false,
      biometricKind: detectBiometricKind(),
      passcodeBusy: false,
      passcodeFeedback: '',
      passcodeFeedbackError: false,
      passcodeFeedbackTimer: null,
      passcodeFlow: { step: 'menu', pin: '', pending: '', error: '' },
      e2eRecoveryForm: { phrase: '', confirm: '', error: '', ok: '', busy: false, mode: 'setup' },
      unsubAppLock: null,
      animations: typeof localStorage !== 'undefined' ? localStorage.getItem('messenger_animations') !== '0' : true,
      appVersion: '0.1.0',
      privacyExceptionMode: null,
      privacyKey: null, // last_seen | online | profile_photo | bio | phone
      storageSummaryText: '',
      dataUsageSummaryText: '',
      browserNotifPermission: getNotificationPermissionState(),
      browserPushDeniedHelp: false,
      chatSwipeAction: readChatSwipeAction(),
      fontsBackTo: 'settings',
      passcodeBackTo: 'privacy',
      callsBackTo: 'root',
      callHistory: [],
      callsLoading: false,
      callsLoadingMore: false,
      callsHasMore: false,
      callsNextBeforeId: null,
      callsFabVisible: true,
      callsLastScrollTop: 0,
      newCallQuery: '',
      callPicker: { open: false, peer: null, conversationId: null, displayName: '' },
      callsError: '',
      callsErrorTimer: null,
      callsSelectMode: false,
      selectedCallUuids: [],
      callsMenuOpen: false,
      callLpTimer: null,
      callLpStartPos: null,
      callLpSuppressClick: false,
      callDeleteSheet: { open: false, all: false, forEveryone: false, busy: false },
    };
  },
  computed: {
    ...mapState(useMessengerStore, ['settings', 'blockedContacts', 'font', 'fontSlots', 'conversations', 'contactsLoading', 'blockedLoading', 'loading', 'contactsSort', 'e2eRecovery']),
    ...mapState(useMessengerStore, ['canMessengerFeature']),
    isPreviewDark() {
      void this.previewTick;
      void this.theme;
      return typeof document !== 'undefined' && document.documentElement?.classList?.contains('dark');
    },
    liveWallpaperCfg() {
      void this.previewTick;
      void this.theme;
      return this.messengerStore?.effectiveWallpaper || this.messengerStore?.wallpaper;
    },
    liveWallpaperPreviewStyle() {
      void this.previewTick;
      void this.theme;
      return buildWallpaperStyle(this.liveWallpaperCfg);
    },
    liveWallpaperImageStyle() {
      void this.previewTick;
      return buildWallpaperImageStyle(this.liveWallpaperCfg, () => { this.previewTick += 1; });
    },
    liveWallpaperDimStyle() {
      void this.previewTick;
      return buildWallpaperDimStyle(this.liveWallpaperCfg);
    },
    liveWallpaperPatternStyle() {
      void this.previewTick;
      void this.theme;
      const s = buildWallpaperPatternStyle(this.liveWallpaperCfg);
      if (!s || s.display === 'none') return { display: 'none' };
      return {
        ...s,
        zIndex: '1',
        WebkitMaskSize: '165px 357px',
        maskSize: '165px 357px',
      };
    },
    liveWallpaperGlowStyle() {
      void this.previewTick;
      return buildWallpaperGlowStyle(this.liveWallpaperCfg);
    },
    cornerRangeStyle() {
      const pct = Math.max(0, Math.min(100, ((Number(this.chatAppearance.bubbleRadius) - 4) / 18) * 100));
      return {
        background: `linear-gradient(to var(--tg-range-dir, right), var(--tg-blue, #3390ec) 0%, var(--tg-blue, #3390ec) ${pct}%, rgba(120,130,140,0.22) ${pct}%, rgba(120,130,140,0.22) 100%)`,
      };
    },
    fontSizeRangeStyle() {
      const pct = Math.max(0, Math.min(100, ((Number(this.chatAppearance.messageFontSize) - 12) / 8) * 100));
      return {
        background: `linear-gradient(to var(--tg-range-dir, right), var(--tg-blue, #3390ec) 0%, var(--tg-blue, #3390ec) ${pct}%, rgba(120,130,140,0.22) ${pct}%, rgba(120,130,140,0.22) 100%)`,
      };
    },
    themeSelectOptions() {
      return this.themeOptions.map((o) => ({ value: o.value, label: this.$t('messenger.theme_' + o.value) }));
    },
    fontSelectOptions() {
      return this.fontOptions.map((f) => ({
        value: f.id,
        label: f.id === 'system' ? this.$t('messenger.font_system') : f.label,
        family: f.family,
      }));
    },
    fontSlotSelectOptions() {
      return FONT_SLOTS.map((s) => this.describeFontSlot(s));
    },
    fontSlotGroupedOptions() {
      return FONT_SLOT_GROUPS.map((g) => {
        const t = this.$t(g.labelKey);
        return {
          id: g.id,
          label: t !== g.labelKey ? t : g.id,
          slots: FONT_SLOTS.filter((s) => s.group === g.id).map((s) => this.describeFontSlot(s)),
        };
      }).filter((g) => g.slots.length);
    },
    fontsSummary() {
      const msg = this.describeFontSlot(getFontSlot('message') || FONT_SLOTS[0]);
      const menu = this.describeFontSlot(getFontSlot('menu') || FONT_SLOTS.find((s) => s.id === 'menu'));
      return `${msg.currentLabel} · ${menu.currentLabel}`;
    },
    bioCharsLeft() {
      return shapeUiDigits(70 - (this.form.bio ? this.form.bio.length : 0), 'settings');
    },
    displayMobile() {
      return shapeUiDigits(this.userInfo?.mobile || '', 'settings');
    },
    fontSlotEditTitle() {
      const slot = getFontSlot(this.fontSlotEdit);
      if (!slot) return this.$t('messenger.font');
      const t = this.$t(slot.labelKey);
      return t !== slot.labelKey ? t : slot.id;
    },
    ...mapState(useAuthStore, { userInfo: (s) => s.status.userInfo }),
    meId() {
      const u = this.userInfo;
      if (!u) return null;
      return u.id ?? u.value?.id ?? null;
    },
    avatar() {
      return this.userInfo?.profile_pic || null;
    },
    initials() {
      return avatarInitials(this.userInfo);
    },
    myName() {
      const u = this.userInfo || {};
      return (u.first_name || u.last_name) ? `${u.first_name || ''} ${u.last_name || ''}`.trim() : (u.username || '');
    },
    usernameBorderClass() {
      if (this.usernameStatus === 'available') return 'ring-1 ring-green-500/50';
      if (this.usernameStatus === 'taken' || this.usernameStatus === 'invalid') return 'ring-1 ring-red-500/50';
      return '';
    },
    canSaveProfile() {
      const u = (this.form.username || '').trim();
      if (!u) return false;
      if (u === this.originalUsername) return true;
      if (['taken', 'invalid', 'checking'].includes(this.usernameStatus)) return false;
      return this.usernameStatus === 'available';
    },
    filteredContacts() {
      const q = this.contactQuery.trim().toLowerCase();
      if (!q) return this.contacts;
      return this.contacts.filter((ct) => {
        const u = ct.contact_user || {};
        return [ct.name, u.username, u.first_name, u.last_name]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));
      });
    },
    contactSort() {
      return this.contactsSort || 'name_asc';
    },
    menuViewFills() {
      return ['avatarEdit', 'createGroup', 'createChannel', 'contacts', 'qrCode', 'calls', 'newCall'].includes(this.view);
    },
    canAudioCall() {
      return !!this.messengerStore.systemConfig?.calls?.audio_allowed;
    },
    canVideoCall() {
      return !!this.messengerStore.systemConfig?.calls?.video_allowed;
    },
    newCallContacts() {
      const q = (this.newCallQuery || '').trim().toLowerCase();
      const list = Array.isArray(this.contacts) ? this.contacts : [];
      if (!q) return list;
      return list.filter((ct) => {
        const name = (ct.name || this.callPeerName(ct.contact_user) || '').toLowerCase();
        const uname = (ct.contact_user?.username || '').toLowerCase();
        return name.includes(q) || uname.includes(q);
      });
    },
    sortedContacts() {
      const list = [...this.filteredContacts];
      if (this.contactSort === 'last_seen') {
        list.sort((a, b) => {
          const bySeen = this.contactLastSeenScore(b) - this.contactLastSeenScore(a);
          if (bySeen) return bySeen;
          return this.compareContactNames(a, b);
        });
      } else {
        const dir = this.contactSort === 'name_desc' ? -1 : 1;
        list.sort((a, b) => dir * this.compareContactNames(a, b));
      }
      return list;
    },
    contactSortShort() {
      if (this.contactSort === 'name_desc') return this.$t('messenger.sortNameDescShort');
      if (this.contactSort === 'last_seen') return this.$t('messenger.sortLastSeenShort');
      return this.$t('messenger.sortNameAscShort');
    },
    contactSortTitle() {
      if (this.contactSort === 'name_desc') return this.$t('messenger.sortByNameDesc');
      if (this.contactSort === 'last_seen') return this.$t('messenger.sortByLastSeen');
      return this.$t('messenger.sortByNameAsc');
    },
    pagedContacts() {
      return this.sortedContacts;
    },
    contactsHasMorePaged() {
      return false;
    },
    showInlineLetters() {
      return this.contactSort === 'last_seen'
        && !String(this.contactQuery || '').trim()
        && this.sortedContacts.length > 0;
    },
    contactLetterAnchors() {
      if (!this.showInlineLetters) return {};
      const map = Object.create(null);
      const seen = new Set();
      this.sortedContacts.forEach((ct) => {
        const letter = this.contactLetter(ct);
        if (seen.has(letter)) return;
        seen.add(letter);
        map[ct.id] = letter;
      });
      return map;
    },
    contactIndexMarks() {
      const marks = [];
      let prev = null;
      this.sortedContacts.forEach((ct, index) => {
        const letter = this.contactLetter(ct);
        if (letter === prev) return;
        prev = letter;
        marks.push({ letter, index });
      });
      return marks;
    },
    showContactScrollbar() {
      return this.sortedContacts.length > 1
        && this.contactScrollHeight > this.contactClientHeight + 1;
    },
    contactThumbStyle() {
      const view = this.contactClientHeight;
      const full = this.contactScrollHeight;
      if (!view || full <= view + 1) return { height: '0px' };
      const thumbH = Math.max(36, (view / full) * view);
      const maxTop = Math.max(view - thumbH, 0);
      const span = Math.max(full - view, 1);
      const top = (this.contactScrollTop / span) * maxTop;
      return {
        height: `${thumbH}px`,
        transform: `translateY(${top}px)`,
      };
    },
    indexBubbleStyle() {
      return {
        top: `${this.indexBubbleY}px`,
      };
    },
    otherSessions() {
      if (!this.accessTokens?.length || !this.currentToken) return [];
      return this.accessTokens.filter((t) => t.id !== this.currentToken.id);
    },
    hasOtherSessions() {
      return this.otherSessions.length > 0;
    },
    settingsGroups() {
      const general = [
        { key: 'privacy', label: 'messenger.privacySecurity', solarIcon: 'lockBold', color: '#64748b', bg: 'rgba(100, 116, 139, 0.14)', action: () => this.go('privacy') },
        { key: 'notifications', label: 'messenger.notifications', solarIcon: 'bellBold', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.14)', action: () => this.go('notifications') },
        { key: 'chat', label: 'messenger.chatSettings', solarIcon: 'chatPlus', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.14)', action: () => this.go('chat') },
        { key: 'data', label: 'messenger.dataAndStorage', solarIcon: 'pieChartBold', color: '#10b981', bg: 'rgba(16, 185, 129, 0.14)', action: () => this.go('data') },
        { key: 'devices', label: 'messenger.devices', solarIcon: 'qrCode', color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.14)', action: () => this.go('devices') },
      ];
      const look = [
        { key: 'appearance', label: 'messenger.appearance', solarIcon: 'wallpaper', color: '#ec4899', bg: 'rgba(236, 72, 153, 0.14)', action: () => this.go('appearance') },
        { key: 'fonts', label: 'messenger.fonts', solarIcon: 'pen', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.14)', trailing: this.fontsSummary, action: () => this.go('fonts') },
        { key: 'language', label: 'messenger.language', solarIcon: 'tuning', color: '#6366f1', bg: 'rgba(99, 102, 241, 0.14)', trailing: this.currentLocale === 'fa' ? 'فارسی' : 'English', action: () => this.go('language') },
      ];
      return [general, look];
    },
    rootRowsPrimary() {
      const rows = [];
      if (this.canMessengerFeature('saved_messages')) {
        rows.push({ key: 'saved', label: 'messenger.savedMessages', solarIcon: 'bookmarkBold', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.14)', action: () => { this.$emit('open-saved'); this.$emit('close'); } });
      }
      if (this.canMessengerFeature('contacts')) {
        rows.push({ key: 'contacts', label: 'messenger.contacts', solarIcon: 'usersGroupBold', color: '#10b981', bg: 'rgba(16, 185, 129, 0.14)', action: () => this.go('contacts') });
      }
      if (this.canMessengerFeature('groups') || this.canMessengerFeature('channels')) {
        rows.push({ key: 'communities', label: 'messenger.myCommunities', solarIcon: 'usersGroup', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.14)', action: () => this.go('communities') });
        rows.push({ key: 'joinCommunity', label: 'messenger.joinCommunity', solarIcon: 'chatPlus', color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.14)', action: () => this.go('joinCommunity') });
      }
      return rows;
    },
    rootRowsCreate() {
      const rows = [];
      if (this.canMessengerFeature('groups')) {
        rows.push({ key: 'newGroup', label: 'messenger.newGroup', solarIcon: 'usersGroupBold', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.14)', action: () => this.goCreate('group') });
      }
      if (this.canMessengerFeature('channels')) {
        rows.push({ key: 'newChannel', label: 'messenger.newChannel', solarIcon: 'channelBold', color: '#ec4899', bg: 'rgba(236, 72, 153, 0.14)', action: () => this.goCreate('channel') });
      }
      return rows;
    },
    contactActionRows() {
      const rows = [
        {
          key: 'syncContacts',
          label: 'messenger.syncContacts',
          solarIcon: 'refresh',
          color: '#10b981',
          bg: 'rgba(16, 185, 129, 0.14)',
          action: () => this.go('contactSync'),
        },
      ];
      return rows.concat(this.rootRowsCreate);
    },
    privacyRows() {
      return [
        { key: 'last_seen', labelKey: 'messenger.privacyLastSeen' },
        { key: 'online', labelKey: 'messenger.privacyOnline' },
        { key: 'profile_photo', labelKey: 'messenger.privacyProfilePhoto' },
        { key: 'bio', labelKey: 'messenger.privacyBio' },
        { key: 'phone', labelKey: 'messenger.privacyPhone' },
        { key: 'calls', labelKey: 'messenger.privacyCalls' },
      ];
    },
    myCommunities() {
      const list = Array.isArray(this.conversations) ? this.conversations : [];
      return list.filter((c) => {
        if (!c || (c.type !== 'group' && c.type !== 'channel')) return false;
        const role = c.my_role || c.pivot?.role;
        return ['owner', 'admin', 'moderator'].includes(role)
          || (this.meId && c.owner_id && Number(c.owner_id) === Number(this.meId));
      });
    },
    acFoundName() {
      const u = this.ac.foundUser;
      if (!u) return '';
      return (u.first_name || u.last_name) ? `${u.first_name || ''} ${u.last_name || ''}`.trim() : u.username || '';
    },
    acFoundInitials() {
      return avatarInitials(this.ac.foundUser);
    },
    contactCtxItems() {
      return [
        { label: this.$t('messenger.rename'), icon: 'edit', value: 'rename' },
        { label: this.$t('messenger.deleteContact'), icon: 'trash', value: 'delete', danger: true },
      ];
    },
    title() {
      if (this.view === 'fontSlot') return this.fontSlotEditTitle;
      if (this.view === 'privacyDetail' && this.privacyKey) {
        if (this.privacyExceptionMode === 'allow') return this.$t('messenger.privacyAlwaysAllow');
        if (this.privacyExceptionMode === 'deny') return this.$t('messenger.privacyNeverAllow');
        const labels = {
          last_seen: 'messenger.privacyLastSeen',
          online: 'messenger.privacyOnline',
          profile_photo: 'messenger.privacyProfilePhoto',
          bio: 'messenger.privacyBio',
          phone: 'messenger.privacyPhone',
          calls: 'messenger.privacyCalls',
        };
        return this.$t(labels[this.privacyKey] || 'messenger.privacy');
      }
      const map = {
        root: 'messenger.menu',
        calls: 'messenger.calls',
        newCall: 'messenger.newCall',
        contacts: 'messenger.contacts',
        renameContact: 'messenger.renameContact',
        communities: 'messenger.myCommunities',
        joinCommunity: 'messenger.joinCommunity',
        addContact: 'messenger.addContact',
        settings: 'messenger.settings',
        profile: 'messenger.editProfile',
        qrCode: 'messenger.qrCode',
        devices: 'messenger.devices',
        privacy: 'messenger.privacySecurity',
        privacyDetail: 'messenger.privacy',
        contactSync: 'messenger.syncContacts',
        blocked: 'messenger.blockedUsers',
        passcode: 'messenger.passcodeLock',
        e2eRecovery: 'messenger.e2eRecovery',
        autoLock: 'messenger.autoLock',
        appearance: 'messenger.appearance',
        fonts: 'messenger.fonts',
        language: 'messenger.language',
        notifications: 'messenger.notifications',
        notifInChat: 'messenger.inChatSoundsTitle',
        notifPrivate: 'messenger.autoDownloadPrivate',
        notifGroups: 'messenger.autoDownloadGroups',
        notifChannels: 'messenger.autoDownloadChannels',
        chat: 'messenger.chatSettings',
        data: 'messenger.dataAndStorage',
        storageUsage: 'messenger.storageUsage',
        dataUsage: 'messenger.dataUsage',
        dataPrivate: 'messenger.autoDownloadPrivate',
        dataGroups: 'messenger.autoDownloadGroups',
        dataChannels: 'messenger.autoDownloadChannels',
        wallpaper: 'messenger.chatBackground',
        help: 'messenger.help',
        about: 'messenger.about',
        avatarEdit: 'messenger.avatarEditTitle',
        createGroup: 'messenger.newGroup',
        createChannel: 'messenger.newChannel',
      };
      return this.$t(map[this.view] || 'messenger.menu');
    },
    notifContextKey() {
      if (this.view === 'notifPrivate') return 'private';
      if (this.view === 'notifGroups') return 'groups';
      if (this.view === 'notifChannels') return 'channels';
      return null;
    },
    notifContextTitle() {
      if (this.view === 'notifPrivate') return this.$t('messenger.autoDownloadPrivate');
      if (this.view === 'notifGroups') return this.$t('messenger.autoDownloadGroups');
      if (this.view === 'notifChannels') return this.$t('messenger.autoDownloadChannels');
      return '';
    },
    browserNotifStatusText() {
      if (this.browserNotifPermission === 'granted') return this.$t('messenger.browserPushGranted');
      if (this.browserNotifPermission === 'denied') return this.$t('messenger.browserPushDenied');
      if (this.browserNotifPermission === 'unsupported') return this.$t('messenger.browserPushUnsupported');
      return this.$t('messenger.browserPushDefault');
    },
    autoLockOptions() {
      return AUTO_LOCK_OPTIONS;
    },
    chatSwipeOptions() {
      return [
        { value: 'archive', label: 'messenger.swipeArchive', icon: 'archiveBold', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.14)' },
        { value: 'delete', label: 'messenger.swipeDelete', icon: 'trash', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.14)' },
        { value: 'mute', label: 'messenger.swipeMute', icon: 'bellOff', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.14)' },
        { value: 'read', label: 'messenger.swipeRead', icon: 'check', color: '#10b981', bg: 'rgba(16, 185, 129, 0.14)' },
        { value: 'none', label: 'messenger.swipeNone', icon: 'close', color: '#64748b', bg: 'rgba(100, 116, 139, 0.14)' },
      ];
    },
    autoLockLabel() {
      const opt = AUTO_LOCK_OPTIONS.find((o) => o.value === this.appLock.autoLockSeconds);
      return this.$t(opt?.labelKey || 'messenger.autoLock1m');
    },
    passcodeFlowTitle() {
      const step = this.passcodeFlow.step;
      if (step === 'enable' || step === 'changeNew') return this.$t('messenger.createPasscode');
      if (step === 'enableConfirm' || step === 'changeConfirm') return this.$t('messenger.reenterPasscode');
      if (step === 'disable' || step === 'changeCurrent') return this.$t('messenger.enterPasscode');
      return this.$t('messenger.passcodeLock');
    },
    passcodeFlowHint() {
      const step = this.passcodeFlow.step;
      if (step === 'enable' || step === 'changeNew') return this.$t('messenger.createPasscodeHint');
      if (step === 'enableConfirm' || step === 'changeConfirm') return this.$t('messenger.reenterPasscodeHint');
      if (step === 'disable') return this.$t('messenger.disablePasscodeHint');
      if (step === 'changeCurrent') return this.$t('messenger.enterCurrentPasscode');
      return '';
    },
    biometricToggleLabel() {
      return this.biometricKind === 'face'
        ? this.$t('messenger.unlockWithFace')
        : this.$t('messenger.unlockWithFingerprint');
    },
    e2eRecoveryStatusLabel() {
      if (this.e2eRecovery?.hasBackup) return this.$t('messenger.on');
      return this.$t('messenger.off');
    },
    e2eRecoveryPageHint() {
      if (this.e2eRecoveryForm.mode === 'restore') return this.$t('messenger.e2eRecoveryRestoreHint');
      if (this.e2eRecoveryForm.mode === 'locked') return this.$t('messenger.e2eRecoveryNoKeyHint');
      if (this.e2eRecovery?.hasBackup) return this.$t('messenger.e2eRecoveryChangeHint');
      return this.$t('messenger.e2eRecoverySetupHint');
    },
    e2eRecoverySubmitLabel() {
      if (this.e2eRecoveryForm.mode === 'restore') return this.$t('messenger.e2eRecoveryUnlock');
      if (this.e2eRecovery?.hasBackup) return this.$t('messenger.e2eRecoveryChange');
      return this.$t('messenger.e2eRecoverySave');
    },
    showHeaderMenu() {
      return ['root', 'settings', 'profile'].includes(this.view);
    },
    dataContextKey() {
      if (this.view === 'dataPrivate') return 'private';
      if (this.view === 'dataGroups') return 'groups';
      if (this.view === 'dataChannels') return 'channels';
      return null;
    },
    dataContextTitle() {
      if (this.view === 'dataPrivate') return this.$t('messenger.autoDownloadPrivate');
      if (this.view === 'dataGroups') return this.$t('messenger.autoDownloadGroups');
      if (this.view === 'dataChannels') return this.$t('messenger.autoDownloadChannels');
      return this.$t('messenger.autoDownloadTitle');
    },
    hasRealAvatar() {
      const pic = this.userInfo?.profile_pic;
      return !!pic && !pic.includes('avatar/default') && pic !== DEFAULT_AVATAR;
    },
    canInstallPwa() {
      const state = getPwaInstallState();
      return !state.isStandalone && (state.canInstall || state.isIos);
    },
    installSheetTitle() {
      if (this.installSheetKind === 'installed') return this.$t('messenger.alreadyInstalledTitle');
      if (this.installSheetKind === 'manual') return this.$t('messenger.manualInstallTitle');
      return this.$t('pwa.install.title');
    },
    installSheetMessage() {
      if (this.installSheetKind === 'installed') return this.$t('messenger.alreadyInstalledHint');
      if (this.installSheetKind === 'manual') return this.$t('messenger.manualInstallHint');
      return `${this.$t('pwa.install.iosHint')}\n\n${this.$t('pwa.install.iosSteps')}`;
    },
    headerMenuItems() {
      const edit = {
        key: 'edit-profile',
        label: this.$t('messenger.editProfile'),
        solarIcon: 'edit',
      };
      const copyLink = {
        key: 'copy-profile-link',
        label: this.copiedMenuKey === 'profile-link' ? this.$t('messenger.copied') : this.$t('messenger.copyProfileLink'),
        solarIcon: 'link',
      };
      const qr = {
        key: 'qr-code',
        label: this.$t('messenger.qrCode'),
        solarIcon: 'qrCode',
      };
      const logout = {
        key: 'logout',
        label: this.$t('user.logoutAccount'),
        solarIcon: 'logout',
        danger: true,
      };
      if (this.view === 'root') {
        const items = [];
        if (this.userInfo?.username) items.push(copyLink);
        items.push(qr, edit, logout);
        return items;
      }
      if (this.view === 'settings') {
        const items = [edit];
        if (this.userInfo?.username) items.push(copyLink);
        items.push(qr, logout);
        return items;
      }
      if (this.view === 'profile') {
        const items = [];
        if (this.userInfo?.username) items.push(copyLink);
        items.push(qr, logout);
        return items;
      }
      return [];
    },
  },
  watch: {
    contactQuery() {
      this.$nextTick(() => this.syncContactScrollMetrics());
    },
    contacts() {
      this.$nextTick(() => this.syncContactScrollMetrics());
    },
    contactSort() {
      this.$nextTick(() => this.syncContactScrollMetrics());
    },
    view(v) {
      this.headerMenuOpen = false;
      this.$nextTick(() => {
        this.setupCopyBindings();
        if (v === 'contacts') this.bindContactScroller();
        else this.unbindContactScroller();
      });
    },
  },
  beforeUnmount() {
    this.ctLpClear();
    clearTimeout(this.usernameTimer);
    this.revokeAvatarEditSrc();
    this.teardownCopyBindings();
    document.removeEventListener('click', this.onDocClickHeaderMenu, true);
    if (this.usernameCopiedTimer) clearTimeout(this.usernameCopiedTimer);
    if (this.bioCopiedTimer) clearTimeout(this.bioCopiedTimer);
    if (this.sessionFeedbackTimer) clearTimeout(this.sessionFeedbackTimer);
    if (this.passcodeFeedbackTimer) clearTimeout(this.passcodeFeedbackTimer);
    if (this.indexBubbleTimer) clearTimeout(this.indexBubbleTimer);
    document.documentElement.removeEventListener('onChangeTheme', this.onThemeChanged);
    if (typeof this.unsubAppLock === 'function') this.unsubAppLock();
    this.unbindContactScroller();
  },
  mounted() {
    document.documentElement.addEventListener('onChangeTheme', this.onThemeChanged);
    document.addEventListener('click', this.onDocClickHeaderMenu, true);
    this.setupCopyBindings();
    this.unsubAppLock = subscribeAppLock((snap) => { this.appLock = snap; });
    this.refreshBiometricAvailability();
    this.$nextTick(() => {
      if (this.view === 'contacts') this.bindContactScroller();
    });
  },
  methods: {
    // Long-press a contact on touch devices to open its context menu.
    ctLpStart(event, ct) {
      const t = event.touches && event.touches[0];
      this.ctLpStartPos = t ? { x: t.clientX, y: t.clientY } : null;
      this.ctLpClear();
      this.ctLpTimer = setTimeout(() => {
        const pos = this.ctLpStartPos || { x: 0, y: 0 };
        this.ctSuppressClick = true;
        if (navigator.vibrate) { try { navigator.vibrate(12); } catch (err) { /* noop */ } }
        this.openContactCtx({ clientX: pos.x, clientY: pos.y }, ct);
        this.ctLpTimer = null;
        setTimeout(() => { this.ctSuppressClick = false; }, 450);
      }, 480);
    },
    ctLpEnd() {
      this.ctLpClear();
    },
    ctLpMove(event) {
      if (!this.ctLpStartPos || !this.ctLpTimer) return;
      const t = event.touches && event.touches[0];
      if (!t) return;
      if (Math.abs(t.clientX - this.ctLpStartPos.x) > 10 || Math.abs(t.clientY - this.ctLpStartPos.y) > 10) this.ctLpClear();
    },
    ctLpClear() {
      if (this.ctLpTimer) {
        clearTimeout(this.ctLpTimer);
        this.ctLpTimer = null;
      }
    },
    openContactCtx(event, ct) {
      if (!ct) return;
      this.contactCtx = {
        visible: true,
        x: event.clientX || 0,
        y: event.clientY || 0,
        contact: ct,
      };
    },
    onContactCtxSelect(item) {
      const ct = this.contactCtx.contact;
      this.contactCtx.visible = false;
      if (!ct || !item) return;
      if (item.value === 'rename') this.openRenameContact(ct);
      else if (item.value === 'delete') this.$emit('delete-contact', ct.id);
    },
    onContactClick(ct) {
      if (this.ctSuppressClick) {
        this.ctSuppressClick = false;
        return;
      }
      this.$emit('start-chat', ct.contact_user);
    },
    openRenameContact(ct) {
      if (!ct?.id) return;
      this.renameTarget = ct;
      this.renameName = ct.name || '';
      this.view = 'renameContact';
      this.$nextTick(() => {
        const el = this.$refs.renameInput;
        if (el) {
          el.focus();
          el.select?.();
        }
      });
    },
    async saveRenameContact() {
      if (!this.renameTarget?.id || this.savingRename) return;
      const name = String(this.renameName || '').trim();
      this.savingRename = true;
      try {
        this.$emit('update-contact', { contactId: this.renameTarget.id, data: { name: name || null } });
        this.view = 'contacts';
        this.renameTarget = null;
        this.renameName = '';
      } finally {
        this.savingRename = false;
      }
    },
    toggleContactSort() {
      this.cycleContactSort();
    },
    cycleContactSort() {
      const order = ['name_asc', 'name_desc', 'last_seen'];
      const i = order.indexOf(this.contactSort);
      const next = order[(i < 0 ? 0 : i + 1) % order.length];
      this.messengerStore.setContactsSort(next);
      this.indexDragging = false;
      this.indexBubbleLetter = '';
      this.indexBubbleIndex = -1;
      this.$nextTick(() => {
        const scroller = this.$refs.contactScroller;
        if (scroller) scroller.scrollTop = 0;
        this.syncContactScrollMetrics();
      });
    },
    compareContactNames(a, b) {
      const locale = this.$i18n?.locale === 'fa' ? 'fa' : (this.$i18n?.locale || 'en');
      return String(a?.name || '').localeCompare(String(b?.name || ''), locale, { sensitivity: 'base', numeric: true });
    },
    contactLetter(ct) {
      const n = String(ct?.name || '').trim();
      if (!n) return '#';
      const ch = [...n][0].toUpperCase();
      if (ch && /[\p{L}\p{N}]/u.test(ch)) return ch;
      return '#';
    },
    onIndexPointerDown(e) {
      if (this.indexBubbleTimer) clearTimeout(this.indexBubbleTimer);
      this.indexDragging = true;
      try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch (err) { /* noop */ }
      this.updateIndexFromY(e.clientY);
    },
    onIndexPointerMove(e) {
      if (!this.indexDragging) return;
      this.updateIndexFromY(e.clientY);
    },
    onIndexPointerUp() {
      this.indexDragging = false;
      if (this.indexBubbleTimer) clearTimeout(this.indexBubbleTimer);
      this.indexBubbleTimer = setTimeout(() => {
        if (!this.indexDragging) {
          this.indexBubbleLetter = '';
          this.indexBubbleIndex = -1;
        }
      }, 180);
    },
    fractionOnRail(clientY) {
      const rail = this.$refs.contactIndexRail;
      if (!rail) return 0;
      const r = rail.getBoundingClientRect();
      const t = (clientY - r.top) / Math.max(r.height, 1);
      return Math.min(1, Math.max(0, t));
    },
    updateIndexFromY(clientY) {
      const rail = this.$refs.contactIndexRail;
      if (rail) {
        const r = rail.getBoundingClientRect();
        const edge = 22;
        this.indexBubbleY = Math.min(Math.max(clientY - r.top, edge), Math.max(edge, r.height - edge));
      }
      const t = this.fractionOnRail(clientY);
      if (this.contactSort === 'last_seen') {
        const last = Math.max(this.sortedContacts.length - 1, 0);
        this.scrollToSortedIndex(Math.round(t * last));
        return;
      }
      const marks = this.contactIndexMarks;
      if (!marks.length) return;
      const mark = marks[Math.round(t * (marks.length - 1))];
      if (mark) this.scrollToSortedIndex(mark.index);
    },
    scrollToSortedIndex(index) {
      const list = this.sortedContacts;
      if (!list.length) return;
      let i = Math.min(Math.max(Number(index) || 0, 0), list.length - 1);
      if (this.contactSort !== 'last_seen') {
        const letter = this.contactLetter(list[i]);
        const first = list.findIndex((ct) => this.contactLetter(ct) === letter);
        if (first >= 0) i = first;
      }
      const ct = list[i];
      this.indexBubbleIndex = i;
      this.indexBubbleLetter = this.contactLetter(ct);
      const scroller = this.$refs.contactScroller;
      if (!scroller || ct?.id == null) return;
      const rawId = String(ct.id);
      const safeId = window.CSS?.escape ? window.CSS.escape(rawId) : rawId.replace(/"/g, '');
      const el = scroller.querySelector(`[data-contact-id="${safeId}"]`);
      if (!el) return;
      const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      scroller.scrollTop = Math.min(Math.max(el.offsetTop, 0), max);
      this.syncContactScrollMetrics();
    },
    bindContactScroller() {
      this.unbindContactScroller();
      const el = this.$refs.contactScroller;
      if (!el) return;
      if (typeof ResizeObserver !== 'undefined') {
        this._contactScrollObserver = new ResizeObserver(() => this.syncContactScrollMetrics());
        this._contactScrollObserver.observe(el);
      }
      this.syncContactScrollMetrics();
    },
    unbindContactScroller() {
      if (this._contactScrollObserver) {
        this._contactScrollObserver.disconnect();
        this._contactScrollObserver = null;
      }
    },
    syncContactScrollMetrics() {
      const el = this.$refs.contactScroller;
      if (!el) return;
      this.contactScrollTop = el.scrollTop;
      this.contactScrollHeight = el.scrollHeight;
      this.contactClientHeight = el.clientHeight;
    },
    onContactListScroll() {
      this.syncContactScrollMetrics();
    },
    contactLastSeenScore(ct) {
      const u = ct?.contact_user || {};
      if (u.is_online) return Number.MAX_SAFE_INTEGER;
      if (u.last_seen) {
        const t = new Date(u.last_seen).getTime();
        return Number.isFinite(t) ? t : 0;
      }
      return 0;
    },
    onContactsScroll() {
      /* all contacts loaded */
    },
    openCalls(backTo = 'root') {
      this.callsBackTo = backTo;
      this.go('calls');
    },
    async loadCallHistory() {
      this.callsLoading = true;
      this.callsHasMore = false;
      this.callsNextBeforeId = null;
      try {
        const res = await getCallHistory({ limit: 30 });
        this.callHistory = res.data || [];
        this.callsHasMore = !!res.meta?.has_more;
        this.callsNextBeforeId = res.meta?.next_before_id ?? null;
      } catch (e) {
        this.callHistory = [];
      } finally {
        this.callsLoading = false;
      }
    },
    async loadMoreCalls() {
      if (this.callsLoadingMore || this.callsLoading || !this.callsHasMore || !this.callsNextBeforeId) return;
      this.callsLoadingMore = true;
      try {
        const res = await getCallHistory({ limit: 30, beforeId: this.callsNextBeforeId });
        const seen = new Set(this.callHistory.map((x) => x.call_uuid));
        const fresh = (res.data || []).filter((x) => x && !seen.has(x.call_uuid));
        this.callHistory = [...this.callHistory, ...fresh];
        this.callsHasMore = !!res.meta?.has_more;
        this.callsNextBeforeId = res.meta?.next_before_id ?? null;
      } catch (e) {
        /* noop */
      } finally {
        this.callsLoadingMore = false;
      }
    },
    onCallsScroll(e) {
      const el = e?.target;
      if (!el) return;
      const top = el.scrollTop || 0;
      if (top < 24) {
        this.callsFabVisible = true;
      } else if (top > this.callsLastScrollTop + 8) {
        this.callsFabVisible = false;
      } else if (top < this.callsLastScrollTop - 8) {
        this.callsFabVisible = true;
      }
      this.callsLastScrollTop = top;
      if (this.callsHasMore && !this.callsLoadingMore && (el.scrollHeight - top - el.clientHeight < 140)) {
        this.loadMoreCalls();
      }
    },
    openCallInChat(c) {
      if (!c) return;
      if (c.conversation_id && c.message_id) {
        this.$emit('open-message', {
          conversation: { id: c.conversation_id },
          messageId: c.message_id,
        });
        return;
      }
      if (c.conversation_id) {
        this.$emit('select-conversation', { id: c.conversation_id });
        return;
      }
      this.openCallPicker(c.peer, c.conversation_id);
    },
    isCallSelected(uuid) {
      return this.selectedCallUuids.includes(uuid);
    },
    enterCallSelectMode(uuid) {
      if (!uuid) return;
      this.callsSelectMode = true;
      if (!this.selectedCallUuids.includes(uuid)) {
        this.selectedCallUuids = [...this.selectedCallUuids, uuid];
      }
    },
    exitCallsSelectMode() {
      this.callsSelectMode = false;
      this.selectedCallUuids = [];
    },
    onCallRowClick(c) {
      if (this.callLpSuppressClick) {
        this.callLpSuppressClick = false;
        return;
      }
      if (this.callsSelectMode) {
        const uuid = c?.call_uuid;
        if (!uuid) return;
        if (this.selectedCallUuids.includes(uuid)) {
          this.selectedCallUuids = this.selectedCallUuids.filter((u) => u !== uuid);
          if (!this.selectedCallUuids.length) this.callsSelectMode = false;
        } else {
          this.selectedCallUuids = [...this.selectedCallUuids, uuid];
        }
        return;
      }
      this.openCallInChat(c);
    },
    onCallRowTouchStart(e, uuid) {
      const t = e.touches && e.touches[0];
      this.callLpStartPos = t ? { x: t.clientX, y: t.clientY } : null;
      this.clearCallLongPress();
      this.callLpTimer = setTimeout(() => {
        this.callLpSuppressClick = true;
        try { navigator.vibrate?.(12); } catch (err) { /* noop */ }
        this.enterCallSelectMode(uuid);
        this.callLpTimer = null;
        setTimeout(() => { this.callLpSuppressClick = false; }, 420);
      }, 450);
    },
    onCallRowTouchMove(e) {
      if (!this.callLpStartPos || !this.callLpTimer) return;
      const t = e.touches && e.touches[0];
      if (!t) return;
      if (Math.abs(t.clientX - this.callLpStartPos.x) > 10 || Math.abs(t.clientY - this.callLpStartPos.y) > 10) {
        this.clearCallLongPress();
      }
    },
    clearCallLongPress() {
      if (this.callLpTimer) {
        clearTimeout(this.callLpTimer);
        this.callLpTimer = null;
      }
    },
    openCallDeleteSheet(all = false) {
      this.callsMenuOpen = false;
      this.callDeleteSheet = {
        open: true,
        all: !!all,
        forEveryone: false,
        busy: false,
      };
    },
    async confirmCallDelete() {
      if (this.callDeleteSheet.busy) return;
      this.callDeleteSheet.busy = true;
      const isAll = !!this.callDeleteSheet.all;
      const forEveryone = !!this.callDeleteSheet.forEveryone;
      const uuids = isAll ? [] : [...this.selectedCallUuids];
      try {
        const res = await deleteCallHistory({ callUuids: uuids, all: isAll, forEveryone });
        if (isAll) {
          this.callHistory = [];
          this.callsHasMore = false;
          this.callsNextBeforeId = null;
        } else {
          const drop = new Set(uuids);
          this.callHistory = this.callHistory.filter((c) => !drop.has(c.call_uuid));
        }
        if (Array.isArray(res?.deleted_messages) && res.deleted_messages.length) {
          this.messengerStore.removeDeletedCallMessagesLocally?.(res.deleted_messages);
        }
        this.exitCallsSelectMode();
        this.callDeleteSheet.open = false;
      } catch (e) {
        this.showCallsError(e?.response?.data?.message || this.$t('messenger.callBlockedError'));
      } finally {
        this.callDeleteSheet.busy = false;
      }
    },
    callPeerName(peer) {
      if (!peer) return this.$t('messenger.user');
      const contactMatch = (this.contacts || []).find((ct) => Number(ct.contact_user?.id) === Number(peer.id));
      if (contactMatch?.name) return contactMatch.name;
      const full = `${peer.first_name || ''} ${peer.last_name || ''}`.trim();
      return full || (peer.username ? `@${peer.username}` : this.$t('messenger.user'));
    },
    isCallMissed(c) {
      const st = String(c?.status || '').toLowerCase();
      return ['missed', 'rejected', 'cancelled', 'failed', 'busy'].includes(st);
    },
    formatCallMetaParts(c) {
      const st = String(c?.status || '').toLowerCase();
      const dur = formatCallDurationClock(c?.duration_seconds);
      const isFa = this.$i18n?.locale === 'fa';
      const dateTime = this.formatCallDateTime(c?.started_at || c?.created_at || c?.ended_at, isFa);
      let statusLabel = '';
      if (st === 'missed') statusLabel = this.$t('messenger.callMissed');
      else if (st === 'rejected' || st === 'declined') statusLabel = this.$t('messenger.callRejected');
      else if (st === 'cancelled') statusLabel = this.$t('messenger.callCancelled');
      else if (st === 'busy') statusLabel = this.$t('messenger.callBusy');
      else if (st === 'failed') statusLabel = this.$t('messenger.callFailed');
      else if (dur) statusLabel = dur;
      else statusLabel = c?.type === 'video' ? this.$t('messenger.videoCall') : this.$t('messenger.voiceCall');
      return { dateTime, statusLabel };
    },
    formatCallRowMeta(c) {
      const { dateTime, statusLabel } = this.formatCallMetaParts(c);
      return dateTime ? `${dateTime} - ${statusLabel}` : statusLabel;
    },
    formatCallDateTime(iso, isFa = true) {
      if (!iso) return '';
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '';
      const locale = isFa ? 'fa-IR' : 'en-US';
      const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
      if (diffSec < 60) return isFa ? 'اکنون' : 'Just now';
      if (diffSec < 3600) {
        const mins = Math.floor(diffSec / 60);
        return isFa ? `${mins.toLocaleString('fa-IR')} دقیقه پیش` : `${mins}m ago`;
      }
      if (diffSec < 86400 && d.toDateString() === new Date().toDateString()) {
        const hrs = Math.floor(diffSec / 3600);
        return isFa ? `${hrs.toLocaleString('fa-IR')} ساعت پیش` : `${hrs}h ago`;
      }
      const timePart = d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false });
      const yest = new Date();
      yest.setDate(yest.getDate() - 1);
      if (d.toDateString() === yest.toDateString()) {
        return isFa ? `دیروز ساعت ${timePart}` : `Yesterday at ${timePart}`;
      }
      const datePart = d.toLocaleDateString(locale, { year: 'numeric', day: 'numeric', month: 'long' });
      return isFa ? `${datePart} ساعت ${timePart}` : `${datePart} at ${timePart}`;
    },
    showCallsError(msg) {
      this.callsError = msg;
      if (this.callsErrorTimer) clearTimeout(this.callsErrorTimer);
      this.callsErrorTimer = setTimeout(() => {
        this.callsError = '';
      }, 3500);
    },
    openCallPicker(peer, conversationId = null, displayName = '') {
      if (!peer) return;
      if (!this.canAudioCall && !this.canVideoCall) {
        this.showCallsError(this.$t('messenger.callBlockedError'));
        return;
      }
      if (peer.is_blocked || peer.is_blocked_between) {
        this.showCallsError(this.$t('messenger.callBlockedError'));
        return;
      }
      this.callPicker = {
        open: true,
        peer,
        conversationId: conversationId || null,
        displayName: displayName || this.callPeerName(peer),
      };
    },
    startCallFromPicker(type) {
      const { peer, conversationId } = this.callPicker;
      this.callPicker.open = false;
      this.startDirectCall(peer, type, conversationId);
    },
    async startDirectCall(peer, type = 'audio', knownConvId = null) {
      if (!peer) return;
      const allowed = type === 'video' ? this.canVideoCall : this.canAudioCall;
      if (!allowed || peer.is_blocked || peer.is_blocked_between) {
        this.showCallsError(this.$t('messenger.callBlockedError'));
        return;
      }
      if (this.messengerStore.activeCall) return;
      primeCallMedia(type);
      const tempUuid = `pending-${Date.now()}`;
      this.messengerStore.setCallMinimized(false);
      this.messengerStore.setActiveCall({
        call_uuid: tempUuid,
        conversation_id: knownConvId || null,
        type,
        status: 'ringing',
        direction: 'outgoing',
        peer,
        ice_servers: [],
        ring_timeout_seconds: 45,
        peer_muted: false,
        peer_video_enabled: type === 'video',
        _optimistic: true,
      });
      try {
        let convId = knownConvId;
        if (!convId) {
          const conv = await createConversation(peer.id);
          convId = conv?.id;
        }
        if (!convId) throw new Error('no_conv');
        const res = await initiateCall(convId, type);
        const cur = this.messengerStore.activeCall;
        if (!cur || cur.call_uuid !== tempUuid) {
          if (res?.call?.call_uuid) endCall(res.call.call_uuid, 'cancelled').catch(() => {});
          return;
        }
        if (res?.call) {
          this.messengerStore.setActiveCall({
            ...cur,
            ...res.call,
            conversation_id: convId,
            direction: 'outgoing',
            peer,
            ice_servers: Array.isArray(res.ice_servers) ? res.ice_servers : [],
            ring_timeout_seconds: Number(res.ring_timeout_seconds) || 45,
            _optimistic: false,
          });
        }
        this.$emit('close');
      } catch (e) {
        clearPrimedCallMedia();
        if (this.messengerStore.activeCall?.call_uuid === tempUuid) {
          this.messengerStore.clearActiveCall();
        }
        const msg = e?.response?.data?.message || this.$t('messenger.callBlockedError');
        this.showCallsError(msg);
      }
    },
    async enableBrowserNotifications() {
      const perm = await requestNotificationPermission({ force: true });
      this.browserNotifPermission = perm;
      if (perm === 'granted') {
        this.browserPushDeniedHelp = false;
        subscribeWebPush({
          getPublicKey: getPushVapidPublicKey,
          saveSubscription: savePushSubscription,
          force: true,
        }).catch(() => {});
      } else if (perm === 'denied') {
        this.browserPushDeniedHelp = true;
      }
    },
    setChatSwipeAction(val) {
      this.chatSwipeAction = writeChatSwipeAction(val);
    },
    async refreshStorageSummary() {
      const locale = this.$i18n?.locale || 'fa';
      try {
        const res = await analyzeStorageUsage(this.messengerStore);
        this.storageSummaryText = res?.totalBytes > 0 ? formatStorageBytes(res.totalBytes, locale) : this.$t('messenger.cacheEmpty');
      } catch (e) { /* noop */ }
      try {
        const res = await analyzeDataUsage(this.messengerStore, this.authStore?.user?.id);
        const total = (res?.totalSent || 0) + (res?.totalReceived || 0);
        this.dataUsageSummaryText = formatStorageBytes(total, locale);
      } catch (e) { /* noop */ }
    },
    go(view) {
      if (view === 'calls') {
        this.callsFabVisible = true;
        this.callsLastScrollTop = 0;
        this.loadCallHistory();
      }
      if (view === 'newCall') {
        this.newCallQuery = '';
        this.messengerStore.fetchContacts().catch(() => {});
      }
      if (view === 'contacts') {
        this.messengerStore.fetchContacts().catch(() => {});
        this.maybePeriodicContactSync();
      }
      if (view === 'contactSync') {
        this.messengerStore.fetchSyncedContacts().catch(() => {});
      }
      if (view === 'privacy' || view === 'privacyDetail') {
        this.messengerStore.fetchContacts().catch(() => {});
      }
      if (view === 'joinCommunity') {
        this.join = { identifier: '', busy: false, message: '', error: false };
      }
      if (view === 'fonts') {
        this.fontsBackTo = this.view === 'appearance' ? 'appearance' : 'settings';
      }
      if (view === 'passcode') {
        this.passcodeBackTo = this.view === 'settings' ? 'settings' : 'privacy';
      }
      if (view === 'createGroup' || view === 'createChannel') {
        if (this.view === 'contacts' || this.view === 'communities' || this.view === 'root') {
          this.createBackTo = this.view;
        } else if (!this.createBackTo) {
          this.createBackTo = 'root';
        }
      }
      this.view = view;
      if (view === 'profile' || view === 'settings') this.loadProfile();
      if (view === 'devices') this.loadSessions();
      if (view === 'blocked') this.messengerStore.fetchBlocked();
      if (view === 'passcode') {
        this.resetPasscodeFlow();
        this.refreshBiometricAvailability();
        this.appLock = getLockSnapshot();
      }
      if (view === 'e2eRecovery') this.openE2eRecoveryPage();
      if (view === 'data') this.refreshStorageSummary();
      if (view === 'notifications') this.browserNotifPermission = getNotificationPermissionState();
      if (view === 'joinCommunity') this.$nextTick(() => this.$refs.joinInput?.focus());
    },
    openProfileFromRoot() {
      this.profileBackTo = 'root';
      this.go('profile');
    },
    openProfileFromSettings() {
      this.profileBackTo = 'settings';
      this.go('profile');
    },
    openQrCode() {
      this.headerMenuOpen = false;
      this.qrBackTo = ['root', 'settings', 'profile'].includes(this.view) ? this.view : 'settings';
      this.go('qrCode');
    },
    goAddContact() {
      this.acReset();
      this.view = 'addContact';
      this.$nextTick(() => this.$refs.acInput?.focus());
    },
    goCreate(kind) {
      const view = kind === 'channel' ? 'createChannel' : 'createGroup';
      // Remember where the user came from so back restores that page.
      if (this.view === 'contacts' || this.view === 'communities' || this.view === 'root') {
        this.createBackTo = this.view;
      }
      this.view = view;
    },
    onCommunityCreated(conversation) {
      this.$emit('community-created', conversation);
      this.$emit('close');
    },
    back() {
      if (this.handleBack()) return;
      this.$emit('close');
    },
    // Step one level back within the menu. Returns true if a level was popped,
    // false when already at the menu root (so the parent can close the menu).
    handleBack() {
      if (this.callDeleteSheet.open) { this.callDeleteSheet.open = false; return true; }
      if (this.callsMenuOpen) { this.callsMenuOpen = false; return true; }
      if (this.view === 'calls' && this.callsSelectMode) {
        this.exitCallsSelectMode();
        return true;
      }
      if (this.callPicker.open) { this.callPicker.open = false; return true; }
      if (this.view === 'newCall') {
        this.view = 'calls';
        this.newCallQuery = '';
        return true;
      }
      if (this.view === 'calls') {
        if (this.callsBackTo === 'close') {
          this.callsBackTo = 'root';
          return false;
        }
        this.view = this.callsBackTo || 'root';
        this.callsBackTo = 'root';
        return true;
      }
      if (this.iosInstallSheet) { this.iosInstallSheet = false; return true; }
      if (this.headerMenuOpen) { this.headerMenuOpen = false; return true; }
      if (this.avatarViewer.open) {
        if (this.$refs.avatarViewerOverlay?.handleBack?.()) return true;
        this.avatarViewer.open = false;
        return true;
      }
      if (this.contactCtx.visible) { this.contactCtx.visible = false; return true; }
      if (this.view === 'renameContact') {
        this.view = 'contacts';
        this.renameTarget = null;
        this.renameName = '';
        return true;
      }
      if (this.view === 'blocked') { this.view = 'privacy'; return true; }
      if (this.view === 'privacyDetail') {
        if (this.$refs.privacyRulePanel?.handleBack?.()) return true;
        this.view = 'privacy';
        this.privacyKey = null;
        this.privacyExceptionMode = null;
        return true;
      }
      if (this.view === 'contactSync') {
        if (this.$refs.contactSyncPanel?.handleBack?.()) return true;
        this.view = 'contacts';
        return true;
      }
      if (this.view === 'passcode') {
        if (this.passcodeFlow.step !== 'menu') {
          this.cancelPasscodeFlow();
          return true;
        }
        this.view = this.passcodeBackTo || 'privacy';
        this.passcodeBackTo = 'privacy';
        return true;
      }
      if (this.view === 'e2eRecovery') {
        this.view = 'privacy';
        return true;
      }
      if (this.view === 'autoLock') { this.view = 'passcode'; return true; }
      if (this.view === 'addContact') {
        if (this.ac?.stage && this.ac.stage !== 'input') {
          this.acReset();
          return true;
        }
        this.view = 'contacts';
        return true;
      }
      if (this.view === 'createGroup' || this.view === 'createChannel') {
        this.view = this.createBackTo || 'root';
        this.createBackTo = 'root';
        return true;
      }
      if (this.view === 'joinCommunity' || this.view === 'communities') { this.view = 'root'; return true; }
      if (this.view === 'wallpaper') { this.view = 'appearance'; return true; }
      if (this.view === 'fontSlot') {
        this.view = 'fonts';
        this.fontSlotEdit = null;
        return true;
      }
      if (this.view === 'fonts') {
        this.view = this.fontsBackTo || 'settings';
        this.fontsBackTo = 'settings';
        return true;
      }
      if (this.view === 'storageUsage' || this.view === 'dataUsage') {
        if (this.$refs.dataUsagePanel?.handleBack?.()) return true;
        this.view = 'data';
        this.refreshStorageSummary();
        return true;
      }
      if (['notifPrivate', 'notifGroups', 'notifChannels', 'notifInChat'].includes(this.view)) {
        this.view = 'notifications';
        return true;
      }
      if (['dataPrivate', 'dataGroups', 'dataChannels'].includes(this.view)) {
        this.view = 'data';
        return true;
      }
      // Settings sub-pages → Settings (Telegram-style nesting)
      if (['devices', 'privacy', 'notifications', 'appearance', 'chat', 'data', 'language', 'about'].includes(this.view)) {
        this.view = 'settings';
        return true;
      }
      if (this.view === 'avatarEdit') {
        if (this.uploading) return true;
        this.closeAvatarEdit();
        return true;
      }
      if (this.view === 'qrCode') {
        this.view = ['root', 'settings', 'profile'].includes(this.qrBackTo) ? this.qrBackTo : 'settings';
        this.qrBackTo = 'settings';
        return true;
      }
      if (this.view === 'profile') {
        this.view = this.profileBackTo === 'settings' ? 'settings' : 'root';
        this.profileBackTo = 'root';
        return true;
      }
      if (this.view === 'settings') { this.view = 'root'; return true; }
      if (this.view !== 'root') { this.view = 'root'; return true; }
      return false;
    },
    communityRoleLabel(c) {
      const role = c?.my_role || c?.pivot?.role;
      if (role === 'owner' || (this.meId && c?.owner_id && Number(c.owner_id) === Number(this.meId))) {
        return this.$t('messenger.roleOwner');
      }
      if (role === 'admin') return this.$t('messenger.roleAdmin');
      if (role === 'moderator') return this.$t('messenger.roleModerator');
      return '';
    },
    openManagedCommunity(c) {
      this.$emit('select-conversation', c);
      this.$emit('close');
    },
    openManagedCommunityInfo(c) {
      this.$emit('select-conversation', c);
      this.$emit('open-community-info', c);
      this.$emit('close');
    },
    async doJoinCommunity() {
      const raw = String(this.join.identifier || '').trim();
      if (raw.length < 2 || this.join.busy) return;
      this.join.busy = true;
      this.join.message = '';
      this.join.error = false;
      try {
        const isUsername = raw.startsWith('@') || /^[a-zA-Z][a-zA-Z0-9_]{2,31}$/.test(raw);
        const preview = isUsername
          ? await previewJoin({ username: raw.replace(/^@/, '') })
          : await previewJoin({ code: raw.replace(/^.*\//, '').trim() });
        const conv = preview?.conversation;
        if (preview?.is_member && conv?.id) {
          this.join.message = this.$t('messenger.joinedCommunity');
          this.messengerStore.upsertConversation({ ...conv, is_preview: false });
          this.$emit('select-conversation', conv);
          this.$emit('close');
          return;
        }
        if (conv?.id) {
          this.$emit('open-join-preview', {
            conversation: conv,
            inviteCode: preview.invite_code || null,
            canPreview: !!preview.can_preview,
          });
          this.$emit('close');
        }
      } catch (e) {
        this.join.error = true;
        this.join.message = e?.response?.data?.message || this.$t('messenger.joinCommunityFailed');
      } finally {
        this.join.busy = false;
      }
    },
    contactInitials(ct) {
      const u = ct.contact_user || {};
      return avatarInitials({ ...u, name: ct.name || u.name });
    },
    async loadProfile() {
      try {
        const p = await getMyProfile();
        this.form = { first_name: p.first_name || '', last_name: p.last_name || '', username: p.username || '', bio: toSingleLine(p.bio || '') };
      } catch (e) {
        const u = this.userInfo || {};
        this.form = { first_name: u.first_name || '', last_name: u.last_name || '', username: u.username || '', bio: toSingleLine(u.bio || '') };
      }
      this.originalUsername = (this.form.username || '').trim();
      this.usernameStatus = '';
    },
    mapAccessTokens(tokens) {
      const parser = new UAParser();
      return (tokens || []).map((token) => ({
        ...token,
        device: parser.setUA(token.name).getResult(),
      }));
    },
    async loadSessions() {
      this.sessionsLoading = true;
      this.sessionFeedback = { message: '', error: false };
      try {
        const response = await axiosInstance.post('/panel/access-tokens');
        const parser = new UAParser();
        this.currentToken = {
          ...response.data.current_token,
          device: parser.setUA(response.data.current_token.name).getResult(),
        };
        this.accessTokens = this.mapAccessTokens(response.data.access_tokens);
      } catch (e) {
        this.currentToken = null;
        this.accessTokens = [];
        this.showSessionFeedback(this.$t('messenger.sessionLoadError'), true);
      } finally {
        this.sessionsLoading = false;
      }
    },
    sessionDeviceTitle(token) {
      const os = token?.device?.os || {};
      const browser = token?.device?.browser || {};
      const osLabel = [os.name, os.version].filter(Boolean).join(' ');
      const browserLabel = browser.name || '';
      if (browserLabel && osLabel) return `${browserLabel} — ${osLabel}`;
      return osLabel || browserLabel || this.$t('messenger.unknownDevice');
    },
    sessionLocation(token) {
      const info = token?.ipInfo;
      if (!info?.countryName || info.countryName.length <= 2) return '';
      return [info.cityName, info.countryName].filter(Boolean).join(', ');
    },
    sessionMetaParts(token, withLastUsed = false) {
      const parts = [];
      const loc = this.sessionLocation(token);
      if (loc) parts.push(loc);
      if (token?.ip) parts.push(token.ip);
      if (withLastUsed) parts.push(this.sessionLastUsed(token));
      return parts;
    },
    sessionLastUsed(token) {
      if (!token?.last_used_at) return this.$t('profile.login.neverUsed');
      try {
        const locale = this.currentLocale === 'fa' ? 'fa-IR' : (this.currentLocale || 'en');
        const d = new Date(token.last_used_at);
        return new Intl.DateTimeFormat(locale, {
          year: 'numeric',
          month: 'short',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        }).format(d);
      } catch (e) {
        return token.last_used_at;
      }
    },
    showSessionFeedback(message, error = false) {
      this.sessionFeedback = { message, error };
      if (this.sessionFeedbackTimer) clearTimeout(this.sessionFeedbackTimer);
      this.sessionFeedbackTimer = setTimeout(() => {
        this.sessionFeedback = { message: '', error: false };
      }, 4000);
    },
    async terminateSession(id) {
      if (!id || this.sessionTerminateLoading[id]) return;
      this.sessionTerminateLoading = { ...this.sessionTerminateLoading, [id]: true };
      try {
        const response = await axiosInstance.post('/panel/access-tokens/terminate', { id });
        this.accessTokens = this.mapAccessTokens(response.data.access_tokens);
        this.showSessionFeedback(this.$t('profile.login.terminateSuccess'));
      } catch (error) {
        if (error.response?.status === 403) {
          this.showSessionFeedback(this.$t('profile.login.securityError'), true);
        } else if (error.response?.status === 404) {
          this.showSessionFeedback(this.$t('profile.login.notFound'), true);
        } else {
          this.showSessionFeedback(this.$t('messenger.sessionTerminateError'), true);
        }
      } finally {
        this.sessionTerminateLoading = { ...this.sessionTerminateLoading, [id]: false };
      }
    },
    async terminateAllSessions() {
      if (this.sessionTerminateAllLoading) return;
      this.sessionTerminateAllLoading = true;
      try {
        const response = await axiosInstance.post('/panel/access-tokens/terminateAll');
        this.accessTokens = this.mapAccessTokens(response.data.access_tokens);
        this.showSessionFeedback(this.$t('profile.login.terminateAllSuccess'));
      } catch (error) {
        if (error.response?.status === 403) {
          this.showSessionFeedback(this.$t('profile.login.securityError'), true);
        } else {
          this.showSessionFeedback(this.$t('messenger.sessionTerminateError'), true);
        }
      } finally {
        this.sessionTerminateAllLoading = false;
      }
    },
    onUsernameInput(e) {
      const raw = String(e.target.value || '').trim().replace(/^@/, '');
      this.form.username = raw;
      e.target.value = raw;
      this.usernameStatus = '';
      clearTimeout(this.usernameTimer);
      if (!raw) return;
      // Only validate when the username actually changes from the saved one.
      if (raw === this.originalUsername) return;
      this.usernameTimer = setTimeout(() => this.checkUsername(), 1500);
    },
    async checkUsername() {
      const username = (this.form.username || '').trim();
      if (!username || username === this.originalUsername) {
        this.usernameStatus = '';
        return;
      }
      this.usernameStatus = 'checking';
      try {
        const res = await checkUserUsername(username);
        if ((this.form.username || '').trim() !== username) return;
        if (res.available) this.usernameStatus = 'available';
        else if (res.reason === 'taken') this.usernameStatus = 'taken';
        else this.usernameStatus = 'invalid';
      } catch (e) {
        if ((this.form.username || '').trim() === username) this.usernameStatus = 'invalid';
      }
    },
    onBioInput(e) {
      this.form.bio = toSingleLine(e.target.value);
    },
    onHlineWheel: onHorizontalWheel,
    async saveProfile() {
      if (!this.canSaveProfile) return;
      const username = (this.form.username || '').trim();
      if (username && username !== this.originalUsername && this.usernameStatus !== 'available') {
        await this.checkUsername();
        if (!this.canSaveProfile) return;
      }
      this.savingProfile = true;
      try {
        await updateMyProfile({
          ...this.form,
          username,
          bio: toSingleLine(this.form.bio),
        });
        this.originalUsername = username;
        this.usernameStatus = '';
        await this.authStore.getUser();
      } catch (e) { /* noop */ } finally {
        this.savingProfile = false;
      }
    },
    async onAvatarChange(e) {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file || !file.type.startsWith('image/')) return;
      this.revokeAvatarEditSrc();
      this.avatarEditSrc = URL.createObjectURL(file);
      this.avatarUploadPct = 0;
      this.view = 'avatarEdit';
    },
    revokeAvatarEditSrc() {
      if (this.avatarEditSrc && this.avatarEditSrc.startsWith('blob:')) {
        URL.revokeObjectURL(this.avatarEditSrc);
      }
      this.avatarEditSrc = '';
    },
    closeAvatarEdit() {
      if (this.uploading) return;
      this.revokeAvatarEditSrc();
      this.avatarUploadPct = 0;
      this.view = 'profile';
    },
    async onAvatarCropConfirm(file) {
      if (!file || this.uploading) return;
      this.uploading = true;
      this.avatarUploadPct = 0;
      try {
        await uploadProfilePic(file, {
          onUploadProgress: (evt) => {
            if (!evt.total) return;
            this.avatarUploadPct = Math.min(100, Math.round((evt.loaded / evt.total) * 100));
          },
        });
        this.avatarUploadPct = 100;
        await this.authStore.getUser();
        const me = this.userInfo;
        if (me?.id) {
          this.messengerStore.applyPresence({
            userId: me.id,
            profilePic: me.profile_pic,
            firstName: me.first_name,
            lastName: me.last_name,
            username: me.username,
          });
        }
        this.revokeAvatarEditSrc();
        this.view = 'profile';
      } catch (err) { /* noop */ } finally {
        this.uploading = false;
        this.avatarUploadPct = 0;
      }
    },
    // ---- Inline add-contact ----
    acReset() {
      this.ac = { stage: 'input', identifier: '', busy: false, message: '', error: false, foundUser: null, customName: '', inviteChannel: 'email' };
    },
    async acLookup() {
      const id = this.ac.identifier.trim();
      if (id.length < 2 || this.ac.busy) return;
      this.ac.busy = true;
      this.ac.message = '';
      this.ac.error = false;
      try {
        const res = await this.messengerStore.lookupContactAction(id);
        if (res.status === 'found') {
          this.ac.foundUser = res.user;
          this.ac.customName = '';
          this.ac.stage = 'found';
        } else if (res.status === 'self') {
          this.ac.error = true;
          this.ac.message = this.$t('messenger.cannotAddSelf');
        } else if (res.status === 'can_invite') {
          this.ac.inviteChannel = res.channel || 'email';
          this.ac.stage = 'invite';
        } else {
          this.ac.error = true;
          this.ac.message = this.$t('messenger.userNotFoundInvalid');
        }
      } catch (e) {
        this.ac.error = true;
        this.ac.message = e?.response?.data?.message || this.$t('messenger.sendError');
      } finally {
        this.ac.busy = false;
      }
    },
    async acConfirmAdd() {
      if (!this.ac.foundUser || this.ac.busy) return;
      this.ac.busy = true;
      try {
        const user = this.ac.foundUser;
        await this.messengerStore.addContactAction({
          contactUserId: user.id,
          name: this.ac.customName.trim() || null,
        });
        this.view = 'contacts';
        this.acReset();
      } catch (e) {
        this.ac.error = true;
        this.ac.message = e?.response?.data?.message || this.$t('messenger.sendError');
      } finally {
        this.ac.busy = false;
      }
    },
    async acConfirmInvite() {
      if (this.ac.busy) return;
      this.ac.busy = true;
      this.ac.message = '';
      this.ac.error = false;
      try {
        const res = await this.messengerStore.inviteContactAction(this.ac.identifier.trim());
        if (res.status === 'invited' && res.invited) {
          this.ac.error = false;
          this.ac.message = this.$t('messenger.inviteSent', { channel: this.$t('messenger.channel_' + (res.channel || this.ac.inviteChannel)) });
        } else {
          this.ac.error = true;
          this.ac.message = this.$t('messenger.inviteFailed');
        }
      } catch (e) {
        this.ac.error = true;
        this.ac.message = e?.response?.data?.message || this.$t('messenger.sendError');
      } finally {
        this.ac.busy = false;
      }
    },
    unblock(b) {
      const id = b.contact_user?.id;
      if (!id) return;
      this.messengerStore.unblockUserAction(id)
        .then(() => this.messengerStore.fetchBlocked())
        .catch(() => {});
    },
    setAccentColor(color) {
      this.chatAppearance = saveChatAppearance({ accentColor: color });
      this.previewTick += 1;
    },
    setBubbleRadius(radius) {
      this.chatAppearance = saveChatAppearance({ bubbleRadius: radius });
    },
    setMessageFontSize(size) {
      this.chatAppearance = saveChatAppearance({ messageFontSize: size });
    },
    setLargeEmoji(val) {
      this.chatAppearance = saveChatAppearance({ largeEmoji: !!val });
    },
    onThemeChanged() {
      this.previewTick += 1;
      try {
        const stored = localStorage.getItem('theme');
        if (stored) this.theme = stored;
      } catch (e) { /* noop */ }
    },
    themeSwatchStyle(th) {
      void this.previewTick;
      void this.theme;
      return buildThemeSwatchStyle(th.id, th.id === 'night' || this.isPreviewDark);
    },
    applyTelegramChatTheme(th, e) {
      const apply = () => {
        this.chatAppearance = saveChatAppearance({
          accentColor: th.accentColor,
          bubbleOut: th.bubbleOut,
          bubbleOutDark: th.bubbleOutDark,
          bubbleIn: th.bubbleIn,
          bubbleInDark: th.bubbleInDark,
          bubbleRadius: th.bubbleRadius,
        });
        const isCurrentlyDark = typeof document !== 'undefined' && document.documentElement?.classList?.contains('dark');
        if (th.id === 'night') {
          if (!isCurrentlyDark) {
            this.nightPrevThemePref = this.theme;
            this.applyTheme('dark');
          }
        } else if (this.nightPrevThemePref != null) {
          const prev = this.nightPrevThemePref;
          this.nightPrevThemePref = null;
          this.applyTheme(prev);
        }
        const cur = this.messengerStore?.wallpaper || {};
        const nextWp = saveWallpaper({
          type: 'pattern',
          theme: th.wpTheme || th.id,
          light: th.wpLight || 'blobs',
          rotation: th.wpRotation || 0,
          scale: cur.scale || 88,
          pattern: cur.pattern && cur.pattern !== 'none' ? cur.pattern : 'pattern-1',
          color: th.wpColor,
          glow: th.wpGlow,
          intensity: th.wpIntensity,
        });
        const cid = this.messengerStore?.activeConversationId;
        if (cid != null && this.messengerStore?._apply_SET_CONVERSATION_WALLPAPER) {
          this.messengerStore._apply_SET_CONVERSATION_WALLPAPER({ conversationId: cid, config: null });
        }
        if (this.messengerStore?._apply_REPLACE_WALLPAPER) {
          this.messengerStore._apply_REPLACE_WALLPAPER(nextWp);
        }
        if (this.messengerStore?.setWallpaper) {
          this.messengerStore.setWallpaper(nextWp);
        }
      };
      if (e) runThemeViewTransition(e, apply);
      else apply();
    },
    applyTheme(value, e) {
      const apply = () => {
        this.nightPrevThemePref = null;
        this.theme = applyThemePreference(value);
        this.messengerStore.saveSettings({ theme: this.theme });
      };
      if (e) runThemeViewTransition(e, apply);
      else apply();
    },
    setAnimations(val) {
      this.animations = !!val;
      try { localStorage.setItem('messenger_animations', this.animations ? '1' : '0'); } catch (e) { /* noop */ }
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('messenger-no-anim', !this.animations);
      }
    },
    openSiteFaq() {
      this.$router.push({ name: 'faq', query: { category: 'messenger' } }).catch(() => {});
    },
    openSiteContact() {
      this.$router.push({ name: 'contact' }).catch(() => {});
    },
    applyFont(id) {
      this.messengerStore.setFont(id);
    },
    describeFontSlot(s) {
      if (!s) {
        return {
          id: '',
          label: '',
          currentLabel: this.$t('messenger.font_system'),
          currentFamily: fontFamily('system'),
        };
      }
      const currentId = this.fontSlots?.[s.id] || defaultFontId();
      const f = this.fontOptions.find((x) => x.id === currentId) || this.fontOptions[0];
      const t = this.$t(s.labelKey);
      return {
        id: s.id,
        label: t !== s.labelKey ? t : s.id,
        currentLabel: currentId === 'system' ? this.$t('messenger.font_system') : (f?.label || currentId),
        currentFamily: fontFamily(currentId),
      };
    },
    openFontSlot(slotId) {
      this.fontSlotEdit = slotId;
      this.view = 'fontSlot';
    },
    applyFontSlot(slot, id) {
      this.messengerStore.setFontSlot({ slot, id });
      // Stay on picker so user can compare; back button returns to slot list.
    },
    resetAllFonts() {
      const dir = typeof document !== 'undefined' ? document.documentElement.dir : undefined;
      this.messengerStore.resetFontSlots(dir);
    },
    soundModeOptions() {
      return [
        { value: 'system', label: 'messenger.soundModeSystem' },
        { value: 'always', label: 'messenger.soundModeAlways' },
        { value: 'off', label: 'messenger.soundModeOff' },
      ];
    },
    testInChatSound(dir) {
      unlockNotificationAudio();
      if (dir === 'outgoing') playInChatOutgoingSound({ force: true });
      else playInChatIncomingSound({ force: true });
    },
    setSoundMode(mode) {
      this.notif = writeNotificationPrefs({ ...this.notif, soundMode: mode });
      if (mode !== 'off') {
        unlockNotificationAudio();
        playInChatIncomingSound({ force: true });
      }
    },
    setNotifScopeSound(ctx, value) {
      const curSlice = this.notif?.[ctx] || { enabled: true, sound: true, preview: true };
      this.notif = writeNotificationPrefs({
        ...this.notif,
        [ctx]: { ...curSlice, sound: !!value },
      });
    },
    saveNotif() {
      try { localStorage.setItem(NOTIF_KEY, JSON.stringify(this.notif)); } catch (e) { /* noop */ }
    },
    setNotif(key, value) {
      this.notif = writeNotificationPrefs({ ...this.notif, [key]: !!value });
      if (key === 'sound' && value) {
        unlockNotificationAudio();
        playNotificationSound({ force: true });
      }
    },
    notifCtxFlag(key) {
      const ctx = this.notifContextKey;
      if (!ctx) return true;
      return this.notif?.[ctx]?.[key] !== false;
    },
    setNotifCtx(key, value) {
      const ctx = this.notifContextKey;
      if (!ctx) return;
      const curSlice = this.notif?.[ctx] || { enabled: true, sound: true, preview: true };
      this.notif = writeNotificationPrefs({
        ...this.notif,
        [ctx]: { ...curSlice, [key]: !!value },
      });
      if (key === 'sound' && value) {
        unlockNotificationAudio();
        playNotificationSound({ force: true });
      }
    },
    notifContextSummary(ctx) {
      const slice = this.notif?.[ctx] || { enabled: true, sound: true, preview: true };
      if (!slice.enabled) return this.$t('messenger.off');
      if (!slice.sound || !this.notif?.sound) return this.$t('messenger.notifMuted');
      return this.$t('messenger.on');
    },
    applyLocale(lang) {
      this.currentLocale = lang.locale;
      this.$i18n.locale = lang.locale;
      document.documentElement.dir = lang.dir;
      document.documentElement.lang = lang.locale;
      localStorage.setItem('direction', lang.dir);
      localStorage.setItem('locale', lang.locale);
      document.documentElement.dispatchEvent(new Event('onChangeLanguage'));
      this.messengerStore.applyFontDirection(lang.dir);
      this.messengerStore.saveSettings({ locale: lang.locale });
    },
    toggleSetting(key, value) {
      this.messengerStore.saveSettings({ [key]: value });
    },
    privacyRuleLabel(key) {
      const rule = this.settings?.privacy?.[key]?.rule || 'everybody';
      const map = {
        everybody: 'messenger.privacyEverybody',
        contacts: 'messenger.privacyMyContacts',
        nobody: 'messenger.privacyNobody',
      };
      return this.$t(map[rule] || 'privacy.everybody');
    },
    openPrivacyDetail(key) {
      this.privacyKey = key;
      this.privacyExceptionMode = null;
      this.view = 'privacyDetail';
    },
    contactPresenceText(user) {
      return formatPresenceText(user, (k, p) => this.$t(k, p), {
        locale: this.$i18n.locale === 'fa' ? 'fa-IR' : 'en-US',
      });
    },
    onSyncedUserOpen(user) {
      if (!user?.id) return;
      this.$emit('start-chat', user);
      this.$emit('close');
    },
    maybePeriodicContactSync() {
      if (!shouldPeriodicSync()) return;
      const cached = contactsFromCache();
      if (!cached.length) {
        this.messengerStore.refreshContactSyncAction().catch(() => {});
        return;
      }
      this.messengerStore.syncContactsAction(cached).catch(() => {});
    },
    autoDlSummary(context) {
      return autoDownloadContextSummary(this.settings, context, (k) => this.$t(k));
    },
    autoDlFlag(mediaKey) {
      const ctx = this.dataContextKey;
      if (!ctx) return false;
      return !!this.settings?.auto_download?.[ctx]?.[mediaKey];
    },
    toggleAutoDl(mediaKey, value) {
      const ctx = this.dataContextKey;
      if (!ctx) return;
      const cur = this.settings?.auto_download || {};
      const nextAutoDownload = {
        private: { ...(cur.private || {}) },
        groups: { ...(cur.groups || {}) },
        channels: { ...(cur.channels || {}) },
        [ctx]: { ...(cur[ctx] || {}), [mediaKey]: !!value },
      };
      this.messengerStore.saveSettings({
        auto_download: nextAutoDownload,
      });
    },
    toggleAutoPlay(kind, value) {
      this.messengerStore.saveSettings({
        auto_play: { [kind]: !!value },
      });
    },
    async openE2eRecoveryPage() {
      this.e2eRecoveryForm = { phrase: '', confirm: '', error: '', ok: '', busy: false, mode: 'setup' };
      const status = await this.messengerStore.fetchE2eRecoveryStatus().catch(() => this.e2eRecovery);
      if (status?.pending && status?.hasBackup) this.e2eRecoveryForm.mode = 'restore';
      else if (status?.pending && !status?.hasBackup) this.e2eRecoveryForm.mode = 'locked';
      else this.e2eRecoveryForm.mode = 'setup';
    },
    e2eRecoveryErrorText(code) {
      const map = {
        'recovery-too-short': 'messenger.e2eRecoveryTooShort',
        'identity-not-ready': 'messenger.e2eRecoveryNotReady',
        'recovery-required': 'messenger.e2eRecoveryRequired',
        'recovery-missing': 'messenger.e2eRecoveryMissing',
        'recovery-invalid': 'messenger.e2eRecoveryInvalid',
        'recovery-wrong': 'messenger.e2eRecoveryWrong',
        'recovery-mismatch': 'messenger.e2eRecoveryMismatch',
        'recovery-mismatch-confirm': 'messenger.e2eRecoveryConfirmMismatch',
      };
      return this.$t(map[code] || 'messenger.saveError');
    },
    async submitE2eRecoveryForm() {
      this.e2eRecoveryForm.error = '';
      this.e2eRecoveryForm.ok = '';
      const phrase = String(this.e2eRecoveryForm.phrase || '');
      if (this.e2eRecoveryForm.mode !== 'restore' && phrase.trim() !== String(this.e2eRecoveryForm.confirm || '').trim()) {
        this.e2eRecoveryForm.error = this.e2eRecoveryErrorText('recovery-mismatch-confirm');
        return;
      }
      this.e2eRecoveryForm.busy = true;
      try {
        if (this.e2eRecoveryForm.mode === 'restore') {
          await this.messengerStore.restoreE2eFromRecovery(phrase);
          this.e2eRecoveryForm.ok = this.$t('messenger.e2eRecoveryUnlocked');
          this.e2eRecoveryForm.mode = 'setup';
        } else {
          await this.messengerStore.enableE2eRecovery(phrase);
          this.e2eRecoveryForm.ok = this.$t('messenger.e2eRecoverySaved');
        }
        this.e2eRecoveryForm.phrase = '';
        this.e2eRecoveryForm.confirm = '';
      } catch (e) {
        this.e2eRecoveryForm.error = this.e2eRecoveryErrorText(e?.message);
      } finally {
        this.e2eRecoveryForm.busy = false;
      }
    },
    resetPasscodeFlow() {
      this.passcodeFlow = { step: 'menu', pin: '', pending: '', error: '' };
      this.passcodeBusy = false;
    },
    cancelPasscodeFlow() {
      this.resetPasscodeFlow();
    },
    startEnablePasscode() {
      this.passcodeFlow = { step: 'enable', pin: '', pending: '', error: '' };
    },
    startDisablePasscode() {
      this.passcodeFlow = { step: 'disable', pin: '', pending: '', error: '' };
    },
    startChangePasscode() {
      this.passcodeFlow = { step: 'changeCurrent', pin: '', pending: '', error: '' };
    },
    showPasscodeFeedback(message, isError = false) {
      this.passcodeFeedback = message;
      this.passcodeFeedbackError = isError;
      if (this.passcodeFeedbackTimer) clearTimeout(this.passcodeFeedbackTimer);
      this.passcodeFeedbackTimer = setTimeout(() => {
        this.passcodeFeedback = '';
        this.passcodeFeedbackError = false;
      }, 3200);
    },
    async refreshBiometricAvailability() {
      try {
        this.biometricKind = detectBiometricKind();
        this.biometricAvailable = await isBiometricAvailable();
      } catch {
        this.biometricAvailable = false;
      }
    },
    applyAutoLock(seconds) {
      this.appLock = setAutoLockSeconds(seconds);
    },
    async onBiometricToggle(enabled) {
      if (this.passcodeBusy) return;
      this.passcodeBusy = true;
      try {
        if (enabled) {
          this.appLock = await enableBiometric();
          this.showPasscodeFeedback(this.$t('messenger.biometricEnabled'));
        } else {
          this.appLock = await disableBiometric();
        }
      } catch (e) {
        const code = e?.name || e?.message || '';
        if (code === 'NotAllowedError' || code === 'cancelled') {
          this.showPasscodeFeedback(this.$t('messenger.biometricCancelled'), true);
        } else if (code === 'unavailable') {
          this.biometricAvailable = false;
          this.showPasscodeFeedback(this.$t('messenger.biometricUnavailable'), true);
        } else {
          this.showPasscodeFeedback(this.$t('messenger.biometricFailed'), true);
        }
        this.appLock = getLockSnapshot();
      } finally {
        this.passcodeBusy = false;
      }
    },
    async onPasscodeFlowComplete(pin) {
      if (this.passcodeBusy) return;
      const step = this.passcodeFlow.step;
      this.passcodeBusy = true;
      this.passcodeFlow.error = '';
      try {
        if (step === 'enable') {
          this.passcodeFlow = { step: 'enableConfirm', pin: '', pending: pin, error: '' };
          return;
        }
        if (step === 'enableConfirm') {
          if (pin !== this.passcodeFlow.pending) {
            this.passcodeFlow.error = this.$t('messenger.passcodeMismatch');
            this.passcodeFlow.pin = '';
            return;
          }
          this.appLock = await enableAppLock(pin);
          this.resetPasscodeFlow();
          this.showPasscodeFeedback(this.$t('messenger.passcodeEnabled'));
          return;
        }
        if (step === 'disable') {
          try {
            this.appLock = await disableAppLock(pin);
            this.resetPasscodeFlow();
            this.showPasscodeFeedback(this.$t('messenger.passcodeDisabled'));
          } catch {
            this.passcodeFlow.error = this.$t('messenger.wrongPasscode');
            this.passcodeFlow.pin = '';
          }
          return;
        }
        if (step === 'changeCurrent') {
          const ok = await verifyAppLockPin(pin);
          if (!ok) {
            this.passcodeFlow.error = this.$t('messenger.wrongPasscode');
            this.passcodeFlow.pin = '';
            return;
          }
          this.passcodeFlow = { step: 'changeNew', pin: '', pending: pin, error: '' };
          return;
        }
        if (step === 'changeNew') {
          this.passcodeFlow = {
            step: 'changeConfirm',
            pin: '',
            pending: this.passcodeFlow.pending,
            next: pin,
            error: '',
          };
          return;
        }
        if (step === 'changeConfirm') {
          if (pin !== this.passcodeFlow.next) {
            this.passcodeFlow.error = this.$t('messenger.passcodeMismatch');
            this.passcodeFlow.pin = '';
            return;
          }
          this.appLock = await changeAppLockPin(this.passcodeFlow.pending, pin);
          this.resetPasscodeFlow();
          this.showPasscodeFeedback(this.$t('messenger.passcodeChanged'));
        }
      } finally {
        this.passcodeBusy = false;
      }
    },
    onDocClickHeaderMenu(e) {
      if (this.headerMenuOpen) {
        const wrap = this.$refs.headerMenuWrap;
        if (!wrap || !wrap.contains(e.target)) {
          this.headerMenuOpen = false;
        }
      }
      if (this.callsMenuOpen) {
        const cWrap = this.$refs.callsMenuWrap;
        if (!cWrap || !cWrap.contains(e.target)) {
          this.callsMenuOpen = false;
        }
      }
    },
    async onHeaderMenuAction(key) {
      this.headerMenuOpen = false;
      if (key === 'edit-profile') {
        if (this.view === 'settings') this.openProfileFromSettings();
        else this.openProfileFromRoot();
        return;
      }
      if (key === 'qr-code') {
        this.openQrCode();
        return;
      }
      if (key === 'copy-profile-link') {
        const url = userProfileUrl(this.userInfo?.username);
        if (!url) return;
        const ok = await copyText(url);
        if (ok) {
          this.copiedMenuKey = 'profile-link';
          setTimeout(() => { this.copiedMenuKey = null; }, 1600);
        }
        return;
      }
      if (key === 'logout') {
        this.$emit('request-logout');
        return;
      }
    },
    openMyAvatarViewer() {
      const src = this.hasRealAvatar ? this.userInfo.profile_pic : '';
      this.avatarViewer = { open: !!src, src: src || '' };
    },
    onAvatarViewerChangePhoto() {
      this.avatarViewer.open = false;
      this.$nextTick(() => this.$refs.avatarInput?.click());
    },
    async deleteMyAvatar() {
      if (!this.hasRealAvatar || this.uploading) return;
      this.uploading = true;
      try {
        await deleteProfilePic();
        await this.authStore.getUser();
        this.avatarViewer.open = false;
      } catch (e) { /* noop */ } finally {
        this.uploading = false;
      }
    },
    async installPwa() {
      if (this.pwaInstalling) return;
      this.pwaInstalling = true;
      try {
        const res = await promptPwaInstallDetailed();
        if (res.status === 'already-installed') {
          this.installSheetKind = 'installed';
          this.iosInstallSheet = true;
          return;
        }
        if (res.status === 'ios-instructions') {
          this.installSheetKind = 'ios';
          this.iosInstallSheet = true;
          return;
        }
        if (res.status === 'manual-instructions') {
          this.installSheetKind = 'manual';
          this.iosInstallSheet = true;
        }
      } finally {
        this.pwaInstalling = false;
      }
    },
    flashCopy(field) {
      if (field === 'username') {
        this.usernameCopied = true;
        if (this.usernameCopiedTimer) clearTimeout(this.usernameCopiedTimer);
        this.usernameCopiedTimer = setTimeout(() => { this.usernameCopied = false; }, 650);
      } else if (field === 'bio') {
        this.bioCopied = true;
        if (this.bioCopiedTimer) clearTimeout(this.bioCopiedTimer);
        this.bioCopiedTimer = setTimeout(() => { this.bioCopied = false; }, 650);
      }
    },
    setupCopyBindings() {
      this.teardownCopyBindings();
      if (this.$refs.settingsUsernameEl) {
        this.unbindCopy.push(bindCopyOnPress(
          this.$refs.settingsUsernameEl,
          () => `@${this.userInfo?.username || ''}`,
          () => this.flashCopy('username'),
        ));
      }
      if (this.$refs.settingsBioEl) {
        this.unbindCopy.push(bindCopyOnPress(
          this.$refs.settingsBioEl,
          () => this.userInfo?.bio || this.form.bio || '',
          () => this.flashCopy('bio'),
        ));
      }
    },
    teardownCopyBindings() {
      this.unbindCopy.forEach((fn) => { try { fn(); } catch (e) { /* noop */ } });
      this.unbindCopy = [];
    },
  },
};
</script>

<style scoped>
.custom-scrollbar {
  scrollbar-width: none;
  -ms-overflow-style: none;
  overscroll-behavior: contain;
}
.custom-scrollbar::-webkit-scrollbar {
  width: 0;
  height: 0;
  display: none;
}

.contact-scroller {
  position: absolute;
  inset: 0;
  overflow-y: auto;
}
.contact-row-main {
  padding-inline-start: 0.75rem;
  transition: padding-inline-start 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}
.contact-row.is-lettered .contact-row-main {
  padding-inline-start: 0.15rem;
}
.contacts-letter-col {
  width: 0;
  opacity: 0;
  overflow: hidden;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  transition: width 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease;
}
.contacts-letter-col.is-open {
  width: 2.4rem;
  opacity: 1;
}
.contacts-letter-glyph {
  font-size: 16px;
  font-weight: 700;
  line-height: 1;
  color: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.9);
  background: transparent;
  user-select: none;
}
.contacts-scrollbar {
  width: 14px;
  cursor: ns-resize;
  touch-action: none;
}
.contacts-scrollbar-thumb {
  position: absolute;
  top: 0;
  inset-inline-end: 3px;
  width: 4px;
  border-radius: 999px;
  background: rgba(112, 117, 121, 0.45);
  pointer-events: none;
  transition: background 0.15s ease, width 0.15s ease;
}
.contacts-scrollbar:hover .contacts-scrollbar-thumb,
.contacts-scrollbar.is-dragging .contacts-scrollbar-thumb {
  width: 5px;
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.85);
}
.contacts-index-bubble {
  min-width: 44px;
  height: 44px;
  border-radius: 12px;
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.94);
  color: var(--tg-on-accent, #fff);
  font-size: 20px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 16px rgba(var(--tg-blue-rgb, 51, 144, 236), 0.35);
  z-index: 5;
  inset-inline-start: auto;
  inset-inline-end: calc(100% + 6px);
  opacity: 0;
  transform: translateY(-50%) scale(0.72);
  transition: opacity 0.16s ease, transform 0.16s ease;
  pointer-events: none;
}
.contacts-index-bubble.is-on {
  opacity: 1;
  transform: translateY(-50%) scale(1);
  animation: contacts-index-pop 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes contacts-index-pop {
  0% { transform: translateY(-50%) scale(0.72); }
  65% { transform: translateY(-50%) scale(1.08); }
  100% { transform: translateY(-50%) scale(1); }
}

/* Quick, soft transition between menu views */
.menu-view-enter-active,
.menu-view-leave-active {
  transition: opacity var(--tg-dur-fast, 140ms) ease,
    transform var(--tg-dur-fast, 140ms) var(--tg-ease-out, cubic-bezier(0.22, 1, 0.36, 1));
}
.menu-view-enter-from {
  opacity: 0;
  transform: translateX(14px);
}
.menu-view-leave-to {
  opacity: 0;
  transform: translateX(-14px);
}
[dir="rtl"] .menu-view-enter-from {
  transform: translateX(-14px);
}
[dir="rtl"] .menu-view-leave-to {
  transform: translateX(14px);
}

.menu-divider {
  height: 1px;
  margin: 4px 0;
  background: rgba(0, 0, 0, 0.06);
}

.dark .menu-divider {
  background: rgba(255, 255, 255, 0.06);
}

.menu-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 7px 14px;
  text-align: start;
  transition: background-color 0.15s ease;
}

.menu-row:hover {
  background: rgba(0, 0, 0, 0.04);
}

.dark .menu-row:hover {
  background: rgba(255, 255, 255, 0.04);
}

.menu-row-icon {
  width: 21px;
  height: 21px;
  flex-shrink: 0;
  color: #707579;
}

.menu-row-label {
  flex: 1;
  min-width: 0;
  font-size: 15px;
  font-weight: 400;
  color: #222;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dark .menu-row-label {
  color: #e8e8e8;
}

.menu-row-chevron {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  color: #c4c9cc;
}

.menu-section-title {
  padding: 8px 20px 6px;
  font-size: 13px;
  font-weight: 500;
  color: var(--tg-blue, #3390ec);
}
.dark .menu-section-title { color: var(--tg-blue-dark, #6ab2f2); }

.menu-settings-group {
  margin: 0 12px 12px;
  border-radius: 12px;
  overflow: hidden;
  background: #fff;
}

.dark .menu-settings-group {
  background: #17212b;
}

.menu-settings-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 16px;
  font-size: 15px;
  color: #222;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.dark .menu-settings-row {
  color: #e8e8e8;
  border-bottom-color: rgba(255, 255, 255, 0.06);
}

.menu-settings-row-btn {
  cursor: pointer;
  transition: background 0.12s ease;
}
.menu-settings-row-btn:hover {
  background: rgba(0, 0, 0, 0.03);
}
.dark .menu-settings-row-btn:hover {
  background: rgba(255, 255, 255, 0.04);
}

.tg-settings-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 16px 20px;
  background: #f4f4f5;
}
.dark .tg-settings-hero { background: #0e1621; }

.tg-settings-name {
  margin-top: 12px;
  font-size: 17px;
  font-weight: 600;
  color: #000;
}
.dark .tg-settings-name { color: #fff; }

.tg-settings-status {
  margin-top: 2px;
  font-size: 14px;
  color: var(--tg-blue, #3390ec);
}
.dark .tg-settings-status { color: var(--tg-blue-dark, #6ab2f2); }

.tg-card {
  background: #fff;
  border-radius: 12px;
  overflow: hidden;
}
.dark .tg-card { background: #17212b; }

.tg-info-row {
  padding: 12px 16px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}
.tg-info-row:last-child { border-bottom: none; }
.dark .tg-info-row { border-bottom-color: rgba(255, 255, 255, 0.06); }

.tg-info-content {
  min-width: 0;
  text-align: start;
}
.tg-info-value-row {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  min-width: 0;
}
.tg-info-icon-sm {
  width: 21px;
  height: 21px;
  flex-shrink: 0;
  color: #707579;
}

.tg-info-icon {
  width: 21px;
  height: 21px;
  flex-shrink: 0;
  margin-top: 2px;
  color: #707579;
}

.tg-info-value {
  font-size: 15px;
  color: #000;
  line-height: 1.3;
  min-width: 0;
  text-align: start;
  background: none;
  border: 0;
  padding: 0;
  font-family: var(--msg-font-settings);
  font-variant-emoji: text;
  font-variant-numeric: normal;
}
.dark .tg-info-value { color: #fff; }

.tg-info-label {
  font-size: 13px;
  color: #707579;
  margin-top: 4px;
  padding-inline-start: 31px;
  text-align: start;
}
.tg-copyable {
  cursor: pointer;
  transition: color 0.15s ease;
}
.tg-copyable:hover {
  color: var(--tg-blue, #3390ec);
}
.tg-copyable.is-copy-flash {
  animation: copyFlash 0.65s ease;
}
@keyframes copyFlash {
  0% { color: inherit; }
  30% { color: var(--tg-blue, #3390ec); transform: scale(1.02); }
  100% { color: inherit; transform: scale(1); }
}

.session-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  min-height: 0;
}
.session-row--bordered {
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}
.dark .session-row--bordered {
  border-bottom-color: rgba(255, 255, 255, 0.06);
}

.session-section-label {
  padding: 6px 16px 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--tg-blue, #3390ec);
}
.dark .session-section-label { color: var(--tg-blue-dark, #6ab2f2); }

.session-body {
  flex: 1;
  min-width: 0;
}

.session-head {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.session-title {
  flex: 1;
  min-width: 0;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  color: #111827;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dark .session-title { color: #f3f4f6; }

.session-online {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 600;
  color: var(--tg-blue, #3390ec);
  line-height: 1;
}
.dark .session-online { color: var(--tg-blue-dark, #6ab2f2); }

.session-meta {
  margin: 1px 0 0;
  font-size: 11px;
  line-height: 1.3;
  color: #a2acb4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.session-terminate-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 26px;
  height: 26px;
  border-radius: 9999px;
  color: #a2acb4;
  transition: background 0.15s ease, color 0.15s ease;
}
.session-terminate-btn:hover:not(:disabled) {
  background: rgba(239, 68, 68, 0.1);
  color: #ef4444;
}
.session-terminate-btn:disabled {
  opacity: 0.45;
}

.session-terminate-all-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  padding: 11px 14px;
  font-size: 14px;
  font-weight: 500;
  color: #ef4444;
  transition: background 0.12s ease;
}
.session-terminate-all-btn:hover:not(:disabled) {
  background: rgba(239, 68, 68, 0.06);
}
.session-terminate-all-btn:disabled {
  opacity: 0.55;
}

.session-hint {
  margin: 6px 16px 0;
  font-size: 11.5px;
  line-height: 1.45;
  color: #a2acb4;
}

.session-empty {
  padding: 20px 16px;
  text-align: center;
}
.session-empty-icon {
  width: 44px;
  height: 44px;
  margin: 0 auto;
  color: rgba(162, 172, 180, 0.55);
}
.session-empty-title {
  margin-top: 10px;
  font-size: 13px;
  font-weight: 600;
  color: #4b5563;
}
.dark .session-empty-title { color: #d1d5db; }
.session-empty-desc {
  margin-top: 4px;
  font-size: 11.5px;
  line-height: 1.45;
  color: #a2acb4;
}

.session-feedback {
  margin: 10px 16px 0;
  font-size: 12px;
  text-align: center;
  line-height: 1.4;
}
.session-feedback.is-error { color: #ef4444; }
.session-feedback.is-success { color: #16a34a; }
.dark .session-feedback.is-success { color: #4ade80; }

/* Floating-label input field (Telegram edit-profile style) */
.tg-field {
  position: relative;
  border-bottom: 1px solid rgba(0, 0, 0, 0.08);
}
.tg-field:last-child { border-bottom: none; }
.dark .tg-field { border-bottom-color: rgba(255, 255, 255, 0.08); }

.tg-field-input {
  width: 100%;
  padding: 20px 16px 8px;
  font-size: 15px;
  color: #000;
  background: transparent;
  border: 0;
  outline: none;
}
.dark .tg-field-input { color: #fff; }

.tg-field-label {
  position: absolute;
  top: 14px;
  inset-inline-start: 16px;
  font-size: 15px;
  color: #a2acb4;
  pointer-events: none;
  transition: all 0.15s ease;
}

.tg-field-input:focus ~ .tg-field-label,
.tg-field-input:not(:placeholder-shown) ~ .tg-field-label {
  top: 6px;
  font-size: 12px;
  color: var(--tg-blue, #3390ec);
}
.dark .tg-field-input:focus ~ .tg-field-label,
.dark .tg-field-input:not(:placeholder-shown) ~ .tg-field-label {
  color: var(--tg-blue-dark, #6ab2f2);
}

.tg-field-counter {
  position: absolute;
  top: 8px;
  inset-inline-end: 14px;
  font-size: 13px;
  color: #a2acb4;
}

.menu-settings-row-last {
  border-bottom: none;
}

.passcode-setup {
  padding: 20px 16px 28px;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.passcode-setup__hero {
  text-align: center;
  margin-bottom: 18px;
}
.passcode-setup__icon {
  width: 56px;
  height: 56px;
  margin: 0 auto 12px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--tg-blue, #3390ec);
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.12);
}
.passcode-setup__icon svg {
  width: 24px;
  height: 24px;
}
.dark .passcode-setup__icon {
  color: var(--tg-blue-dark, #6ab2f2);
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.16);
}
.passcode-setup__title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #111827;
  letter-spacing: -0.01em;
}
.dark .passcode-setup__title { color: #f3f4f6; }
.passcode-setup__cancel {
  margin-top: 18px;
  padding: 10px 16px;
  font-size: 14px;
  font-weight: 600;
  color: var(--tg-blue, #3390ec);
  background: transparent;
  border: 0;
}
.dark .passcode-setup__cancel { color: var(--tg-blue-dark, #6ab2f2); }
.passcode-setup__cancel:disabled {
  opacity: 0.5;
}

/* Appearance — Telegram-style theme preview cards */
.tg-theme-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.tg-theme-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 10px 6px 12px;
  border-radius: 14px;
  background: #fff;
  border: 2px solid transparent;
  transition: border-color 0.15s ease, transform 0.12s ease;
  cursor: pointer;
}
.dark .tg-theme-card { background: #17212b; }
.tg-theme-card.is-on { border-color: var(--tg-blue, #3390ec); }
.tg-theme-card:active { transform: scale(0.97); }
.tg-theme-preview {
  width: 100%;
  aspect-ratio: 3 / 4;
  max-height: 88px;
  border-radius: 10px;
  overflow: hidden;
  position: relative;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.06);
}
.tg-theme-preview[data-theme="light"] { background: #c8d9e8; }
.tg-theme-preview[data-theme="dark"] { background: #0e1621; }
.tg-theme-preview[data-theme="system"] {
  background: linear-gradient(105deg, #c8d9e8 50%, #0e1621 50%);
}
.tg-theme-preview-bar {
  display: block;
  height: 14px;
  background: rgba(255, 255, 255, 0.85);
}
.tg-theme-preview[data-theme="dark"] .tg-theme-preview-bar,
.tg-theme-preview[data-theme="system"] .tg-theme-preview-bar {
  background: #17212b;
}
.tg-theme-preview[data-theme="system"] .tg-theme-preview-bar {
  background: linear-gradient(105deg, rgba(255, 255, 255, 0.9) 50%, #17212b 50%);
}
.tg-theme-preview-bubbles {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 8px 6px;
}
.tg-theme-preview-in,
.tg-theme-preview-out {
  display: block;
  height: 10px;
  border-radius: 8px;
  width: 62%;
}
.tg-theme-preview-in { background: #fff; align-self: flex-start; }
.tg-theme-preview-out { background: #eeffde; align-self: flex-end; width: 55%; }
.tg-theme-preview[data-theme="dark"] .tg-theme-preview-in { background: #1e2c3a; }
.tg-theme-preview[data-theme="dark"] .tg-theme-preview-out { background: #3e6b41; }
.tg-theme-preview[data-theme="system"] .tg-theme-preview-in {
  background: linear-gradient(105deg, #fff 40%, #1e2c3a 60%);
}
.tg-theme-preview[data-theme="system"] .tg-theme-preview-out {
  background: linear-gradient(105deg, #eeffde 40%, #3e6b41 60%);
}
.tg-theme-card-label {
  font-size: 12.5px;
  font-weight: 500;
  color: #222;
}
.dark .tg-theme-card-label { color: #e8e8e8; }
.tg-theme-check {
  position: absolute;
  top: 8px;
  inset-inline-end: 8px;
  width: 16px;
  height: 16px;
  color: var(--tg-blue, #3390ec);
}
.dark .tg-theme-check { color: var(--tg-blue-dark, #6ab2f2); }
.tg-range {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 6px;
  border-radius: 999px;
  outline: none;
  cursor: pointer;
}
.tg-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: #ffffff;
  border: 0;
  box-shadow:
    0 0 0 1px rgba(0, 0, 0, 0.06),
    0 2px 8px rgba(15, 23, 42, 0.22);
  transition: transform 0.12s ease;
  cursor: pointer;
}
.tg-range::-webkit-slider-thumb:active {
  transform: scale(1.08);
}
.tg-range::-moz-range-thumb {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: #ffffff;
  border: 0;
  box-shadow:
    0 0 0 1px rgba(0, 0, 0, 0.06),
    0 2px 8px rgba(15, 23, 42, 0.22);
  cursor: pointer;
}
:global([dir='rtl']) .tg-range {
  --tg-range-dir: left;
}

.call-picker-sheet {
  background: rgba(255, 255, 255, 0.88);
  -webkit-backdrop-filter: blur(26px) saturate(1.75);
  backdrop-filter: blur(26px) saturate(1.75);
  box-shadow: 0 18px 48px rgba(15, 23, 42, 0.22);
}

.dark .call-picker-sheet {
  background: rgba(23, 33, 43, 0.9);
  box-shadow: 0 20px 52px rgba(0, 0, 0, 0.55);
}

.calls-glass-menu {
  background: rgba(255, 255, 255, 0.86);
  -webkit-backdrop-filter: blur(24px) saturate(1.65);
  backdrop-filter: blur(24px) saturate(1.65);
  border: none;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.16);
}

.dark .calls-glass-menu {
  background: rgba(23, 33, 43, 0.88);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.48);
}

.call-glass-action {
  border: none;
  -webkit-backdrop-filter: blur(14px) saturate(1.4);
  backdrop-filter: blur(14px) saturate(1.4);
}
.call-glass-action--audio {
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.16);
  color: var(--tg-blue, #3390ec);
}
.call-glass-action--audio:hover {
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.24);
}
.call-glass-action--video {
  background: rgba(16, 185, 129, 0.16);
  color: #10b981;
}
.call-glass-action--video:hover {
  background: rgba(16, 185, 129, 0.24);
}

.tg-sheet-enter-active,
.tg-sheet-leave-active {
  transition: opacity 0.22s ease;
}
.tg-sheet-enter-active .call-picker-sheet,
.tg-sheet-leave-active .call-picker-sheet {
  transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
}
.tg-sheet-enter-from,
.tg-sheet-leave-to {
  opacity: 0;
}
.tg-sheet-enter-from .call-picker-sheet,
.tg-sheet-leave-to .call-picker-sheet {
  transform: translateY(100%);
}
</style>

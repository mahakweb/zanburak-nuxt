<template>
  <div
    class="messenger-sidebar flex flex-col h-full relative"
    :class="{ 'is-compact': compact }"
    data-msg-font="sidebar"
    @pointerdown.capture="onSidebarPointerDown"
  >
    <!-- LIST / SEARCH header: hamburger · title|status · expanding search · lock -->
    <div
      v-if="panel === 'list' || panel === 'search'"
      ref="listHeader"
      class="messenger-list-header flex items-center gap-1.5 h-14  border-black/[0.05] dark:border-white/5 flex-shrink-0 relative z-40"
      :class="compact ? 'justify-center px-0' : 'px-2'"
    >
      <template v-if="convSelectionMode && !compact">
        <button
          type="button"
          class="p-2 -ms-0.5 rounded-full hover:bg-black/[0.04] dark:hover:bg-white/10 text-[#707579] dark:text-gray-300 transition flex-shrink-0"
          :title="$t('messenger.cancel')"
          :aria-label="$t('messenger.cancel')"
          @click="clearConvSelection"
        >
          <SolarIcon name="close" class="w-5 h-5" />
        </button>

        <div class="flex-1 min-w-0 px-1 text-[17px] font-bold text-gray-900 dark:text-gray-100 tabular-nums truncate">
          {{ selectedConvIds.length }}
        </div>

        <div class="flex items-center gap-0.5 flex-shrink-0">
          <button
            type="button"
            class="p-2 rounded-full hover:bg-black/[0.04] dark:hover:bg-white/10 text-[#707579] dark:text-gray-300 transition active:scale-90"
            :title="allSelectedPinned ? $t('messenger.unpin') : $t('messenger.pin')"
            :aria-label="allSelectedPinned ? $t('messenger.unpin') : $t('messenger.pin')"
            @click="batchPinSelected"
          >
            <SolarIcon :name="allSelectedPinned ? 'unpin' : 'pin'" class="w-5 h-5" />
          </button>

          <button
            type="button"
            class="p-2 rounded-full hover:bg-black/[0.04] dark:hover:bg-white/10 text-[#707579] dark:text-gray-300 transition active:scale-90"
            :title="allSelectedMuted ? $t('messenger.unmute') : $t('messenger.mute')"
            :aria-label="allSelectedMuted ? $t('messenger.unmute') : $t('messenger.mute')"
            @click="batchMuteSelected"
          >
            <SolarIcon :name="allSelectedMuted ? 'bell' : 'bellOff'" class="w-5 h-5" />
          </button>

          <button
            type="button"
            class="p-2 rounded-full hover:bg-black/[0.04] dark:hover:bg-white/10 text-[#707579] dark:text-gray-300 hover:text-rose-500 dark:hover:text-rose-400 transition active:scale-90"
            :title="$t('messenger.delete')"
            :aria-label="$t('messenger.delete')"
            @click="batchDeleteSelected"
          >
            <SolarIcon name="trash" class="w-5 h-5" />
          </button>

          <div ref="selectionMenuWrap" class="relative flex-shrink-0">
            <button
              type="button"
              class="p-2 -me-0.5 rounded-full hover:bg-black/[0.04] dark:hover:bg-white/10 text-[#707579] dark:text-gray-300 transition active:scale-90"
              :title="$t('messenger.more')"
              :aria-label="$t('messenger.more')"
              :aria-expanded="selectionMenuOpen ? 'true' : 'false'"
              @click.stop="selectionMenuOpen = !selectionMenuOpen"
            >
              <SolarIcon name="moreDotsVertical" class="w-5 h-5" />
            </button>

            <transition name="tg-pop">
              <div
                v-if="selectionMenuOpen"
                class="messenger-header-menu"
                role="menu"
                @click.stop
              >
                <button
                  type="button"
                  class="messenger-header-menu__item"
                  role="menuitem"
                  @click="batchArchiveSelected"
                >
                  <SolarIcon name="archive" class="w-[18px] h-[18px] text-[#707579] dark:text-gray-300" />
                  <span>{{ allSelectedArchived ? $t('messenger.unarchiveChat') : $t('messenger.archiveChat') }}</span>
                </button>
                <button
                  type="button"
                  class="messenger-header-menu__item"
                  role="menuitem"
                  @click="batchToggleReadSelected"
                >
                  <SolarIcon :name="anySelectedUnread ? 'doubleCheck' : 'check'" class="w-[18px] h-[18px] text-[#707579] dark:text-gray-300" />
                  <span>{{ anySelectedUnread ? $t('messenger.markRead') : $t('messenger.markUnread') }}</span>
                </button>
              </div>
            </transition>
          </div>
        </div>
      </template>

      <template v-else>
      <button
        ref="menuBtn"
        type="button"
        @click="searchExpanded ? collapseSearch() : (showArchived ? closeArchivedView() : toggleAccountMenu())"
        class="p-2 -ms-0.5 rounded-full hover:bg-black/[0.04] dark:hover:bg-white/10 text-[#707579] dark:text-gray-300 transition flex-shrink-0"
        :title="(searchExpanded || showArchived) ? $t('messenger.back') : $t('messenger.menu')"
        :aria-label="(searchExpanded || showArchived) ? $t('messenger.back') : $t('messenger.menu')"
      >
        <SolarIcon
          v-if="searchExpanded || showArchived"
          name="back"
          class="w-5 h-5 rtl:rotate-180"
        />
        <SolarIcon
          v-else
          name="menu"
          class="w-5 h-5"
        />
      </button>

      <div v-if="!compact" class="messenger-header-main flex-1 min-w-0 relative h-10 flex items-center">
        <!-- Brand / connection status / archived title (hidden while search expanded) -->
        <div
          class="messenger-header-title-slot absolute inset-y-0 start-0 end-10 flex items-center pe-2"
          :class="{ 'is-hidden': searchExpanded }"
        >
          <div
            v-if="showArchived"
            class="text-[16px] font-bold text-gray-900 dark:text-gray-100 truncate"
          >
            {{ $t('messenger.archivedChats') }}
          </div>
          <transition v-else name="conn-title" mode="out-in">
            <div
              v-if="showConnectionStatus"
              key="status"
              class="messenger-status-row"
            >
              <span
                class="messenger-status-label truncate"
                role="status"
                aria-live="polite"
              >
                {{ connectionStatusText
                }}<span
                  v-if="connectionStatusDots"
                  class="messenger-status-dots"
                  aria-hidden="true"
                  ><span>.</span><span>.</span><span>.</span></span
                >
              </span>
              <button
                type="button"
                class="messenger-retry-btn"
                :class="{ 'is-spinning': retryingConnection }"
                :disabled="retryingConnection"
                :title="$te?.('messenger.retryConnection') ? $t('messenger.retryConnection') : 'تلاش مجدد برای اتصال'"
                :aria-label="$te?.('messenger.retryConnection') ? $t('messenger.retryConnection') : 'تلاش مجدد برای اتصال'"
                @click.stop="onRetryConnection"
              >
                <SolarIcon name="retry" class="w-4 h-4" />
              </button>
            </div>
            <div
              v-else
              key="brand"
              class="messenger-brand-wordmark"
              :class="isPersianLocale ? 'is-fa' : 'is-en'"
              :title="$t('messenger.title')"
              :aria-label="$t('messenger.title')"
            >
              <span class="messenger-brand-wordmark__text">{{ isPersianLocale ? 'زنبورک' : 'Zanburak' }}</span>
            </div>
          </transition>
        </div>

        <!-- Compact search → expands to full-width field -->
        <div
          class="messenger-search-expand absolute inset-y-0 end-0 flex items-center"
          :class="{ 'is-expanded': searchExpanded }"
        >
          <button
            v-show="!searchExpanded"
            type="button"
            class="messenger-search-icon-btn p-2 rounded-full hover:bg-black/[0.04] dark:hover:bg-white/10 text-[#707579] dark:text-gray-300 transition active:scale-95"
            :title="$t('messenger.search')"
            :aria-label="$t('messenger.search')"
            @click="expandSearch"
          >
            <SolarIcon name="search" class="w-5 h-5" />
          </button>

          <div
            class="messenger-search-field relative h-10"
            :class="{ 'is-expanded': searchExpanded }"
          >
            <span
              class="absolute inset-y-0 rtl:right-3 ltr:left-3 flex items-center text-[#a2acb4] pointer-events-none"
              :class="{ 'opacity-0': !searchExpanded }"
            >
              <SolarIcon name="search" class="w-4 h-4" />
            </span>
            <input
              ref="searchInput"
              v-model="query"
              v-no-autofill="'strong'"
              type="text"
              name="messenger-search"
              inputmode="search"
              enterkeyhint="search"
              autocomplete="off"
              autocorrect="off"
              spellcheck="false"
              tabindex="0"
              :aria-hidden="!searchExpanded"
              :placeholder="$t('messenger.searchEverywhere')"
              class="messenger-search-input messenger-search-expand-input w-full h-10 rtl:pr-9 ltr:pl-9 pe-9 text-[13px] rounded-full bg-white dark:bg-[#17212b] border-0 focus:outline-none focus:ring-0 focus:ring-[rgba(var(--tg-blue-rgb),0.35)] text-gray-800 dark:text-gray-100 placeholder:text-[#a2acb4]"
              @input="onSearchInput"
              @keydown.esc.prevent="collapseSearch"
            />
            <button
              v-if="searchExpanded && query"
              type="button"
              @click="clearSearch"
              class="absolute inset-y-0 rtl:left-2 ltr:right-2 flex items-center text-[#a2acb4] hover:text-gray-600 dark:hover:text-gray-300"
              :title="$t('messenger.clearSearch')"
            >
              <SolarIcon name="close" class="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <button
        v-if="appLockEnabled && !searchExpanded && !compact && !showArchived"
        type="button"
        class="p-2 -me-0.5 rounded-full hover:bg-black/[0.04] dark:hover:bg-white/10 text-[#707579] dark:text-gray-300 transition active:scale-90 flex-shrink-0"
        :title="$t('messenger.lockNow')"
        :aria-label="$t('messenger.lockNow')"
        @click="lockNow"
      >
        <SolarIcon :name="appLocked ? 'lockBold' : 'lockUnlockedBold'" class="w-5 h-5" />
      </button>

      <div v-if="!searchExpanded && !compact && !showArchived" ref="headerMenuWrap" class="relative flex-shrink-0">
        <button
          type="button"
          class="p-2 -me-0.5 rounded-full hover:bg-black/[0.04] dark:hover:bg-white/10 text-[#707579] dark:text-gray-300 transition active:scale-90"
          :title="$t('messenger.more')"
          :aria-label="$t('messenger.more')"
          :aria-expanded="headerMenuOpen ? 'true' : 'false'"
          @click.stop="toggleHeaderMenu"
        >
          <SolarIcon name="moreDotsVertical" class="w-5 h-5" />
        </button>

        <transition name="tg-pop">
          <div
            v-if="headerMenuOpen"
            class="messenger-header-menu"
            role="menu"
            @click.stop
          >
            <button
              v-if="canCreateChannels"
              type="button"
              class="messenger-header-menu__item"
              role="menuitem"
              @click="openCreateFromHeader('channel')"
            >
              <SolarIcon name="channel" class="w-[18px] h-[18px] text-[#707579] dark:text-gray-300 flex-shrink-0" />
              <span>{{ $t('messenger.newChannel') }}</span>
            </button>
            <button
              v-if="canCreateGroups"
              type="button"
              class="messenger-header-menu__item"
              role="menuitem"
              @click="openCreateFromHeader('group')"
            >
              <SolarIcon name="usersGroup" class="w-[18px] h-[18px] text-[#707579] dark:text-gray-300 flex-shrink-0" />
              <span>{{ $t('messenger.newGroup') }}</span>
            </button>
            <button
              v-if="canUseCalls"
              type="button"
              class="messenger-header-menu__item"
              role="menuitem"
              @click="openCallsFromHeader"
            >
              <SolarIcon name="phone" class="w-[18px] h-[18px] text-[#707579] dark:text-gray-300 flex-shrink-0" />
              <span>{{ $t('messenger.calls') }}</span>
            </button>
            <button
              type="button"
              class="messenger-header-menu__item"
              role="menuitem"
              @click="openSavedFromHeader"
            >
              <SolarIcon name="bookmark" class="w-[18px] h-[18px] text-[#707579] dark:text-gray-300 flex-shrink-0" />
              <span>{{ $t('messenger.savedMessages') }}</span>
            </button>
            <button
              type="button"
              class="messenger-header-menu__item"
              role="menuitem"
              @click="toggleThemeFromHeader($event)"
            >
              <SolarIcon :name="themeDark ? 'sun' : 'moon'" class="w-[18px] h-[18px] text-[#707579] dark:text-gray-300 flex-shrink-0" />
              <span>{{ themeDark ? ($te?.('messenger.themeLight') ? $t('messenger.themeLight') : 'حالت روز') : ($te?.('messenger.themeDark') ? $t('messenger.themeDark') : 'حالت شب') }}</span>
            </button>
          </div>
        </transition>
      </div>
      </template>
    </div>

    <!-- Voice/music mini player docks here so conversation tiles sit below it. -->
    <div id="zb-media-player-dock" class="flex-shrink-0">
      <MediaMiniPlayer
        placement="sidebar"
        :conversation-id="activeId"
        :auto-advance="!activeId"
        @jump-to-message="$emit('jump-to-message', $event)"
        @open-playlist="$emit('open-playlist', $event)"
      />
    </div>

    <!-- ============ BODY: LIST ============ -->
    <div
      v-show="panel === 'list'"
      :class="compact ? 'flex-1 min-h-0 relative' : 'flex-1 min-h-0 relative tg-card mx-3 my-2'"
    >
      <div
        ref="scrollBox"
        @scroll="onListScroll"
        class="absolute inset-0 overflow-y-auto custom-scrollbar tg-scroll"
      >
        <div class="conv-list-shell">
          <MessengerSkeleton v-if="loading || emptyStatePending" variant="conversations" />
          <!-- Scenario 1: new user — contact onboarding -->
          <ContactOnboardingPanel
            v-else-if="showContactOnboarding"
            @skip="onOnboardingSkip"
            @synced="onOnboardingSynced"
          />
          <!-- Scenario 2: imported contacts, no chats — suggested carousel -->
          <div v-else-if="showSuggestedContacts" class="space-y-3">
            <SuggestedContactsCarousel
              :synced-registered="syncedRegistered"
              :contacts="contacts"
              :me-id="meId"
              @select="onSuggestedSelect"
            />
            <div class="px-4 pb-2 text-center">
              <p class="text-[13px] text-[#a2acb4]">{{ $t("messenger.suggestedContactsHint") }}</p>
            </div>
          </div>
          <!-- Skipped onboarding / empty with retry -->
          <div
            v-else-if="!conversations.length"
            class="mx-3"
          >
            <div class="contact-empty-glass px-4 py-10">
              <div class="tg-empty-block !py-0">
                <p class="tg-empty-block__title">{{ $t("messenger.noConversations") }}</p>
                <p class="tg-empty-block__hint">{{ $t("messenger.contactOnboardingRetryHint") }}</p>
                <button
                  type="button"
                  class="mt-4 px-5 py-2.5 rounded-xl bg-[var(--tg-blue)] hover:bg-[var(--tg-blue-hover)] text-[var(--tg-on-accent,#fff)] text-[14px] font-semibold transition active:scale-[.98]"
                  @click="retryContactImport"
                >
                  {{ $t("messenger.contactOnboardingRetry") }}
                </button>
              </div>
            </div>
          </div>
          <div v-else class="conv-list">
            <button
              v-if="!compact && !showArchived && archivedConversations.length > 0"
              type="button"
              class="conv-row has-divider"
              @click="showArchived = true"
            >
              <div class="w-11 h-11 rounded-full bg-gradient-to-br from-[#6f7f91] to-[#526274] dark:from-[#566678] dark:to-[#3f4d5c] text-white flex items-center justify-center shrink-0 shadow-sm">
                <SolarIcon name="archiveBold" class="w-5 h-5" />
              </div>
              <div class="conv-row-body flex-1 min-w-0">
                <div class="conv-row-top">
                  <span class="conv-row-name">{{ $t("messenger.archivedChats") }}</span>
                </div>
                <div class="conv-row-bottom">
                  <span class="conv-row-preview text-gray-500 dark:text-gray-400 truncate">{{ archivedPreviewText }}</span>
                  <span class="conv-archive-bubble shrink-0" aria-hidden="true">
                    <svg class="conv-archive-bubble-bg" viewBox="0 0 28 22" fill="none">
                      <path
                        d="M14 1C7.373 1 2 5.477 2 11c0 2.345.973 4.502 2.603 6.208-.39 1.656-1.366 3.01-2.323 3.74a.45.45 0 0 0 .282.804c2.12-.026 4.027-.704 5.36-1.564C9.73 20.713 11.8 21 14 21c6.627 0 12-4.477 12-10S20.627 1 14 1Z"
                        fill="currentColor"
                      />
                    </svg>
                    <span class="conv-archive-bubble-count">{{ archivedConversations.length }}</span>
                  </span>
                </div>
              </div>
            </button>

            <div
              v-for="(c, idx) in visibleConversations"
              :key="c.id"
              class="conv-swipe-wrap"
            >
              <div
                v-if="swipeDrag.id === c.id && swipeDrag.distance > 0"
                class="conv-swipe-strip"
                :style="{ width: Math.abs(swipeDrag.offset) + 'px', backgroundColor: swipeActionMeta(c).bg }"
              >
                <div
                  class="flex flex-col items-center justify-center gap-0.5 text-white px-2 transition-transform duration-150"
                  :class="swipeDrag.committed ? 'scale-110' : 'scale-95 opacity-90'"
                >
                  <SolarIcon :name="swipeActionMeta(c).icon" class="w-5 h-5 shrink-0" />
                  <span v-if="swipeDrag.distance >= 52" class="text-[10.5px] font-bold whitespace-nowrap">
                    {{ swipeActionMeta(c).label }}
                  </span>
                </div>
              </div>
              <button
                :data-conv-id="c.id"
                type="button"
                draggable="false"
                @click="onConvClick(c)"
                @contextmenu.prevent="openConvMenu($event, c)"
                @touchstart.passive="lpStart($event, c)"
                @touchend="lpEnd"
                @touchmove.passive="lpMove"
                @pointerdown="onSwipePointerDown($event, c)"
                @pointermove="onSwipePointerMove($event, c)"
                @pointerup="onSwipePointerUp($event, c)"
                @pointercancel="onSwipePointerCancel"
                :style="swipeRowStyle(c.id)"
                :class="[
                  'conv-row',
                  swipeDrag.id === c.id && swipeDrag.distance > 0 ? 'is-swiping' : '',
                  activeId === c.id ? 'is-active' : '',
                  isConvSelected(c) ? 'is-selected' : '',
                  idx < visibleConversations.length - 1 ? 'has-divider' : '',
                  c.unread_count > 0 ? 'has-unread' : '',
                ]"
                :title="compact ? convName(c) : undefined"
              >
              <div
                class="conv-avatar-wrap select-none"
                style="-webkit-touch-callout: none; -webkit-user-select: none; user-select: none;"
                @touchstart.stop.passive="onAvatarHoldStart($event, c)"
                @touchmove.stop.passive="onAvatarHoldMove($event)"
                @touchend.stop="onAvatarHoldEnd($event)"
                @touchcancel.stop="clearAvatarHold"
                @pointerdown.stop="onAvatarPointerDown($event, c)"
                @pointermove.stop="onAvatarPointerMove($event)"
                @pointerup.stop="onAvatarPointerUp($event)"
                @pointercancel.stop="clearAvatarHold"
                @contextmenu.prevent.stop="openChatPreview(c)"
              >
                <MessengerAvatar
                  :user="convUser(c)"
                  size="md"
                  :saved="isSaved(c)"
                  :online="!isConvSelected(c) && showOnline(c)"
                />
                <transition name="tg-pop">
                  <span
                    v-if="isConvSelected(c)"
                    class="conv-select-badge"
                    aria-hidden="true"
                  >
                    <SolarIcon name="checkBold" class="w-3 h-3" />
                  </span>
                </transition>
                <span
                  v-if="compact && c.unread_count > 0"
                  class="conv-compact-badge"
                  :class="{ 'is-muted': isMuted(c) }"
                >
                  {{ unreadLabel(c.unread_count) }}
                </span>
              </div>
              <div v-if="!compact" class="conv-row-body flex-1 min-w-0 select-none">
                <div class="conv-row-top">
                  <div class="conv-row-title min-w-0">
                    <SolarIcon
                      v-if="c.type === 'group'"
                      name="usersGroupBold"
                      class="conv-row-type"
                    />
                    <SolarIcon
                      v-else-if="c.type === 'channel'"
                      name="channelBold"
                      class="conv-row-type"
                    />
                    <span class="conv-row-name">{{ convName(c) }}</span>
                    <SolarIcon
                      v-if="isMuted(c)"
                      name="bellOffBold"
                      class="conv-row-mute"
                    />
                  </div>
                  <span
                    class="conv-row-time"
                    :class="{ 'is-unread': c.unread_count > 0 && !isMuted(c) }"
                  >{{ lastTime(c) }}</span>
                </div>
                <div class="conv-row-bottom">
                  <span
                    class="conv-row-preview flex-1"
                    :class="[
                      typingLabelFor(c) ? 'is-typing' : '',
                      typingActivityFor(c) ? `is-${typingActivityFor(c)}` : '',
                      hasDraftPreview(c) ? 'is-draft' : '',
                    ]"
                  >
                    <span
                      v-if="typingLabelFor(c)"
                      class="truncate conv-typing-text"
                    >
                      <span class="conv-typing-label">{{
                        typingLabelFor(c)
                      }}</span>
                      <span class="typing-dots" aria-hidden="true">
                        <span class="typing-dot" />
                        <span class="typing-dot" />
                        <span class="typing-dot" />
                      </span>
                    </span>
                    <template v-else>
                      <span
                        v-if="lastIsMine(c) && !hasDraftPreview(c)"
                        class="conv-row-ticks flex-shrink-0 leading-none"
                        :class="{
                          'is-read': lastRead(c),
                          'is-delivered': lastDelivered(c) && !lastRead(c),
                        }"
                      >
                        <SolarIcon
                          v-if="lastFailed(c)"
                          name="alertCircle"
                          class="w-3.5 h-3.5 text-red-500"
                        />
                        <PendingClockIcon
                          v-else-if="lastPending(c)"
                          icon-class="w-3.5 h-3.5 opacity-80"
                        />
                        <SolarIcon
                          v-else-if="lastRead(c)"
                          name="doubleCheckBold"
                          class="w-3.5 h-3.5"
                        />
                        <SolarIcon
                          v-else-if="lastDelivered(c)"
                          name="doubleCheckBold"
                          class="w-3.5 h-3.5"
                        />
                        <SolarIcon
                          v-else
                          name="checkBold"
                          class="w-3.5 h-3.5"
                        />
                      </span>
                      <span class="conv-row-snippet truncate">
                        <span
                          v-if="lastPreviewEmoji(c)"
                          class="conv-preview-emoji"
                          aria-hidden="true"
                        >{{ lastPreviewEmoji(c) }}</span>
                        <SolarIcon
                          v-else-if="lastPreviewKind(c) === 'gif'"
                          name="gifBold"
                          class="conv-preview-ico"
                        />
                        <span
                          v-if="lastPreviewAccent(c)"
                          class="conv-preview-label"
                          :class="`is-${lastPreviewKind(c)}`"
                        >{{ lastPreviewAccent(c) }}</span>
                        <span
                          v-if="lastPreviewAccent(c) && lastSnippet(c)"
                          class="conv-preview-sep"
                          aria-hidden="true"
                        >, </span>
                        <span v-if="lastSnippet(c)" class="conv-preview-text truncate">{{ lastSnippet(c) }}</span>
                      </span>
                    </template>
                  </span>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <SolarIcon
                      v-if="isPinned(c)"
                      name="pinBold"
                      class="conv-row-pin"
                    />
                    <span
                      v-if="hasUnreadMention(c)"
                      class="conv-row-mention-badge"
                      aria-label="@"
                    >@</span>
                    <span
                      v-if="c.unread_count > 0"
                      class="conv-row-badge"
                      :class="{ 'is-muted': isMuted(c) }"
                    >
                      {{ unreadLabel(c.unread_count) }}
                    </span>
                  </div>
                </div>
              </div>
            </button>
            </div>
            <div
              v-if="showArchived && !archivedConversations.length"
              class="px-4 py-10 text-center text-[12.5px] text-gray-400"
            >
              {{ $t("messenger.archivedEmpty") }}
            </div>
          </div>
          <MessengerSkeleton
            v-if="convLoadingMore"
            variant="conversations"
            :count="2"
            class="mt-1"
          />
        </div>
      </div>

      <!-- Contacts FAB -->
      <transition name="fab-pop">
        <button
          v-show="fabVisible && !compact"
          type="button"
          class="absolute bottom-5 rtl:left-5 ltr:right-5 w-14 h-14 rounded-full bg-[var(--tg-blue)] hover:bg-[var(--tg-blue-hover)] text-[var(--tg-on-accent,#fff)] shadow-lg active:scale-95 transition flex items-center justify-center z-20"
          :title="$t('messenger.contacts')"
          @click.stop="openContacts"
        >
          <SolarIcon name="chatPlus" class="w-7 h-7" />
        </button>
      </transition>
    </div>

    <!-- ============ BODY: SEARCH ============ -->
    <transition name="panel-fade">
      <div
        v-if="panel === 'search'"
        class="messenger-search-results flex-1 overflow-y-auto custom-scrollbar min-h-0 bg-[#f4f4f5] dark:bg-[#0e1621]"
      >
        <!-- Recent searches (no query) -->
        <template v-if="!query.trim()">
          <div v-if="recentSearches.length" class="pt-3 pb-5">
            <div class="tg-card mx-3 overflow-hidden">
              <div
                class="flex items-center justify-between px-3.5 py-2.5 border-b border-black/[0.06] dark:border-white/[0.06]"
              >
                <p class="text-[12px] font-medium text-[#a2acb4]">
                  {{ $t("messenger.recentSearches") }}
                </p>
                <button
                  @click="clearRecents"
                  class="text-[12px] font-medium text-red-500 hover:text-red-600"
                >
                  {{ $t("messenger.clearAll") }}
                </button>
              </div>
              <div
                v-for="(term, i) in recentSearches"
                :key="'r' + i"
                :class="[
                  'group w-full flex items-center gap-2.5 px-3 py-2 hover:bg-black/[0.04] dark:hover:bg-white/5 transition',
                  i < recentSearches.length - 1
                    ? 'border-b border-black/[0.06] dark:border-white/[0.06]'
                    : '',
                ]"
              >
                <button
                  class="flex items-center gap-2.5 flex-1 min-w-0 text-start"
                  @click="runRecentSearch(term)"
                >
                  <span
                    class="w-8 h-8 rounded-full bg-white dark:bg-[#17212b] ring-1 ring-black/[0.04] dark:ring-white/[0.06] flex items-center justify-center text-[#a2acb4] flex-shrink-0"
                  >
                    <SolarIcon name="clock" class="w-3.5 h-3.5" />
                  </span>
                  <span
                    class="text-[13px] text-gray-700 dark:text-gray-200 truncate"
                    >{{ term }}</span
                  >
                </button>
                <button
                  @click="removeRecent(i)"
                  class="p-1.5 rounded-full text-[#a2acb4] hover:bg-black/[0.04] dark:hover:bg-white/10 opacity-0 group-hover:opacity-100 transition flex-shrink-0"
                >
                  <SolarIcon name="close" class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
          <div v-else class="px-4 py-12 text-center text-[13px] text-[#a2acb4]">
            {{ $t("messenger.searchEverywhere") }}
          </div>
        </template>

        <!-- Below min length: chat name matches only + hint -->
        <template v-else-if="!queryMeetsMin">
          <div class="pt-3 pb-5 space-y-3">
            <div v-if="convMatches.length" class="tg-card mx-3 overflow-hidden">
              <p
                class="px-3.5 py-2 text-[12px] font-medium text-[#a2acb4] border-b border-black/[0.06] dark:border-white/[0.06]"
              >
                {{ $t("messenger.conversationsSection") }}
              </p>
              <button
                v-for="(c, idx) in convMatches"
                :key="'sc' + c.id"
                type="button"
                @click="onSearchSelectConversation(c)"
                :class="[
                  'w-full flex items-center gap-2.5 px-3 py-2 hover:bg-black/[0.04] dark:hover:bg-white/5 transition text-start',
                  idx < convMatches.length - 1
                    ? 'border-b border-black/[0.06] dark:border-white/[0.06]'
                    : '',
                ]"
              >
                <MessengerAvatar
                  :user="convUser(c)"
                  size="md"
                  :saved="isSaved(c)"
                  :online="showOnline(c)"
                />
                <span class="text-[13px] font-medium text-gray-800 dark:text-gray-100 truncate">{{
                  convName(c)
                }}</span>
              </button>
            </div>
            <div class="mx-3 px-4 py-8 text-center text-[13px] text-[#a2acb4]">
              {{ $t("messenger.searchMinChars", { count: searchMinChars }) }}
            </div>
          </div>
        </template>

        <!-- Results (with query) -->
        <template v-else>
          <div class="pt-3 pb-5 space-y-3">
            <div v-if="convMatches.length" class="tg-card mx-3 overflow-hidden">
              <p
                class="px-3.5 py-2 text-[12px] font-medium text-[#a2acb4] border-b border-black/[0.06] dark:border-white/[0.06]"
              >
                {{ $t("messenger.conversationsSection") }}
              </p>
              <button
                v-for="(c, idx) in convMatches"
                :key="'c' + c.id"
                @click="onSearchSelectConversation(c)"
                @contextmenu.prevent="openConvMenu($event, c)"
                :class="[
                  'w-full flex items-center gap-2.5 px-3 py-2 hover:bg-black/[0.04] dark:hover:bg-white/5 transition text-start',
                  idx < convMatches.length - 1
                    ? 'border-b border-black/[0.06] dark:border-white/[0.06]'
                    : '',
                ]"
              >
                <MessengerAvatar
                  :user="convUser(c)"
                  size="md"
                  :saved="isSaved(c)"
                  :online="showOnline(c)"
                />
                <span
                  class="text-[13px] font-medium text-gray-800 dark:text-gray-100 truncate"
                  >{{ convName(c) }}</span
                >
              </button>
            </div>

            <div
              v-if="searching || globalResults.length"
              class="tg-card mx-3 overflow-hidden"
            >
              <p
                class="px-3.5 py-2 text-[12px] font-medium text-[#a2acb4] border-b border-black/[0.06] dark:border-white/[0.06]"
              >
                {{ $t("messenger.usersSection") }}
              </p>
              <MessengerSkeleton
                v-if="searching && !globalResults.length"
                variant="users"
                :count="4"
              />
              <button
                v-for="(u, idx) in globalResults"
                :key="'u' + u.id"
                @click="onSearchStartChat(u)"
                @contextmenu.prevent="openUserMenu($event, u)"
                :class="[
                  'w-full flex items-center gap-2.5 px-3 py-2 hover:bg-black/[0.04] dark:hover:bg-white/5 transition text-start',
                  idx < globalResults.length - 1
                    ? 'border-b border-black/[0.06] dark:border-white/[0.06]'
                    : '',
                ]"
              >
                <MessengerAvatar :user="u" size="md" :online="!!u?.is_online" />
                <div class="flex-1 min-w-0">
                  <div
                    class="text-[13px] font-medium text-gray-800 dark:text-gray-100 truncate"
                  >
                    {{ partnerName(u) }}
                  </div>
                  <div class="text-[12px] text-[#a2acb4] truncate">
                    @{{ u.username }}
                  </div>
                </div>
              </button>
            </div>

            <div
              v-if="communityResults.length"
              class="tg-card mx-3 overflow-hidden"
            >
              <p
                class="px-3.5 py-2 text-[12px] font-medium text-[#a2acb4] border-b border-black/[0.06] dark:border-white/[0.06]"
              >
                {{ $t("messenger.communitiesSection") !== "messenger.communitiesSection" ? $t("messenger.communitiesSection") : "گروه‌ها و کانال‌ها" }}
              </p>
              <button
                v-for="(c, idx) in communityResults"
                :key="'cm' + c.id"
                type="button"
                @click="onSearchSelectCommunity(c)"
                :class="[
                  'w-full flex items-center gap-2.5 px-3 py-2 hover:bg-black/[0.04] dark:hover:bg-white/5 transition text-start',
                  idx < communityResults.length - 1
                    ? 'border-b border-black/[0.06] dark:border-white/[0.06]'
                    : '',
                ]"
              >
                <MessengerAvatar
                  :user="{ id: c.id, first_name: c.title, profile_pic: c.avatar, username: c.username }"
                  size="md"
                />
                <div class="flex-1 min-w-0">
                  <div class="text-[13px] font-medium text-gray-800 dark:text-gray-100 truncate">
                    {{ c.title }}
                  </div>
                  <div class="text-[12px] text-[#a2acb4] truncate">
                    <span v-if="c.username" dir="ltr">@{{ c.username }} · </span>
                    {{ c.type === 'channel' ? $t('messenger.subscribersCount', { count: c.member_count || 0 }) : $t('messenger.membersCount', { count: c.member_count || 0 }) }}
                  </div>
                </div>
              </button>
            </div>

            <div
              v-if="messageResults.length || searchingMessages"
              class="tg-card mx-3 overflow-hidden"
            >
              <p
                class="px-3.5 py-2 text-[12px] font-medium text-[#a2acb4] border-b border-black/[0.06] dark:border-white/[0.06]"
              >
                {{ $t("messenger.messagesSection") }}
              </p>
              <MessengerSkeleton
                v-if="searchingMessages && !messageResults.length"
                variant="conversations"
                :count="3"
              />
              <button
                v-for="(m, idx) in messageResults"
                :key="'m' + m.id"
                type="button"
                @click="onSearchSelectMessage(m)"
                :class="[
                  'w-full flex items-center gap-2.5 px-3 py-2 hover:bg-black/[0.04] dark:hover:bg-white/5 transition text-start',
                  idx < messageResults.length - 1
                    ? 'border-b border-black/[0.06] dark:border-white/[0.06]'
                    : '',
                ]"
              >
                <MessengerAvatar
                  :user="messageHitUser(m)"
                  size="md"
                  :saved="m.conversation?.type === 'saved'"
                />
                <div class="flex-1 min-w-0">
                  <div class="flex items-center justify-between gap-2">
                    <span
                      class="text-[13px] font-medium text-gray-800 dark:text-gray-100 truncate"
                      >{{ messageHitName(m) }}</span
                    >
                    <span
                      class="text-[11px] text-[#a2acb4] flex-shrink-0 tabular-nums"
                      >{{ messageHitTime(m) }}</span
                    >
                  </div>
                  <div
                    class="text-[12px] text-[#707579] dark:text-[#a2acb4] truncate mt-0.5"
                    dir="auto"
                  >
                    <template
                      v-for="(seg, si) in messageHitSegs(m)"
                      :key="'hs' + si"
                    >
                      <mark v-if="seg.hit" class="msg-global-search-hit">{{
                        seg.text
                      }}</mark>
                      <template v-else>{{ seg.text }}</template>
                    </template>
                  </div>
                </div>
              </button>
            </div>

            <div
              v-if="
                !searching &&
                !searchingMessages &&
                !globalResults.length &&
                !communityResults.length &&
                !convMatches.length &&
                !messageResults.length
              "
              class="mx-3 px-4 py-8 text-center text-[13px] text-[#a2acb4]"
            >
              {{ $t("messenger.noResults") }}
            </div>
          </div>
        </template>
      </div>
    </transition>

    <!-- ============ BODY: MENU ============ -->
    <transition name="panel-fade">
      <MenuPanel
        v-if="panel === 'menu'"
        ref="menuPanel"
        class="flex-1 min-h-0"
        :contacts="contacts"
        @close="closeMenu"
        @start-chat="onMenuStartChat"
        @update-contact="(p) => $emit('update-contact', p)"
        @delete-contact="(id) => $emit('delete-contact', id)"
        @rename-contact="(c) => $emit('rename-contact', c)"
        @block-user="(id) => $emit('block-user', id)"
        @unblock-user="(id) => $emit('unblock-user', id)"
        @contact-menu="({ event, contact }) => openContactMenu(event, contact)"
        @open-saved="onMenuOpenSaved"
        @community-created="(c) => $emit('community-created', c)"
        @select-conversation="onMenuSelectConversation"
        @open-message="onMenuOpenMessage"
        @open-community-info="onMenuOpenCommunityInfo"
        @open-join-preview="(p) => $emit('open-join-preview', p)"
        @exit="$emit('exit')"
        @request-logout="$emit('request-logout')"
      />
    </transition>

    <!-- ============ BODY: FORWARD PICKER ============ -->
    <transition name="panel-fade">
      <ForwardPickerPanel
        v-if="panel === 'forward'"
        ref="forwardPanel"
        class="flex-1 min-h-0"
        :conversations="conversations"
        :contacts="contacts"
        :me-id="meId"
        @close="closeForward"
        @pick-conversation="(p) => $emit('forward-pick-conversation', p)"
        @pick-user="(p) => $emit('forward-pick-user', p)"
        @pick-saved="$emit('forward-pick-saved')"
        @send-targets="(p) => $emit('forward-send-targets', p)"
      />
    </transition>

    <AccountMenu
      :visible="accountMenuOpen"
      :anchor-rect="accountMenuAnchor"
      @close="accountMenuOpen = false"
      @navigate="onAccountNavigate"
    />

    <ContextMenu
      :visible="convMenu.visible"
      :x="convMenu.x"
      :y="convMenu.y"
      :items="convMenuItems"
      icon-set="solar"
      @select="onConvMenuSelect"
      @close="convMenu.visible = false"
    />

    <ContextMenu
      :visible="entityMenu.visible"
      :x="entityMenu.x"
      :y="entityMenu.y"
      :items="entityMenuItems"
      icon-set="solar"
      @select="onEntityMenuSelect"
      @close="entityMenu.visible = false"
    />
  </div>
</template>

<script>
import { useMessengerStore } from '@/stores/messenger'
import { useAuthStore } from '@/stores/auth'
import { bodyMentionsUsername } from './messageLinks'
import { mapState } from 'pinia'
import { searchUsers, searchAllMessages, searchCommunities, previewJoin } from "@/services/messenger";
import ContextMenu from "./ContextMenu.vue";
import AccountMenu from "./AccountMenu.vue";
import MenuPanel from "./MenuPanel.vue";
import ForwardPickerPanel from "./ForwardPickerPanel.vue";
import MessengerSkeleton from "./MessengerSkeleton.vue";
import MessengerAvatar from "./MessengerAvatar.vue";
import PendingClockIcon from "./PendingClockIcon.vue";
import ContactOnboardingPanel from "./ContactOnboardingPanel.vue";
import MediaMiniPlayer from "./MediaMiniPlayer.vue";
import { isCallLogMine, getCallLogSummary } from "./callLogHelpers";
import SuggestedContactsCarousel, {
  buildSuggestedContacts,
} from "./SuggestedContactsCarousel.vue";
import SolarIcon from "./SolarIcon.vue";
import { formatTypingStatus } from "./typingHelpers";
import { stripFormatMarkers } from "./messageFormat";
import { splitHighlight } from "./textHelpers";
import { isAnimationMessage, isStickerMessage } from "./stickerGifLibrary";
import { shapeUiDigits } from "./appearance";
import { runThemeViewTransition } from "@/utils/themePreference";
import { readChatSwipeAction, evaluateStartToEndSwipe } from "./chatSwipeSettings";
import {
  SEARCH_MIN_CHARS,
  meetsSearchMin,
  searchCachedMessages,
  mergeMessageSearchHits,
} from "./searchHelpers";
import { peerDisplayName, conversationPartner } from "@/utils/messengerPeerName";
import { cachedSidebarSnippet } from "@/utils/messengerSidebarPreview";
import { subscribeAppLock, lockAppNow, isAppLockEnabled, isAppLocked } from "./appLock";
import { canClearConversationHistory } from "./chatLock";
import { LOCKED_PLACEHOLDER } from "@/crypto/messenger";
import { LONG_PRESS_MS } from "./motion";
import {
  hasImportedContacts,
  isContactOnboardingSkipped,
  clearContactOnboardingSkip,
} from "@/utils/contactSync";
import {
  connectionStatusI18nKey,
  connectionStatusShowsDots,
  isConnectionHealthy,
  resolveConnectionDisplayStatus,
} from "@/utils/connectionStatus";

const RECENTS_KEY = "messenger_recent_searches";

function readRecents() {
  try {
    const v = JSON.parse(localStorage.getItem(RECENTS_KEY));
    return Array.isArray(v) ? v : [];
  } catch (e) {
    return [];
  }
}

export default {
		setup() { return { messengerStore: useMessengerStore(), authStore: useAuthStore() } },
  components: {
    MessengerAvatar,
    ContextMenu,
    AccountMenu,
    MenuPanel,
    ForwardPickerPanel,
    MessengerSkeleton,
    PendingClockIcon,
    ContactOnboardingPanel,
    SuggestedContactsCarousel,
    MediaMiniPlayer,
    SolarIcon,
  },
  props: {
    conversations: { type: Array, default: () => [] },
    contacts: { type: Array, default: () => [] },
    activeId: { type: [Number, String], default: null },
    meId: { type: [Number, String], default: null },
    loading: { type: Boolean, default: false },
    connected: { type: Boolean, default: false },
    connectionState: { type: String, default: "connecting" },
    connectionDisplayStatus: { type: String, default: "" },
    networkOnline: { type: Boolean, default: true },
    convHasMore: { type: Boolean, default: false },
    convLoadingMore: { type: Boolean, default: false },
    compact: { type: Boolean, default: false },
  },
  emits: [
    "select",
    "preview-chat",
    "open-join-preview",
    "load-more-conversations",
    "start-chat",
    "update-contact",
    "delete-contact",
    "exit",
    "request-logout",
    "mark-read",
    "mark-unread",
    "mute",
    "archive",
    "pin",
    "batch-pin",
    "batch-mute",
    "batch-archive",
    "batch-mark-read",
    "batch-mark-unread",
    "batch-delete-conversations",
    "clear-conversation",
    "delete-conversation",
    "add-contact",
    "rename-contact",
    "block-user",
    "unblock-user",
    "add-user-contact",
    "open-saved",
    "community-created",
    "open-profile",
    "open-message",
    "jump-to-message",
    "open-playlist",
    "forward-pick-conversation",
    "forward-pick-user",
    "forward-pick-saved",
    "forward-send-targets",
    "forward-cancel",
    "panel-change",
  ],
  data() {
    return {
      panel: "list", // list | search | menu | forward
      searchExpanded: false,
      query: "",
      globalResults: [],
      communityResults: [],
      messageResults: [],
      searching: false,
      searchingMessages: false,
      searchTimer: null,
      recentSearches: readRecents(),
      convMenu: { visible: false, x: 0, y: 0, conv: null },
      selectedConvIds: [],
      selectionMenuOpen: false,
      accountMenuOpen: false,
      accountMenuAnchor: null,
      headerMenuOpen: false,
      themeDark:
        typeof document !== "undefined" &&
        document.documentElement.classList.contains("dark"),
      entityMenu: { visible: false, x: 0, y: 0, kind: null, payload: null },
      lpTimer: null,
      lpStartPos: null,
      lpSuppressClick: false,
      fabVisible: true,
      lastScrollTop: 0,
      appLockEnabled: isAppLockEnabled(),
      appLocked: isAppLocked(),
      unsubAppLock: null,
      onboardingSkipped: isContactOnboardingSkipped(),
      syncedContactsReady: false,
      retryingConnection: false,
      showArchived: false,
      archivedQuery: "",
      chatSwipeAction: readChatSwipeAction(),
      swipeSuppressClickUntil: 0,
      swipeDrag: {
        id: null,
        conv: null,
        pointerId: null,
        startX: 0,
        startY: 0,
        offset: 0,
        distance: 0,
        committed: false,
        axis: null,
      },
    };
  },
  computed: {
    ...mapState(useMessengerStore, ["messages", "syncedContacts", "syncedContactsLoading"]),
    ...mapState(useMessengerStore, [
      "typingByConversation",
      "draftForConversation",
    ]),
    syncedRegistered() {
      return this.syncedContacts?.registered || [];
    },
    archivedConversations() {
      return this.sortConversationsList(
        (this.conversations || []).filter((c) => !this.isSaved(c) && !!(c?.pivot?.archived_at)),
      );
    },
    visibleConversations() {
      if (this.showArchived && !this.compact) {
        return this.archivedConversations;
      }
      return this.sortConversationsList(
        (this.conversations || []).filter((c) => !(c?.pivot?.archived_at)),
      );
    },
    convSelectionMode() {
      return this.selectedConvIds.length > 0;
    },
    selectedConvs() {
      const idSet = new Set(this.selectedConvIds.map((id) => Number(id)));
      return (this.conversations || []).filter(
        (c) => this.isConvSelectable(c) && idSet.has(Number(c.id)),
      );
    },
    allSelectedPinned() {
      return this.selectedConvs.length > 0 && this.selectedConvs.every((c) => this.isPinned(c));
    },
    allSelectedMuted() {
      return this.selectedConvs.length > 0 && this.selectedConvs.every((c) => this.isMuted(c));
    },
    allSelectedArchived() {
      return this.selectedConvs.length > 0 && this.selectedConvs.every((c) => !!(c?.pivot?.archived_at));
    },
    anySelectedUnread() {
      return this.selectedConvs.some((c) => Number(c?.unread_count || 0) > 0);
    },
    archivedPreviewText() {
      return this.archivedConversations
        .slice(0, 3)
        .map((c) => this.convName(c))
        .filter(Boolean)
        .join("، ");
    },
    hasImported() {
      return hasImportedContacts(this.syncedContacts);
    },
    suggestedPreview() {
      return buildSuggestedContacts({
        syncedRegistered: this.syncedRegistered,
        contacts: this.contacts,
        meId: this.meId,
        limit: 10,
      });
    },
    /** No chats + no address-book import → dedicated onboarding (unless skipped). */
    showContactOnboarding() {
      if (this.loading || this.conversations.length) return false;
      if (!this.syncedContactsReady) return false;
      if (this.onboardingSkipped) return false;
      return !this.hasImported;
    },
    /** Imported contacts, no chats → suggested avatars carousel. */
    showSuggestedContacts() {
      if (this.loading || this.conversations.length) return false;
      if (!this.syncedContactsReady) return false;
      if (!this.hasImported && !this.contacts.length) return false;
      return this.suggestedPreview.length > 0;
    },
    /** Hold empty UI until we know whether to onboard or suggest. */
    emptyStatePending() {
      return !this.loading && !this.conversations.length && !this.syncedContactsReady;
    },
    searchMinChars() {
      return SEARCH_MIN_CHARS;
    },
    queryMeetsMin() {
      return meetsSearchMin(this.query);
    },
    /** Precomputed typing subtitles for visible conversations (avoids repeat work in template). */
    typingStatusMap() {
      const by = this.typingByConversation || {};
      const fallback = this.$t("messenger.user");
      const out = {};
      this.conversations.forEach((c) => {
        if (!c?.id) return;
        const users = by[c.id] || by[String(c.id)];
        if (!users?.length) return;
        const status = formatTypingStatus(this.$t.bind(this), users, {
          privateChat: !this.isCommunity(c) && !this.isSaved(c),
          fallbackName: fallback,
        });
        if (status) out[String(c.id)] = status;
      });
      return out;
    },
    typingLabelMap() {
      const out = {};
      Object.entries(this.typingStatusMap).forEach(([id, status]) => {
        if (status?.label) out[id] = status.label;
      });
      return out;
    },
    statusConnected() {
      return this.connected || this.connectionState === "connected";
    },
    resolvedDisplayStatus() {
      if (this.connectionDisplayStatus) return this.connectionDisplayStatus;
      return resolveConnectionDisplayStatus({
        state: this.connectionState,
        isOnline: this.networkOnline,
        networkConfirmedDown: this.connectionState === "unavailable",
        everConnected: false,
        reconnectAttempt: 0,
      });
    },
    showConnectionStatus() {
      return !isConnectionHealthy(this.resolvedDisplayStatus);
    },
    connectionStatusKey() {
      return connectionStatusI18nKey(this.resolvedDisplayStatus);
    },
    connectionStatusText() {
      const key = this.connectionStatusKey;
      return key ? this.$t(key) : "";
    },
    connectionStatusDots() {
      return connectionStatusShowsDots(this.resolvedDisplayStatus);
    },
    isDark() {
      return this.themeDark;
    },
    isPersianLocale() {
      const loc = String(this.$i18n?.locale || '').toLowerCase();
      if (loc) return loc.startsWith('fa');
      return typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    },
    canCreateGroups() {
      return this.messengerStore.systemConfig?.features?.groups !== false;
    },
    canCreateChannels() {
      return this.messengerStore.systemConfig?.features?.channels !== false;
    },
    canUseCalls() {
      const calls = this.messengerStore.systemConfig?.calls;
      return !!(calls?.audio_allowed || calls?.video_allowed);
    },
    convMatches() {
      const q = this.query.trim().toLowerCase();
      if (!q) return [];
      const source = this.showArchived ? this.archivedConversations : this.conversations;
      return source.filter((c) =>
        this.convName(c).toLowerCase().includes(q),
      );
    },
    convMenuItems() {
      const c = this.convMenu.conv;
      if (!c) return [];
      const items = [
        { label: this.$t("messenger.open"), icon: "arrowRight", value: "open" },
      ];
      if (this.isConvSelectable(c)) {
        items.push({
          label: this.$t("messenger.select"),
          icon: "select",
          value: "select",
        });
      }
      if (c.unread_count > 0) {
        items.push({
          label: this.$t("messenger.markRead"),
          icon: "doubleCheck",
          value: "mark-read",
        });
      }
      const muted = !!(c.pivot && c.pivot.muted_at);
      items.push({
        label: muted ? this.$t("messenger.unmute") : this.$t("messenger.mute"),
        icon: muted ? "bell" : "bellOff",
        value: "mute",
      });
      if (!this.isSaved(c)) {
        const archived = !!(c.pivot && c.pivot.archived_at);
        items.push({
          label: archived ? this.$t("messenger.unarchiveChat") : this.$t("messenger.archiveChat"),
          icon: "archive",
          value: "archive",
        });
      }
      items.push({ divider: true });
      if (canClearConversationHistory(c, this.meId)) {
        items.push({
          label: this.$t("messenger.clearConversation"),
          icon: "eraser",
          value: "clear",
        });
      }
      if (!this.isSaved(c)) {
        items.push({
          label: this.$t("messenger.deleteConversation"),
          icon: "trash",
          value: "delete",
          danger: true,
        });
      }
      return items;
    },
    entityMenuItems() {
      const { kind, payload } = this.entityMenu;
      if (!payload) return [];
      if (kind === "contact") {
        const blocked = !!payload.is_blocked;
        return [
          {
            label: this.$t("messenger.sendMessage"),
            icon: "open",
            value: "message",
          },
          { label: this.$t("messenger.rename"), icon: "edit", value: "rename" },
          {
            label: payload.is_favorite
              ? this.$t("messenger.unfavorite")
              : this.$t("messenger.favorite"),
            icon: "star",
            value: "favorite",
          },
          { divider: true },
          {
            label: blocked
              ? this.$t("messenger.unblock")
              : this.$t("messenger.block"),
            icon: blocked ? "bell" : "bellOff",
            value: blocked ? "unblock" : "block",
            danger: !blocked,
          },
          {
            label: this.$t("messenger.deleteContact"),
            icon: "trash",
            value: "delete",
            danger: true,
          },
        ];
      }
      return [
        {
          label: this.$t("messenger.sendMessage"),
          icon: "open",
          value: "message",
        },
        { label: this.$t("messenger.addContact"), icon: "edit", value: "add" },
        { divider: true },
        {
          label: this.$t("messenger.block"),
          icon: "bellOff",
          value: "block",
          danger: true,
        },
      ];
    },
  },
  watch: {
    panel(next) {
      this.$emit("panel-change", next);
    },
  },
  beforeUnmount() {
    this.lpClear();
    document.removeEventListener("pointerdown", this.onDocPointerDown, true);
    window.removeEventListener("messenger-swipe-setting-changed", this.onSwipeSettingChanged);
    document.documentElement.removeEventListener(
      "onChangeTheme",
      this.syncThemeDark,
    );
    if (typeof this.unsubAppLock === "function") this.unsubAppLock();
  },
  mounted() {
    document.addEventListener("pointerdown", this.onDocPointerDown, true);
    window.addEventListener("messenger-swipe-setting-changed", this.onSwipeSettingChanged);
    document.documentElement.addEventListener(
      "onChangeTheme",
      this.syncThemeDark,
    );
    this.appLockEnabled = isAppLockEnabled();
    this.appLocked = isAppLocked();
    this.unsubAppLock = subscribeAppLock((snap) => {
      this.appLockEnabled = !!snap.enabled;
      this.appLocked = !!snap.locked;
    });
    this.ensureSyncedContacts();
  },
  methods: {
    onDocPointerDown(e) {
      if (!this.headerMenuOpen) return;
      const wrap = this.$refs.headerMenuWrap;
      if (wrap && !wrap.contains(e.target)) {
        this.headerMenuOpen = false;
      }
    },
    syncThemeDark() {
      this.themeDark = document.documentElement.classList.contains("dark");
    },
    lockNow() {
      lockAppNow();
    },
    onRetryConnection() {
      if (this.retryingConnection) return;
      this.retryingConnection = true;
      if (typeof window !== "undefined" && window.location) {
        window.location.reload();
      }
    },
    async ensureSyncedContacts() {
      try {
        await this.messengerStore.fetchSyncedContacts();
      } catch {
        /* offline / first paint */
      } finally {
        this.syncedContactsReady = true;
      }
    },
    onOnboardingSkip() {
      this.onboardingSkipped = true;
    },
    onOnboardingSynced() {
      this.onboardingSkipped = false;
      this.syncedContactsReady = true;
    },
    retryContactImport() {
      clearContactOnboardingSkip();
      this.onboardingSkipped = false;
      if (this.hasImported) {
        this.openMenu("contactSync");
        return;
      }
      // Re-show dedicated onboarding in the list empty state.
    },
    onSuggestedSelect(user) {
      if (!user) return;
      this.$emit("start-chat", user);
    },
    scrollToConversation(conversationId) {
      if (conversationId == null) return;
      this.$nextTick(() => {
        const box = this.$refs.scrollBox;
        if (!box) return;
        const el = box.querySelector(`[data-conv-id="${conversationId}"]`);
        if (el) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
    },
    // Called by the parent's back-button handler. Step one level back inside the
    // sidebar (close open context menus, search, or menu levels). Returns true
    // when a level was consumed.
    // True only when the sidebar shows the bare conversation list with no menu,
    // search panel, or open context menu — i.e. the messenger's real root.
    isAtListRoot() {
      return (
        this.panel === "list" &&
        !this.searchExpanded &&
        !this.headerMenuOpen &&
        !this.accountMenuOpen &&
        !this.convMenu.visible &&
        !this.entityMenu.visible &&
        !this.selectionMenuOpen &&
        !this.convSelectionMode
      );
    },
    handleBack() {
      if (this.selectionMenuOpen) {
        this.selectionMenuOpen = false;
        return true;
      }
      if (this.convSelectionMode) {
        this.clearConvSelection();
        return true;
      }
      if (this.headerMenuOpen) {
        this.headerMenuOpen = false;
        return true;
      }
      if (this.accountMenuOpen) {
        this.accountMenuOpen = false;
        return true;
      }
      if (this.convMenu.visible) {
        this.convMenu.visible = false;
        return true;
      }
      if (this.entityMenu.visible) {
        this.entityMenu.visible = false;
        return true;
      }
      if (this.panel === "forward") {
        const fp = this.$refs.forwardPanel;
        if (fp && typeof fp.handleBack === "function" && fp.handleBack())
          return true;
        this.closeForward();
        return true;
      }
      if (this.panel === "menu") {
        const mp = this.$refs.menuPanel;
        if (mp && typeof mp.handleBack === "function" && mp.handleBack())
          return true;
        this.closeMenu();
        return true;
      }
      if (this.searchExpanded || this.panel === "search") {
        this.collapseSearch();
        return true;
      }
      if (this.showArchived) {
        this.closeArchivedView();
        return true;
      }
      return false;
    },
    closeArchivedView() {
      this.showArchived = false;
    },
    // -------- Panels --------
    expandSearch() {
      this.searchExpanded = true;
      this.panel = "search";
      this.accountMenuOpen = false;
      this.$nextTick(() => this.$refs.searchInput?.focus());
    },
    /** Collapse search field but keep the query for the expand animation. */
    collapseSearch() {
      this.searchExpanded = false;
      this.panel = "list";
      // Do not clear query — Telegram preserves it across collapse/expand.
      this.$refs.searchInput?.blur?.();
    },
    openSearch() {
      this.expandSearch();
    },
    closeSearch() {
      this.searchExpanded = false;
      this.panel = "list";
      this.query = "";
      this.globalResults = [];
      this.communityResults = [];
      this.globalResults = [];
      this.messageResults = [];
      this.searching = false;
      this.searchingMessages = false;
    },
    onSidebarPointerDown(e) {
      const target = e.target;
      if (
        this.selectionMenuOpen &&
        this.$refs.selectionMenuWrap &&
        target instanceof Node &&
        !this.$refs.selectionMenuWrap.contains(target)
      ) {
        this.selectionMenuOpen = false;
      }
      if (!this.searchExpanded) return;
      const header = this.$refs.listHeader;
      if (!(target instanceof Node)) return;
      // Clicks inside the header (input / clear / back) stay in search.
      if (header && header.contains(target)) return;
      // Clicks on search results stay in search.
      if (this.panel === "search") {
        const resultsRoot = this.$el?.querySelector?.(".messenger-search-results");
        if (resultsRoot && resultsRoot.contains(target)) return;
      }
      this.collapseSearch();
    },
    openMenu(view = "root") {
      this.panel = "menu";
      this.$nextTick(() => {
        const mp = this.$refs.menuPanel;
        if (mp && view !== "root" && typeof mp.go === "function") mp.go(view);
      });
    },
    closeMenu() {
      this.panel = "list";
    },
    openForward() {
      this.panel = "forward";
      this.messengerStore.fetchContacts().catch(() => {});
      this.$nextTick(() => this.$refs.forwardPanel?.armPicks?.());
    },
    /** Close forward picker. Pass `{ cancel: false }` after a successful pick. */
    closeForward({ cancel = true } = {}) {
      this.panel = "list";
      if (cancel) this.$emit("forward-cancel");
    },
    toggleAccountMenu() {
      this.headerMenuOpen = false;
      // Mobile: open the full-screen Telegram-style MenuPanel directly instead of a cramped dropdown.
      if (typeof window !== "undefined" && window.innerWidth < 768) {
        this.accountMenuOpen = false;
        this.openMenu("root");
        return;
      }
      if (this.accountMenuOpen) {
        this.accountMenuOpen = false;
        return;
      }
      const btn = this.$refs.menuBtn;
      this.accountMenuAnchor = btn ? btn.getBoundingClientRect() : null;
      this.accountMenuOpen = true;
    },
    toggleHeaderMenu() {
      this.accountMenuOpen = false;
      this.headerMenuOpen = !this.headerMenuOpen;
    },
    openCreateFromHeader(kind) {
      this.headerMenuOpen = false;
      this.panel = "menu";
      this.$nextTick(() => {
        const mp = this.$refs.menuPanel;
        if (mp && typeof mp.goCreate === "function") mp.goCreate(kind);
      });
    },
    openSavedFromHeader() {
      this.headerMenuOpen = false;
      this.$emit("open-saved");
    },
    openCallsFromHeader() {
      if (!this.canUseCalls) return;
      this.headerMenuOpen = false;
      this.panel = "menu";
      this.$nextTick(() => {
        const mp = this.$refs.menuPanel;
        if (mp && typeof mp.openCalls === "function") mp.openCalls("close");
        else if (mp && typeof mp.go === "function") mp.go("calls");
      });
    },
    toggleThemeFromHeader(e) {
      const next = this.themeDark ? "light" : "dark";
      runThemeViewTransition(e, () => {
        this.applyTheme(next);
      });
    },
    onAccountNavigate(value) {
      if (value === "exit") {
        this.$emit("exit");
        return;
      }
      if (value === "saved") {
        this.$emit("open-saved");
        return;
      }
      const viewMap = {
        profile: "profile",
        contacts: "contacts",
        settings: "settings",
        appearance: "appearance",
        language: "language",
        communities: "communities",
        joinCommunity: "joinCommunity",
      };
      const view = viewMap[value] || "root";
      this.openMenu(view);
    },
    onMenuSelectConversation(c) {
      if (!c) return;
      this.$emit("select", c);
      this.closeMenu();
    },
    onMenuOpenMessage(payload) {
      if (!payload?.conversation) return;
      this.$emit("open-message", payload);
      this.closeMenu();
    },
    onMenuOpenCommunityInfo(c) {
      if (!c) return;
      this.$emit("select", c);
      this.$nextTick(() => this.$emit("open-profile", c));
      this.closeMenu();
    },
    openContacts() {
      this.openMenu("contacts");
    },
    applyTheme(value) {
      if (value === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
      this.themeDark = value === "dark";
      localStorage.setItem("theme", value);
      document.documentElement.dispatchEvent(new Event("onChangeTheme"));
      this.messengerStore.saveSettings({ theme: value });
    },

    // -------- Recent searches --------
    saveRecents() {
      try {
        localStorage.setItem(RECENTS_KEY, JSON.stringify(this.recentSearches));
      } catch (e) {
        /* noop */
      }
    },
    rememberSearch() {
      const term = this.query.trim();
      if (!meetsSearchMin(term)) return;
      this.recentSearches = [
        term,
        ...this.recentSearches.filter((t) => t !== term),
      ].slice(0, 12);
      this.saveRecents();
    },
    removeRecent(i) {
      this.recentSearches = this.recentSearches.filter((_, idx) => idx !== i);
      this.saveRecents();
    },
    clearRecents() {
      this.recentSearches = [];
      this.saveRecents();
    },
    runRecentSearch(term) {
      this.query = term;
      this.onSearchInput();
    },

    // -------- Conversation helpers --------
    isSaved(c) {
      return c?.type === "saved";
    },
    isCommunity(c) {
      return c?.type === "group" || c?.type === "channel";
    },
    /** Online dot is presence for private partners only — never groups/channels/saved. */
    showOnline(c) {
      if (!c || this.isSaved(c) || this.isCommunity(c)) return false;
      return !!this.partnerOf(c)?.is_online;
    },
    typingLabelFor(c) {
      if (!c?.id) return null;
      return this.typingStatusMap[String(c.id)]?.label || null;
    },
    typingActivityFor(c) {
      if (!c?.id) return null;
      return this.typingStatusMap[String(c.id)]?.activity || null;
    },
    hasDraftPreview(c) {
      if (!c?.id || this.typingLabelFor(c)) return false;
      return !!this.draftForConversation(c.id)?.trim();
    },
    convUser(c) {
      if (this.isSaved(c))
        return c.users?.find((u) => u.id === this.meId) || {};
      if (this.isCommunity(c)) {
        return {
          id: c.id,
          first_name: c.title,
          profile_pic: c.avatar,
          username: c.username,
        };
      }
      return this.partnerOf(c);
    },
    convName(c) {
      if (this.isSaved(c)) return this.$t("messenger.savedMessages");
      if (this.isCommunity(c))
        return (
          c.title ||
          (c.type === "channel"
            ? this.$t("messenger.channel")
            : this.$t("messenger.group"))
        );
      return this.partnerName(this.partnerOf(c));
    },
    partnerOf(c) {
      return conversationPartner(c, this.meId) || {};
    },
    hasUnreadMention(c) {
      if (!c || (Number(c.unread_count) || 0) <= 0) return false;
      if (Number(c.unread_mentions_count) > 0) return true;
      if (this.messengerStore?.unreadMentionConvIds?.[String(c.id)]) return true;
      const myUname = this.authStore?.user?.username;
      if (!myUname) return false;
      if (c.last_message && !this.lastIsMine(c) && bodyMentionsUsername(c.last_message.body, myUname)) {
        return true;
      }
      const list = this.messages?.[c.id];
      if (Array.isArray(list) && list.length) {
        const n = Math.min(list.length, Number(c.unread_count) || 0);
        for (let i = list.length - 1; i >= list.length - n; i -= 1) {
          const m = list[i];
          if (m && Number(m.user_id) !== Number(this.meId) && bodyMentionsUsername(m.body, myUname)) {
            return true;
          }
        }
      }
      return false;
    },
    isMuted(c) {
      return !!(
        c.pivot &&
        (c.pivot.muted_at || c.pivot.notification_mode === "mute")
      );
    },
    unreadLabel(count) {
      const n = Number(count) || 0;
      return shapeUiDigits(n > 99 ? "99+" : String(n), "sidebar");
    },
    partnerName(u) {
      if (!u || !u.id) return "—";
      const nick = (this.contacts || []).find(
        (ct) => Number(ct.contact_user?.id) === Number(u.id),
      )?.name;
      return peerDisplayName(u, nick, this.$t("messenger.user"));
    },
    lastSnippet(c) {
      const draft = this.draftForConversation(c.id);
      if (draft?.trim() && !this.typingLabelFor(c)) {
        const preview = stripFormatMarkers(draft).trim();
        const snippet =
          preview.length > 32 ? `${preview.slice(0, 32)}…` : preview;
        return `${this.$t("messenger.draft")}: ${snippet}`;
      }
      const msg = c.last_message;
      if (!msg) return this.$t("messenger.startConversation");

      // Prefer a previously unlocked preview when decrypt is still pending after refresh.
      const cached = cachedSidebarSnippet(c.id, msg);
      const view = cached
        ? {
          ...msg,
          type: cached.type || msg.type,
          body: cached.body,
          meta: cached.meta ? { ...(msg.meta || {}), ...cached.meta } : msg.meta,
          _e2e_decrypted: true,
          _e2e_locked: false,
          _decryptFailed: false,
        }
        : msg;

      // Media / location: always show type label (never the locked ciphertext string).
      if (view.type === "system") {
        const text = this.systemSnippet(c, view);
        return text.length > 38 ? `${text.slice(0, 38)}…` : text;
      }
      if (view.type === "location") {
        return this.$t("messenger.location");
      }
      if (["photo", "video", "voice", "audio", "file"].includes(view.type)) {
        // Sticker: only emoji + "Sticker" accent (no body text).
        if (isStickerMessage(view)) {
          return "";
        }
        const rawCap = view._e2e_decrypted
          && view.body
          && view.body !== LOCKED_PLACEHOLDER
          && !(/^[A-Za-z0-9+/=]{32,}$/.test(String(view.body).trim()) && !/\s/.test(String(view.body).trim()))
          ? stripFormatMarkers(view.body || "").trim()
          : "";
        // GIF: accent "GIF" + optional caption after it.
        if (this.isGifPreviewMessage(view)) {
          if (!rawCap) return "";
          return rawCap.length > 32 ? `${rawCap.slice(0, 32)}…` : rawCap;
        }
        if (rawCap) return rawCap.length > 38 ? `${rawCap.slice(0, 38)}…` : rawCap;
        if (view.meta?.album_id) return this.$t("messenger.mediaAlbum");
        if (view.type === "photo") return this.$t("messenger.mediaPhoto");
        if (view.type === "video") return this.$t("messenger.mediaVideo");
        if (view.type === "voice") return this.$t("messenger.mediaVoice");
        if (view.type === "file") return view.meta?.name || this.$t("messenger.mediaFile");
        return this.$t("messenger.mediaAudio");
      }

      const locked = !!(
        view._e2e_locked
        || view._decryptFailed
        || (view.is_encrypted && !view._e2e_decrypted)
        || view.body === LOCKED_PLACEHOLDER
        || (view.is_encrypted && view.body && /^[A-Za-z0-9+/=]{32,}$/.test(String(view.body).trim()) && !/\s/.test(String(view.body)))
      );
      if (locked) return '…';

      const body = stripFormatMarkers(view.body || "");
      if (body && /^[A-Za-z0-9+/=]{32,}$/.test(body) && !/\s/.test(body) && (view.is_encrypted || view.e2e)) {
        return '…';
      }
      return body.length > 38 ? `${body.slice(0, 38)}…` : body;
    },
    /** Last-message view used for Telegram-style sticker/GIF prefixes. */
    lastPreviewView(c) {
      const msg = c?.last_message;
      if (!msg || this.draftForConversation(c.id)?.trim()) return null;
      if (this.typingLabelFor(c)) return null;
      const cached = cachedSidebarSnippet(c.id, msg);
      if (!cached) return msg;
      return {
        ...msg,
        type: cached.type || msg.type,
        body: cached.body,
        meta: cached.meta ? { ...(msg.meta || {}), ...cached.meta } : msg.meta,
      };
    },
    isGifPreviewMessage(m) {
      if (!m || isStickerMessage(m)) return false;
      if (isAnimationMessage(m)) return true;
      const meta = m.meta || {};
      if (meta.animation || meta.silent) return true;
      return false;
    },
    lastPreviewKind(c) {
      const view = this.lastPreviewView(c);
      if (!view) return null;
      if (isStickerMessage(view)) return "sticker";
      if (this.isGifPreviewMessage(view)) return "gif";
      return null;
    },
    lastPreviewEmoji(c) {
      if (this.lastPreviewKind(c) !== "sticker") return "";
      const view = this.lastPreviewView(c);
      const emoji = String(view?.meta?.sticker_emoji || "").trim();
      return emoji || "⭐";
    },
    lastPreviewAccent(c) {
      const kind = this.lastPreviewKind(c);
      if (kind === "sticker") return this.$t("messenger.mediaSticker");
      if (kind === "gif") return this.$t("messenger.mediaGif");
      return "";
    },
    systemSnippet(c, msg) {
      if (msg?.system_kind === "cleared") {
        return msg.system_by_me === false && msg.system_actor
          ? this.$t("messenger.historyClearedBy", { name: msg.system_actor })
          : this.$t("messenger.historyCleared");
      }
      try {
        const meta =
          typeof msg.body === "string" ? JSON.parse(msg.body) : msg.body;
        const name = meta?.target_name || meta?.actor_name || "";
        const event = meta?.event;
        if (!event) return this.$t("messenger.systemMessage");
        if (event === "call_log") {
          const isMine = isCallLogMine(msg, this.meId, meta);
          return getCallLogSummary(this.$t.bind(this), meta, isMine);
        }
        if (event === "history_cleared") {
          if (meta.actor_id && this.meId && Number(meta.actor_id) === Number(this.meId)) {
            return this.$t("messenger.historyCleared");
          }
          if (meta.actor_name) {
            return this.$t("messenger.historyClearedBy", { name: meta.actor_name });
          }
          return this.$t("messenger.historyCleared");
        }
        if (event === "user_added") {
          const actor = meta.actor_name || "مدیر";
          const target = meta.target_name || "…";
          const count = Number(meta.added_count || 1);
          const isEn = this.$i18n && this.$i18n.locale === "en";
          return count > 1
            ? (isEn ? `${actor} added ${target} and ${count - 1} others` : `${actor}، ${target} و ${count - 1} نفر دیگر را اضافه کرد`)
            : (isEn ? `${actor} added ${target}` : `${actor}، ${target} را اضافه کرد`);
        }

        let key = `messenger.sys_${event}`;
        // Match ChatArea: created / photo / title depend on group vs channel.
        if (event === "created") {
          key =
            c?.type === "channel"
              ? "messenger.sys_channel_created"
              : "messenger.sys_group_created";
        } else if (event === "group_photo_changed" && c?.type === "channel") {
          key = "messenger.sys_channel_photo_changed";
        } else if (event === "group_name_changed" && c?.type === "channel") {
          key = "messenger.sys_channel_name_changed";
        } else if (event === "user_joined" && c?.type === "channel") {
          key = "messenger.sys_channel_user_joined";
        } else if (event === "user_left" && c?.type === "channel") {
          key = "messenger.sys_channel_user_left";
        }

        const t = this.$t(key, { name: name || "…" });
        if (t !== key) return t;
      } catch (e) {
        /* fall through */
      }
      return this.$t("messenger.systemMessage");
    },
    lastTime(c) {
      const t = c.last_message_at || c.last_message?.created_at;
      if (!t) return "";
      const d = new Date(t);
      if (Number.isNaN(d.getTime())) return "";
      const now = new Date();
      const locale =
        this.$i18n && this.$i18n.locale === "en" ? "en-US" : "fa-IR";
      if (d.toDateString() === now.toDateString()) {
        return d.toLocaleTimeString(locale, {
          hour: "2-digit",
          minute: "2-digit",
        });
      }
      const opts = { month: "long", day: "numeric" };
      if (d.getFullYear() !== now.getFullYear()) opts.year = "numeric";
      return d.toLocaleDateString(locale, opts);
    },
    lastIsMine(c) {
      const msg = c.last_message;
      // System events shouldn't show delivery ticks in the list.
      if (!msg || msg.type === "system") return false;
      return !!(this.meId && Number(msg.user_id) === Number(this.meId));
    },
    lastFailed(c) {
      return !!c?.last_message?.failed;
    },
    lastPending(c) {
      const msg = c.last_message;
      if (!msg || msg.failed) return false;
      // Durable / receipt-stamped tips must never show the waiting clock.
      if (msg.delivered_at || msg.read_at) return false;
      // Wire-sent / server-accepted: single check, not clock (Telegram order).
      const status = msg.send_status;
      if (status === 'sent' || status === 'delivered' || status === 'read') return false;
      if (msg.awaiting_server && !msg.pending) return false;
      const id = msg.id;
      const durable = id != null && (
        (typeof id === 'number' && Number.isFinite(id))
        || (typeof id === 'string' && /^\d+$/.test(id))
      );
      if (durable && !msg.awaiting_server) return false;
      return !!(msg.pending || msg.queued);
    },
    lastDelivered(c) {
      const msg = c.last_message;
      return !!(msg && (msg.delivered_at || msg.read_at));
    },
    lastRead(c) {
      return !!c.last_message?.read_at;
    },

    // -------- List scroll: pagination + FAB visibility --------
    onListScroll(e) {
      const el = e.target;
      if (
        this.convHasMore &&
        !this.convLoadingMore &&
        el.scrollHeight - el.scrollTop - el.clientHeight < 200
      ) {
        this.$emit("load-more-conversations");
      }
      const st = el.scrollTop;
      const noScroll = el.scrollHeight <= el.clientHeight + 4;
      if (noScroll || st <= 0) {
        this.fabVisible = true;
      } else if (st > this.lastScrollTop + 4) {
        this.fabVisible = false; // scrolling down
      } else if (st < this.lastScrollTop - 4) {
        this.fabVisible = true; // scrolling up
      }
      this.lastScrollTop = st;
    },

    // -------- Search --------
    onSearchInput() {
      clearTimeout(this.searchTimer);
      const q = this.query.trim();
      if (!meetsSearchMin(q)) {
        this.globalResults = [];
        this.communityResults = [];
        this.messageResults = [];
        this.messageResults = [];
        this.searching = false;
        this.searchingMessages = false;
        return;
      }
      this.searching = true;
      this.searchingMessages = true;
      this.searchTimer = setTimeout(async () => {
        const t = (k) => this.$t(k);
        const scopedConvs = this.showArchived ? this.archivedConversations : this.conversations;
        const scopedIds = new Set((scopedConvs || []).map((c) => Number(c.id)));
        const localHits = searchCachedMessages({
          messagesByConv: this.messages,
          conversations: scopedConvs,
          query: q,
          limit: 40,
          t,
        });
        try {
          if (this.showArchived) {
            const messagesRes = await searchAllMessages({ q }).catch(() => ({ data: [] }));
            this.globalResults = [];
            this.communityResults = [];
            const serverHits = (Array.isArray(messagesRes?.data) ? messagesRes.data : [])
              .filter((m) => scopedIds.has(Number(m?.conversation_id)));
            this.messageResults = mergeMessageSearchHits(localHits, serverHits, 40);
          } else {
            const [users, communities, messagesRes] = await Promise.all([
              searchUsers(q, 15).catch(() => []),
              searchCommunities(q.replace(/^@/, '')).catch(() => []),
              searchAllMessages({ q }).catch(() => ({ data: [] })),
            ]);
            this.globalResults = users || [];
            const existingIds = new Set((this.conversations || []).map((c) => Number(c.id)));
            this.communityResults = (Array.isArray(communities) ? communities : []).filter((c) => c?.id && !existingIds.has(Number(c.id)));
            const serverHits = Array.isArray(messagesRes?.data)
              ? messagesRes.data
              : [];
            this.messageResults = mergeMessageSearchHits(localHits, serverHits, 40);
          }
        } catch (e) {
          this.globalResults = [];
          this.communityResults = [];
          this.messageResults = localHits;
        } finally {
          this.searching = false;
          this.searchingMessages = false;
        }
      }, 300);
    },
    clearSearch() {
      this.query = "";
      this.globalResults = [];
      this.communityResults = [];
      this.globalResults = [];
      this.messageResults = [];
      this.searching = false;
      this.searchingMessages = false;
      this.$nextTick(() => this.$refs.searchInput?.focus());
    },
    async onSearchSelectCommunity(c) {
      if (!c?.id) return;
      this.rememberSearch();
      const existing = (this.conversations || []).find((x) => Number(x.id) === Number(c.id));
      if (existing) {
        this.$emit("select", existing);
        this.closeSearch();
        return;
      }
      try {
        const preview = c.username ? await previewJoin({ username: c.username }) : null;
        const conv = preview?.conversation || c;
        if (preview?.is_member) {
          this.messengerStore.upsertConversation({ ...conv, is_preview: false });
          this.$emit("select", conv);
        } else {
          this.$emit("open-join-preview", {
            conversation: conv,
            inviteCode: preview?.invite_code || null,
            canPreview: Boolean(preview?.can_preview ?? (conv.is_public && !conv.join_approval_required)),
          });
        }
      } catch (e) {
        this.$emit("open-join-preview", {
          conversation: c,
          inviteCode: null,
          canPreview: Boolean(c.is_public && !c.join_approval_required),
        });
      }
      this.closeSearch();
    },
    onSearchSelectConversation(c) {
      this.rememberSearch();
      this.$emit("select", c);
      this.closeSearch();
    },
    onSearchStartChat(u) {
      this.rememberSearch();
      this.$emit("start-chat", u);
      this.closeSearch();
    },
    onSearchSelectMessage(m) {
      if (!m?.conversation_id && !m?.conversation?.id) return;
      this.rememberSearch();
      this.$emit("open-message", {
        conversation: m.conversation || { id: m.conversation_id },
        messageId: m.id,
      });
      // Keep the search panel open (Telegram-style) so the user can pick another hit.
    },
    messageHitUser(m) {
      const c = m.conversation || {};
      if (c.type === "saved")
        return c.users?.find((u) => u.id === this.meId) || {};
      if (c.type === "group" || c.type === "channel") {
        return {
          id: c.id,
          first_name: c.title,
          profile_pic: c.avatar,
          username: c.username,
        };
      }
      return (
        c.partner || c.users?.find((u) => u.id !== this.meId) || m.user || {}
      );
    },
    messageHitName(m) {
      const c = m.conversation || {};
      if (c.type === "saved") return this.$t("messenger.savedMessages");
      if (c.type === "group" || c.type === "channel") {
        return (
          c.title ||
          (c.type === "channel"
            ? this.$t("messenger.channel")
            : this.$t("messenger.group"))
        );
      }
      return this.partnerName(c.partner || this.messageHitUser(m));
    },
    messageHitTime(m) {
      const t = m.created_at;
      if (!t) return "";
      const d = new Date(t);
      const now = new Date();
      if (d.toDateString() === now.toDateString()) {
        return d.toLocaleTimeString("fa-IR", {
          hour: "2-digit",
          minute: "2-digit",
        });
      }
      return d.toLocaleDateString("fa-IR", {
        month: "numeric",
        day: "numeric",
      });
    },
    messageHitSegs(m) {
      let body = stripFormatMarkers(m.body || "")
        .replace(/\s+/g, " ")
        .trim();
      if (m.type === "location") body = this.$t("messenger.location");
      else if (isStickerMessage(m)) {
        const emoji = String(m.meta?.sticker_emoji || "").trim() || "⭐";
        body = `${emoji} ${this.$t("messenger.mediaSticker")}`;
      } else if (isAnimationMessage(m) || m.meta?.animation || m.meta?.silent) {
        body = this.$t("messenger.mediaGif");
      } else if (
        ["photo", "video", "voice", "audio", "file"].includes(m.type) &&
        !body
      ) {
        if (m.type === "photo") body = this.$t("messenger.mediaPhoto");
        else if (m.type === "video") body = this.$t("messenger.mediaVideo");
        else if (m.type === "voice") body = this.$t("messenger.mediaVoice");
        else if (m.type === "file")
          body = m.meta?.name || this.$t("messenger.mediaFile");
        else body = this.$t("messenger.mediaAudio");
      }
      return splitHighlight(body, this.query.trim());
    },
    onMenuStartChat(user) {
      this.closeMenu();
      this.$emit("start-chat", user);
    },
    onMenuOpenSaved() {
      this.closeMenu();
      this.$emit("open-saved");
    },

    // -------- Context menus --------
    openConvMenu(event, c) {
      const fromTouch = !!(
        event?.pointerType === "touch" ||
        event?.sourceCapabilities?.firesTouchEvents ||
        (this._lastTouchAt && Date.now() - this._lastTouchAt < 1500)
      );
      const isMobileCoarse =
        typeof window !== "undefined" &&
        window.innerWidth < 1024 &&
        window.matchMedia &&
        window.matchMedia("(pointer: coarse)").matches &&
        !window.matchMedia("(any-pointer: fine)").matches;
      if (this.convSelectionMode || fromTouch || isMobileCoarse) return;
      this.convMenu = {
        visible: true,
        x: event.clientX,
        y: event.clientY,
        conv: c,
      };
    },
    isPinned(c) {
      return !this.isSaved(c) && !!(c?.pivot?.pinned_at);
    },
    sortConversationsList(list) {
      return (list || []).slice().sort((a, b) => {
        const pa = !this.isSaved(a) && a?.pivot?.pinned_at ? Date.parse(a.pivot.pinned_at) || 1 : 0;
        const pb = !this.isSaved(b) && b?.pivot?.pinned_at ? Date.parse(b.pivot.pinned_at) || 1 : 0;
        if (Boolean(pb) !== Boolean(pa)) return pb ? 1 : -1;
        if (pa && pb && pb !== pa) return pb - pa;
        const ta = Date.parse(a?.last_message_at || a?.last_message?.created_at || "") || 0;
        const tb = Date.parse(b?.last_message_at || b?.last_message?.created_at || "") || 0;
        if (tb !== ta) return tb - ta;
        return Number(b?.id || 0) - Number(a?.id || 0);
      });
    },
    isConvSelectable(c) {
      return !!c && !this.isSaved(c);
    },
    isConvSelected(c) {
      if (!this.isConvSelectable(c)) return false;
      return this.selectedConvIds.some((id) => Number(id) === Number(c.id));
    },
    toggleConvSelection(c) {
      if (!this.isConvSelectable(c)) return;
      const id = Number(c.id);
      const exists = this.selectedConvIds.some((x) => Number(x) === id);
      if (exists) {
        this.selectedConvIds = this.selectedConvIds.filter((x) => Number(x) !== id);
        if (!this.selectedConvIds.length) this.selectionMenuOpen = false;
      } else {
        this.selectedConvIds = [...this.selectedConvIds, id];
      }
    },
    clearConvSelection() {
      this.selectedConvIds = [];
      this.selectionMenuOpen = false;
    },
    batchPinSelected() {
      const ids = this.selectedConvs.map((c) => c.id);
      if (!ids.length) return;
      this.$emit("batch-pin", { ids, pinned: !this.allSelectedPinned });
      this.clearConvSelection();
    },
    batchMuteSelected() {
      const ids = this.selectedConvs.map((c) => c.id);
      if (!ids.length) return;
      this.$emit("batch-mute", { ids, mute: !this.allSelectedMuted });
      this.clearConvSelection();
    },
    batchArchiveSelected() {
      const ids = this.selectedConvs.map((c) => c.id);
      this.selectionMenuOpen = false;
      if (!ids.length) return;
      this.$emit("batch-archive", { ids, archived: !this.allSelectedArchived });
      this.clearConvSelection();
    },
    batchToggleReadSelected() {
      const ids = this.selectedConvs.map((c) => c.id);
      this.selectionMenuOpen = false;
      if (!ids.length) return;
      if (this.anySelectedUnread) this.$emit("batch-mark-read", ids);
      else this.$emit("batch-mark-unread", ids);
      this.clearConvSelection();
    },
    batchDeleteSelected() {
      const ids = this.selectedConvs.map((c) => c.id);
      this.selectionMenuOpen = false;
      if (!ids.length) return;
      this.$emit("batch-delete-conversations", ids);
    },
    onConvClick(c) {
      if (Date.now() < this.swipeSuppressClickUntil) return;
      if (this._avatarSuppressClickUntil && Date.now() < this._avatarSuppressClickUntil) return;
      if (this.lpSuppressClick) {
        this.lpSuppressClick = false;
        return;
      }
      if (this.convSelectionMode) {
        this.toggleConvSelection(c);
        return;
      }
      this.$emit("select", c);
    },
    openChatPreview(c) {
      if (!c || this.convSelectionMode) return;
      try {
        if (typeof window !== "undefined") window.getSelection?.()?.removeAllRanges?.();
      } catch (e) { /* noop */ }
      this._avatarSuppressClickUntil = Date.now() + 520;
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        try { navigator.vibrate(14); } catch (e) { /* noop */ }
      }
      this.$emit("preview-chat", c);
    },
    clearAvatarHold() {
      if (this._avatarLpTimer) {
        clearTimeout(this._avatarLpTimer);
        this._avatarLpTimer = null;
      }
      this._avatarLpStart = null;
    },
    onAvatarHoldStart(e, c) {
      if (this.convSelectionMode || !c) return;
      const t = e.touches && e.touches[0];
      if (!t) return;
      this.clearAvatarHold();
      this._avatarLpFired = false;
      this._avatarLpStart = { x: t.clientX, y: t.clientY };
      this._avatarLpTimer = setTimeout(() => {
        this._avatarLpTimer = null;
        this._avatarLpFired = true;
        this.openChatPreview(c);
      }, 360);
    },
    onAvatarHoldMove(e) {
      if (!this._avatarLpStart) return;
      const t = e.touches && e.touches[0];
      if (!t) return;
      if (Math.abs(t.clientX - this._avatarLpStart.x) > 10 || Math.abs(t.clientY - this._avatarLpStart.y) > 10) {
        this.clearAvatarHold();
      }
    },
    onAvatarHoldEnd(e) {
      const fired = !!this._avatarLpFired;
      this.clearAvatarHold();
      if (fired && e?.cancelable) {
        e.preventDefault();
      }
    },
    onAvatarPointerDown(e, c) {
      if (this.convSelectionMode || !c || e.pointerType === "touch" || e.button !== 0) return;
      this.clearAvatarHold();
      this._avatarLpFired = false;
      this._avatarLpStart = { x: e.clientX, y: e.clientY };
      this._avatarLpTimer = setTimeout(() => {
        this._avatarLpTimer = null;
        this._avatarLpFired = true;
        this.openChatPreview(c);
      }, 360);
    },
    onAvatarPointerMove(e) {
      if (!this._avatarLpStart || e.pointerType === "touch") return;
      if (Math.abs(e.clientX - this._avatarLpStart.x) > 8 || Math.abs(e.clientY - this._avatarLpStart.y) > 8) {
        this.clearAvatarHold();
      }
    },
    onAvatarPointerUp(e) {
      if (e.pointerType === "touch") return;
      this.clearAvatarHold();
    },
    onSwipeSettingChanged(e) {
      this.chatSwipeAction = e?.detail || readChatSwipeAction();
    },
    isRtlDir() {
      if (typeof window !== "undefined" && this.$el) {
        try {
          const dir = window.getComputedStyle(this.$el).direction;
          if (dir) return dir.toLowerCase() === "rtl";
        } catch (e) { /* noop */ }
      }
      if (typeof document === "undefined") return true;
      return (document.documentElement.dir || "rtl").toLowerCase() === "rtl";
    },
    swipeActionMeta(c) {
      const action = this.chatSwipeAction || "archive";
      if (action === "delete") {
        return { bg: "#ef4444", icon: "trashBold", label: this.$t("messenger.swipeDelete") };
      }
      if (action === "mute") {
        const muted = !!(c?.pivot?.muted_at);
        return {
          bg: "#f59e0b",
          icon: muted ? "bellBold" : "bellOffBold",
          label: muted ? this.$t("messenger.unmute") : this.$t("messenger.mute"),
        };
      }
      if (action === "read") {
        return { bg: "#10b981", icon: "check", label: this.$t("messenger.swipeRead") };
      }
      const archived = !!(c?.pivot?.archived_at);
      return {
        bg: archived ? "#64748b" : "#3b82f6",
        icon: "archiveBold",
        label: archived ? this.$t("messenger.swipeUnarchive") : this.$t("messenger.swipeArchive"),
      };
    },
    swipeRowStyle(convId) {
      if (this.swipeDrag.id === convId && this.swipeDrag.offset !== 0) {
        return {
          transform: `translate3d(${this.swipeDrag.offset}px, 0, 0)`,
          transition: "none",
        };
      }
      return {
        transform: "translate3d(0, 0, 0)",
        transition: "transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)",
      };
    },
    onSwipePointerDown(e, c) {
      if (this.compact || this.convSelectionMode || this.chatSwipeAction === "none" || this.isSaved(c)) return;
      if (e.button != null && e.button !== 0) return;
      this.swipeDrag = {
        id: c.id,
        conv: c,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        offset: 0,
        distance: 0,
        committed: false,
        axis: null,
      };
    },
    onSwipePointerMove(e, c) {
      if (this.swipeDrag.id !== c.id || this.swipeDrag.pointerId !== e.pointerId) return;
      const rawDx = e.clientX - this.swipeDrag.startX;
      const rawDy = e.clientY - this.swipeDrag.startY;
      if (!this.swipeDrag.axis) {
        if (Math.abs(rawDx) > 8 && Math.abs(rawDx) > Math.abs(rawDy)) {
          this.swipeDrag.axis = "x";
          this.lpClear();
          try {
            e.currentTarget?.setPointerCapture?.(e.pointerId);
          } catch (err) { /* noop */ }
        } else if (Math.abs(rawDy) > 10) {
          this.swipeDrag.axis = "y";
          return;
        } else {
          return;
        }
      }
      if (this.swipeDrag.axis !== "x") return;
      if (e.cancelable) e.preventDefault();
      const res = evaluateStartToEndSwipe(rawDx, { isRtl: this.isRtlDir() });
      this.swipeDrag.offset = res.offset;
      this.swipeDrag.distance = res.distance;
      this.swipeDrag.committed = res.committed;
    },
    onSwipePointerUp(e, c) {
      if (this.swipeDrag.id !== c.id) return;
      const { committed, distance, conv } = this.swipeDrag;
      try {
        e.currentTarget?.releasePointerCapture?.(e.pointerId);
      } catch (err) { /* noop */ }
      this.swipeDrag = {
        id: null,
        conv: null,
        pointerId: null,
        startX: 0,
        startY: 0,
        offset: 0,
        distance: 0,
        committed: false,
        axis: null,
      };
      if (distance > 10) {
        this.swipeSuppressClickUntil = Date.now() + 280;
      }
      if (committed) {
        this.runSwipeAction(conv || c);
      }
    },
    onSwipePointerCancel() {
      const { committed, conv } = this.swipeDrag;
      this.swipeDrag = {
        id: null,
        conv: null,
        pointerId: null,
        startX: 0,
        startY: 0,
        offset: 0,
        distance: 0,
        committed: false,
        axis: null,
      };
      if (committed && conv) {
        this.swipeSuppressClickUntil = Date.now() + 280;
        this.runSwipeAction(conv);
      }
    },
    runSwipeAction(c) {
      if (!c) return;
      const action = this.chatSwipeAction || "archive";
      if (action === "archive") {
        this.$emit("archive", c.id);
      } else if (action === "delete") {
        if (!this.isSaved(c)) this.$emit("delete-conversation", c.id);
      } else if (action === "mute") {
        this.$emit("mute", c.id);
      } else if (action === "read") {
        this.$emit("mark-read", c.id);
      }
    },
    lpStart(event, c) {
      this._lastTouchAt = Date.now();
      const t = event.touches && event.touches[0];
      this.lpStartPos = t ? { x: t.clientX, y: t.clientY } : null;
      this.lpClear();
      this.lpTimer = setTimeout(() => {
        this.lpSuppressClick = true;
        if (navigator.vibrate) {
          try {
            navigator.vibrate(12);
          } catch (err) {
            /* noop */
          }
        }
        if (this.isConvSelectable(c) && !this.compact) {
          this.toggleConvSelection(c);
        }
        this.lpTimer = null;
        setTimeout(() => {
          this.lpSuppressClick = false;
        }, 450);
      }, LONG_PRESS_MS);
    },
    lpEnd() {
      this.lpClear();
    },
    lpMove(event) {
      if (!this.lpStartPos || !this.lpTimer) return;
      const t = event.touches && event.touches[0];
      if (!t) return;
      if (
        Math.abs(t.clientX - this.lpStartPos.x) > 10 ||
        Math.abs(t.clientY - this.lpStartPos.y) > 10
      )
        this.lpClear();
    },
    lpClear() {
      if (this.lpTimer) {
        clearTimeout(this.lpTimer);
        this.lpTimer = null;
      }
    },
    openContactMenu(event, ct) {
      this.entityMenu = {
        visible: true,
        x: event.clientX,
        y: event.clientY,
        kind: "contact",
        payload: ct,
      };
    },
    openUserMenu(event, u) {
      this.entityMenu = {
        visible: true,
        x: event.clientX,
        y: event.clientY,
        kind: "user",
        payload: u,
      };
    },
    onEntityMenuSelect(item) {
      const { kind, payload } = this.entityMenu;
      if (!payload) return;
      if (kind === "contact") {
        const user = payload.contact_user;
        if (item.value === "message") this.onMenuStartChat(user);
        else if (item.value === "rename") {
          const mp = this.$refs.menuPanel;
          if (mp && typeof mp.openRenameContact === "function")
            mp.openRenameContact(payload);
          else this.$emit("rename-contact", payload);
        } else if (item.value === "favorite") {
          this.$emit("update-contact", {
            contactId: payload.id,
            data: { is_favorite: !payload.is_favorite },
          });
        } else if (item.value === "block") this.$emit("block-user", user?.id);
        else if (item.value === "unblock") this.$emit("unblock-user", user?.id);
        else if (item.value === "delete")
          this.$emit("delete-contact", payload.id);
      } else {
        if (item.value === "message") this.onSearchStartChat(payload);
        else if (item.value === "add") this.$emit("add-user-contact", payload);
        else if (item.value === "block") this.$emit("block-user", payload.id);
      }
    },
    onConvMenuSelect(item) {
      const c = this.convMenu.conv;
      if (!c) return;
      if (item.value === "open") {
        this.$emit("select", c);
        if (this.panel === "search") this.closeSearch();
      } else if (item.value === "select") {
        this.toggleConvSelection(c);
      } else if (item.value === "pin") {
        this.$emit("pin", c.id);
      } else if (item.value === "mark-read") {
        this.$emit("mark-read", c.id);
      } else if (item.value === "mark-unread") {
        this.$emit("mark-unread", c.id);
      } else if (item.value === "mute") {
        this.$emit("mute", c.id);
      } else if (item.value === "archive") {
        this.$emit("archive", c.id);
      } else if (item.value === "clear") {
        this.$emit("clear-conversation", c.id);
      } else if (item.value === "delete") {
        this.$emit("delete-conversation", c.id);
      }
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

.messenger-sidebar {
  /* background: #ffffff; */
}

.dark .messenger-sidebar {
  /* background: #0e1621; */
}

.messenger-list-header {
  /* background: #ffffff; */
}

.dark .messenger-list-header {
  /* background: #0e1621; */
}

.conv-list-shell {
  min-height: 100%;
}

.conv-list {
  display: flex;
  flex-direction: column;
  background: transparent;
}

.conv-swipe-wrap {
  position: relative;
  overflow: hidden;
  width: 100%;
}

.conv-swipe-strip {
  position: absolute;
  inset-block: 0;
  inset-inline-start: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}

.conv-row.is-swiping:not(.is-active) {
  background: #ffffff;
}

.dark .conv-row.is-swiping:not(.is-active) {
  background: #17212b;
}

.conv-archive-bubble {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  height: 20px;
  color: #94a3b8;
}

.dark .conv-archive-bubble {
  color: #64748b;
}

.conv-archive-bubble-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.conv-archive-bubble-count {
  position: relative;
  z-index: 1;
  font-size: 10.5px;
  font-weight: 700;
  color: #ffffff;
  line-height: 1;
  padding: 0 5px;
}

.conv-row {
  --conv-divider-inset: 72px;
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 10px 14px;
  text-align: start;
  transition: background-color var(--tg-dur-fast, 140ms) ease;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: pan-y;
}

.conv-row.has-divider::after {
  content: "";
  position: absolute;
  inset-inline-start: var(--conv-divider-inset);
  inset-inline-end: 0;
  bottom: 0;
  height: 1px;
  background: rgba(0, 0, 0, 0.055);
  pointer-events: none;
}

.dark .conv-row.has-divider::after {
  background: rgba(255, 255, 255, 0.055);
}

.conv-row:hover {
  background: rgba(0, 0, 0, 0.03);
}

.dark .conv-row:hover {
  background: rgba(255, 255, 255, 0.035);
}

.conv-row:active:not(.is-active) {
  background: rgba(0, 0, 0, 0.05);
}

.dark .conv-row:active:not(.is-active) {
  background: rgba(255, 255, 255, 0.06);
}

.conv-row.is-selected:not(.is-active) {
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.1);
}

.dark .conv-row.is-selected:not(.is-active) {
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.16);
}

.conv-row.is-active {
  background: var(--tg-blue, #3390ec);
}

.conv-row.is-active:hover,
.conv-row.is-active:active {
  background: var(--tg-blue, #3390ec);
}

.conv-row.is-active.has-divider::after {
  background: transparent;
}

.conv-row-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.conv-row-top,
.conv-row-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
}

.conv-row-title {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.tg-card {
  background: #ffffff;
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
  outline: 1px solid rgba(0, 0, 0, 0.04);
}

.dark .tg-card {
  background: #17212b;
  box-shadow: none;
  outline-color: rgba(255, 255, 255, 0.06);
}

.contact-empty-glass {
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.55);
  -webkit-backdrop-filter: blur(22px) saturate(1.35);
  backdrop-filter: blur(22px) saturate(1.35);
  box-shadow: 0 8px 28px rgba(15, 23, 42, 0.05);
}

.dark .contact-empty-glass {
  background: rgba(23, 33, 43, 0.58);
  box-shadow: 0 10px 32px rgba(0, 0, 0, 0.26);
}

.conv-row-name {
  font-size: 15px;
  font-weight: 500;
  letter-spacing: -0.01em;
  line-height: 1.25;
  color: #0f172a;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.conv-row.has-unread .conv-row-name {
  font-weight: 600;
}

.dark .conv-row-name {
  color: #f1f5f9;
}

.conv-row.is-active .conv-row-name {
  color: #fff;
}

.conv-row-type,
.conv-row-mute {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  color: #94a3b8;
}

.conv-row.is-active .conv-row-type,
.conv-row.is-active .conv-row-mute {
  color: rgba(255, 255, 255, 0.82);
}

.conv-row-time {
  flex-shrink: 0;
  font-size: 12px;
  line-height: 1.2;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
}

.conv-row-time.is-unread {
  color: var(--tg-blue, #3390ec);
  font-weight: 600;
}

.dark .conv-row-time.is-unread {
  color: var(--tg-blue-dark, #6ab3f3);
}

.conv-row.is-active .conv-row-time,
.conv-row.is-active .conv-row-time.is-unread {
  color: rgba(255, 255, 255, 0.88);
}

.conv-row-preview {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  flex: 1 1 auto;
  font-size: 13.5px;
  /* Tall enough for emoji glyphs without clipping under the title row */
  line-height: 1.4;
  min-height: 1.4em;
  color: #64748b;
  overflow: hidden;
}
.conv-row-snippet {
  display: inline-flex;
  align-items: center;
  gap: 0.28rem;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.45;
  /* Digits via MsgUiDigits — color-emoji faces are not in the UI stack. */
  font-family: inherit;
}
.conv-preview-emoji {
  flex-shrink: 0;
  font-size: 13px;
  line-height: 1;
}
.conv-preview-ico {
  flex-shrink: 0;
  width: 14px;
  height: 14px;
  color: var(--tg-blue, #3390ec);
}
.conv-preview-label {
  flex-shrink: 0;
  font-weight: 600;
  color: var(--tg-blue, #3390ec);
}
.conv-preview-label.is-sticker,
.conv-preview-label.is-gif {
  color: var(--tg-blue, #3390ec);
}
.conv-preview-sep {
  flex-shrink: 0;
  color: inherit;
  opacity: 0.75;
}
.conv-preview-text {
  min-width: 0;
}
.dark .conv-preview-ico,
.dark .conv-preview-label {
  color: var(--tg-blue-dark, #6ab3f3);
}
.conv-row.is-active .conv-preview-ico,
.conv-row.is-active .conv-preview-label {
  color: rgba(255, 255, 255, 0.95);
}

.dark .conv-row-preview {
  color: #94a3b8;
}

.conv-row.has-unread .conv-row-preview:not(.is-typing):not(.is-draft) {
  color: #475569;
}

.dark .conv-row.has-unread .conv-row-preview:not(.is-typing):not(.is-draft) {
  color: #cbd5e1;
}

.conv-row.is-active .conv-row-preview {
  color: rgba(255, 255, 255, 0.9);
}

.conv-row-preview.is-typing {
  color: var(--tg-blue, #3390ec);
  font-weight: 500;
}
.conv-row-preview.is-typing.is-recording_voice {
  color: #ef4444;
}
.conv-row-preview.is-typing.is-uploading_photo,
.conv-row-preview.is-typing.is-uploading_video,
.conv-row-preview.is-typing.is-uploading_audio,
.conv-row-preview.is-typing.is-uploading_file {
  color: #0ea5e9;
}

.conv-row-preview.is-draft {
  color: #e53935;
}

.dark .conv-row-preview.is-draft {
  color: #ff6b6b;
}

.dark .conv-row-preview.is-typing {
  color: var(--tg-blue-dark, #6ab2f2);
}
.dark .conv-row-preview.is-typing.is-recording_voice {
  color: #f87171;
}
.dark .conv-row-preview.is-typing.is-uploading_photo,
.dark .conv-row-preview.is-typing.is-uploading_video,
.dark .conv-row-preview.is-typing.is-uploading_audio,
.dark .conv-row-preview.is-typing.is-uploading_file {
  color: #38bdf8;
}

.conv-row.is-active .conv-row-preview.is-typing {
  color: #ffffff;
  font-weight: 600;
}

.conv-typing-text {
  letter-spacing: 0.01em;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  line-height: 1;
}
.conv-typing-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1;
  position: relative;
  top: 0.5px;
}
.typing-dots {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 2.5px;
  height: 9px;
  padding-inline-start: 1px;
}
.typing-dot {
  width: 3px;
  height: 3px;
  border-radius: 999px;
  background: currentColor;
  opacity: 0.45;
  animation: typing-bounce 1.05s ease-in-out infinite;
}
.typing-dot:nth-child(2) {
  animation-delay: 0.16s;
}
.typing-dot:nth-child(3) {
  animation-delay: 0.32s;
}
@keyframes typing-bounce {
  0%,
  60%,
  100% {
    transform: translateY(0);
    opacity: 0.4;
  }
  30% {
    transform: translateY(-3px);
    opacity: 1;
  }
}

.conv-row-ticks {
  color: #707579;
}

.conv-row-ticks.is-delivered {
  color: #707579;
}

.conv-row-ticks.is-read {
  color: var(--tg-blue, #3390ec);
}
.dark .conv-row-ticks.is-read {
  color: var(--tg-blue-dark, #6ab2f2);
}

.conv-row.is-active .conv-row-ticks {
  color: rgba(255, 255, 255, 0.9);
}

.conv-row.is-active .conv-row-ticks.is-read {
  color: #ffffff;
}

.conv-row.is-active .conv-row-preview.is-draft {
  color: #ffcdd2;
}

.conv-row-mention-badge {
  flex: 0 0 auto;
  flex-shrink: 0;
  box-sizing: border-box;
  width: 20px;
  height: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  line-height: 1;
  border-radius: 9999px;
  background: var(--tg-blue, #3390ec);
  color: var(--tg-on-accent, #fff);
  box-shadow: 0 1px 2px rgba(var(--tg-blue-rgb, 51, 144, 236), 0.22);
}

.conv-row.is-active .conv-row-mention-badge {
  background: #fff;
  color: var(--tg-blue, #3390ec);
}

.conv-row-badge {
  flex: 0 0 auto;
  flex-shrink: 0;
  box-sizing: border-box;
  height: 20px;
  min-width: 20px;
  padding: 0 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0;
  white-space: nowrap;
  border-radius: 10px;
  background: var(--tg-blue, #3390ec);
  color: var(--tg-on-accent, #fff);
  box-shadow: 0 1px 2px rgba(var(--tg-blue-rgb, 51, 144, 236), 0.22);
  /* Never scale down under flex pressure */
  transform: none;
}

.conv-row-badge.is-muted {
  background: #9aa4af;
  color: #fff;
  box-shadow: none;
}

.conv-avatar-wrap {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
}

.conv-select-badge {
  position: absolute;
  bottom: -1px;
  inset-inline-end: -2px;
  width: 20px;
  height: 20px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #22c55e;
  color: #ffffff;
  border: 2px solid #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
  pointer-events: none;
  z-index: 5;
}

.dark .conv-select-badge {
  border-color: #17212b;
}

.conv-row-pin {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  color: #94a3b8;
}

.conv-row.is-active .conv-row-pin {
  color: rgba(255, 255, 255, 0.85);
}

.conv-compact-badge {
  position: absolute;
  top: -3px;
  inset-inline-start: -4px;
  min-width: 19px;
  height: 19px;
  padding: 0 5px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  background: var(--tg-blue, #3390ec);
  color: var(--tg-on-accent, #fff);
  border: 2px solid #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
  pointer-events: none;
  z-index: 4;
}

.dark .conv-compact-badge {
  border-color: #17212b;
}

.conv-compact-badge.is-muted {
  background: #9aa4af;
  color: #fff;
}

.messenger-sidebar.is-compact .conv-row {
  justify-content: center;
  padding: 8px 6px;
  margin: 2px 6px;
  width: calc(100% - 12px);
  border-radius: 14px;
}

.messenger-sidebar.is-compact .conv-row.has-divider::after {
  display: none;
}

.dark .conv-row-badge.is-muted {
  background: #6b7280;
  color: #f3f4f6;
}

/* Active row: keep unread blue; muted stays grayscale (not translucent white) */
.conv-row.is-active .conv-row-badge:not(.is-muted) {
  background: rgba(255, 255, 255, 0.92);
  color: var(--tg-blue, #3390ec);
}

.conv-row.is-active .conv-row-badge.is-muted {
  background: rgba(255, 255, 255, 0.35);
  color: #fff;
}

.dark .conv-row.is-active .conv-row-badge.is-muted {
  background: rgba(255, 255, 255, 0.28);
  color: #e5e7eb;
}

.fab-pop-enter-active,
.fab-pop-leave-active {
  transition: opacity var(--tg-dur-normal, 200ms) ease,
    transform var(--tg-dur-normal, 200ms) var(--tg-ease-spring, cubic-bezier(0.34, 1.3, 0.64, 1));
}

.fab-pop-enter-from,
.fab-pop-leave-to {
  opacity: 0;
  transform: scale(0.72) translateY(8px);
}

/* Soft, quick panel swap (search / menu) */
.panel-fade-enter-active,
.panel-fade-leave-active {
  transition: opacity var(--tg-dur-fast, 140ms) ease,
    transform var(--tg-dur-normal, 200ms) var(--tg-ease-out, cubic-bezier(0.22, 1, 0.36, 1));
}

/* Pull the leaving panel out of flow so the underlying list isn't squished. */
.panel-fade-leave-active {
  position: absolute;
  inset: 0;
  z-index: 1;
}

.panel-fade-enter-from {
  opacity: 0;
  transform: translateX(16px);
}

.panel-fade-leave-to {
  opacity: 0;
  transform: translateX(16px);
}

.messenger-brand-title {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: #2b2b2b;
  line-height: 1.25;
}

.dark .messenger-brand-title {
  color: #e8e8e8;
}

.messenger-brand-wordmark {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  max-width: 100%;
  user-select: none;
}

.messenger-brand-wordmark__text {
  display: inline-block;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.3;
  background: linear-gradient(120deg, var(--tg-blue-active, #1d75d8) 0%, var(--tg-blue, #3390ec) 45%, var(--tg-blue-hover, #2aabee) 75%, var(--tg-blue-active, #1d75d8) 100%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: zb-wordmark-shimmer 6s ease-in-out infinite;
}

.dark .messenger-brand-wordmark__text {
  background: linear-gradient(120deg, var(--tg-blue-dark, #6ab2f2) 0%, var(--tg-blue-out-fg-dark, #93c5fd) 45%, var(--tg-blue-hover, #38bdf8) 75%, var(--tg-blue-dark, #6ab2f2) 100%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.messenger-brand-wordmark.is-fa .messenger-brand-wordmark__text {
  font-family: 'Peyda', 'PeydaWeb', sans-serif;
  font-size: 17.5px;
  font-weight: 700;
}

.messenger-brand-wordmark.is-en .messenger-brand-wordmark__text {
  font-family: 'SF Pro Display', 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

@keyframes zb-wordmark-shimmer {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.messenger-header-menu {
  position: absolute;
  top: calc(100% + 6px);
  inset-inline-end: 0;
  min-width: 205px;
  padding: 6px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(26px) saturate(1.4);
  -webkit-backdrop-filter: blur(18px) saturate(1.4);
  border: 0px solid rgba(15, 23, 42, 0.08);
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.14);
  z-index: 80;
}

.dark .messenger-header-menu {
  background: rgba(23, 33, 43, 0.86);
  border-color: rgba(255, 255, 255, 0.08);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
}

.messenger-header-menu__item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: #1f2937;
  font-size: 13.5px;
  font-weight: 500;
  text-align: start;
  cursor: pointer;
  transition: background-color 140ms ease;
}

.messenger-header-menu__item:hover {
  background: rgba(0, 0, 0, 0.05);
}

.dark .messenger-header-menu__item {
  color: #f1f5f9;
}

.dark .messenger-header-menu__item:hover {
  background: rgba(255, 255, 255, 0.08);
}

.messenger-status-row {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
  pointer-events: auto;
}

.messenger-retry-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 9999px;
  color: var(--tg-blue, #3390ec);
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.12);
  transition: background-color 160ms ease, transform 160ms ease, opacity 160ms ease;
  flex-shrink: 0;
  cursor: pointer;
}

.messenger-retry-btn:hover {
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.22);
}

.messenger-retry-btn:active {
  transform: scale(0.92);
}

.dark .messenger-retry-btn {
  color: var(--tg-blue-dark, #60b4ff);
  background: rgba(var(--tg-blue-rgb, 96, 180, 255), 0.16);
}

.dark .messenger-retry-btn:hover {
  background: rgba(var(--tg-blue-rgb, 96, 180, 255), 0.26);
}

.messenger-retry-btn.is-spinning svg {
  animation: messenger-retry-spin 0.65s linear infinite;
}

@keyframes messenger-retry-spin {
  to {
    transform: rotate(360deg);
  }
}

.messenger-status-label {
  font-size: 14px;
  font-weight: 500;
  color: #707579;
  line-height: 1.25;
}

.dark .messenger-status-label {
  color: #8b95a0;
}

.messenger-header-title-slot {
  z-index: 1;
  transition: opacity var(--tg-dur-normal, 200ms) var(--tg-ease-out, cubic-bezier(0.22, 1, 0.36, 1)),
    transform var(--tg-dur-normal, 200ms) var(--tg-ease-out, cubic-bezier(0.22, 1, 0.36, 1));
  opacity: 1;
  transform: translateX(0);
}

.messenger-header-title-slot.is-hidden {
  opacity: 0;
  transform: translateX(-6px);
  pointer-events: none;
}

.conn-title-enter-active,
.conn-title-leave-active {
  transition: opacity var(--tg-dur-med, 240ms) var(--tg-ease-out, cubic-bezier(0.22, 1, 0.36, 1)),
    transform var(--tg-dur-med, 240ms) var(--tg-ease-out, cubic-bezier(0.22, 1, 0.36, 1));
}

.conn-title-enter-from,
.conn-title-leave-to {
  opacity: 0;
  transform: translateY(4px);
}

/* Expanding search — compact icon → full-width field (Telegram Web) */
.messenger-search-expand {
  z-index: 2;
  justify-content: flex-end;
  width: 40px;
  transition: width var(--tg-dur-med, 240ms) var(--tg-ease-emphasized, cubic-bezier(0.2, 0, 0, 1));
}

.messenger-search-expand.is-expanded {
  inset-inline-start: 0;
  width: 100%;
}

.messenger-search-field {
  width: 0;
  opacity: 0;
  overflow: hidden;
  pointer-events: none;
  transition:
    width var(--tg-dur-med, 240ms) var(--tg-ease-emphasized, cubic-bezier(0.2, 0, 0, 1)),
    opacity var(--tg-dur-fast, 140ms) ease;
}

.messenger-search-field.is-expanded {
  width: 100%;
  opacity: 1;
  pointer-events: auto;
}

.messenger-search-expand-input {
  min-width: 0;
}

.messenger-search-icon-btn {
  flex-shrink: 0;
}

.messenger-status-dots {
  display: inline-flex;
  width: 1.1em;
  overflow: hidden;
  vertical-align: baseline;
}

.messenger-status-dots span {
  opacity: 0;
  animation: messenger-dot-wave 1.5s ease-in-out infinite;
}

.messenger-status-dots span:nth-child(1) {
  animation-delay: 0s;
}
.messenger-status-dots span:nth-child(2) {
  animation-delay: 0.25s;
}
.messenger-status-dots span:nth-child(3) {
  animation-delay: 0.5s;
}

@keyframes messenger-dot-wave {
  0%,
  15% {
    opacity: 0;
  }
  30%,
  55% {
    opacity: 1;
  }
  70%,
  100% {
    opacity: 0;
  }
}

.msg-global-search-hit {
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.28);
  color: inherit;
  border-radius: 2px;
  padding: 0 1px;
}

/* Hide native clear on search-like inputs (we render our own). */
.messenger-search-input::-webkit-search-cancel-button,
.messenger-search-input::-webkit-search-decoration,
.messenger-search-input::-ms-clear {
  display: none;
  -webkit-appearance: none;
  appearance: none;
  width: 0;
  height: 0;
}

:global(.dark) .msg-global-search-hit,
.dark .msg-global-search-hit {
  background: rgba(var(--tg-blue-rgb, 106, 178, 242), 0.35);
}
</style>

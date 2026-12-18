<template>
  <div class="messenger-shell fixed inset-0 bg-[#f4f4f5] dark:bg-[#0e1621] flex items-stretch p-0 min-[1921px]:items-center min-[1921px]:justify-center min-[1921px]:p-4 z-[60]" :style="[fontStyle, shellViewportStyle]" @keydown="onKeydown" @contextmenu="onShellContextMenu" tabindex="-1" ref="shell">
    <div
      v-if="accessBlocked"
      class="absolute inset-0 z-[80] flex items-center justify-center bg-white/90 dark:bg-[#0e1621]/92 backdrop-blur-sm p-6"
    >
      <div class="max-w-md text-center space-y-3">
        <p class="text-lg font-bold text-gray-800 dark:text-gray-100">پیام‌رسان در دسترس نیست</p>
        <p class="text-sm text-gray-500 dark:text-gray-400">
          {{ accessBlockedMessage || 'شما اجازه استفاده از پیام‌رسان را ندارید.' }}
        </p>
        <button
          type="button"
          class="h-9 px-4 rounded-lg bg-amber-400 text-sm font-semibold text-gray-900"
          @click="exit"
        >
          بازگشت
        </button>
      </div>
    </div>
    <!-- Wallpaper lives in the chat column (see <main>) so desktop resize
         reveals more tiles instead of shifting a full-shell crop. -->
    <div
      v-if="!appLocked"
      ref="layout"
      class="messenger-layout w-full h-full min-h-0 max-w-none min-[1921px]:max-w-screen-2xl mx-auto flex gap-0 relative z-10 select-none overflow-hidden rounded-none shadow-none ring-0 border-0 bg-transparent min-[1921px]:h-[94vh] min-[1921px]:rounded-xl min-[1921px]:shadow-2xl min-[1921px]:ring-1 min-[1921px]:ring-black/5 dark:min-[1921px]:ring-white/10"
    >
      <!-- Sidebar -->
      <aside
        :class="[
          'messenger-col messenger-col--sidebar h-full flex-shrink-0 overflow-hidden bg-[#f4f4f5] dark:bg-[#0e1621] w-full flex flex-col min-h-0',
          // Must stay `flex` (not `block`) so flex-1 + FAB absolute bottom keep working.
          (bootReady && paintConversation) ? 'hidden lg:flex' : 'flex',
        ]"
        :style="sidebarStyle"
      >
        <div class="flex-1 min-h-0 overflow-hidden">
          <MessengerSidebar
            ref="sidebar"
            :conversations="paintConversations"
            :contacts="contacts"
            :active-id="bootReady ? activeConversationId : null"
            :me-id="meId"
            :loading="showListSkeleton"
            :connected="connected"
            :connection-state="connectionState"
            :connection-display-status="connectionDisplayStatus"
            :network-online="networkOnline"
            :conv-has-more="conversationsHasMore"
            :conv-loading-more="conversationsLoadingMore"
            :compact="isSidebarCompact"
            @select="onSelectConversation"
            @preview-chat="openChatPreview"
            @open-join-preview="onOpenJoinPreviewFromMenu"
            @load-more-conversations="loadMoreConversations"
            @start-chat="onStartChat"
            @update-contact="onUpdateContact"
            @delete-contact="onRequestDeleteContact"
            @mark-read="onMarkRead"
            @mark-unread="onMarkUnread"
            @mute="onMute"
            @archive="onArchive"
            @pin="onPin"
            @batch-pin="onBatchPin"
            @batch-mute="onBatchMute"
            @batch-archive="onBatchArchive"
            @batch-mark-read="onBatchMarkRead"
            @batch-mark-unread="onBatchMarkUnread"
            @batch-delete-conversations="onRequestBatchDeleteConversations"
            @clear-conversation="onRequestClear"
            @delete-conversation="onRequestDeleteConversation"
            @open-profile="onOpenProfile"
            @rename-contact="onRenameContact"
            @block-user="onBlock"
            @unblock-user="onUnblock"
            @add-user-contact="onAddUserContact"
            @open-saved="onOpenSaved"
            @community-created="onCommunityCreated"
            @exit="exit"
            @request-logout="onRequestLogout"
            @open-message="onOpenSearchMessage"
            @jump-to-message="onMiniPlayerJump"
            @open-playlist="onOpenMediaPlaylist"
            @forward-pick-conversation="onForwardPickConversation"
            @forward-pick-user="onForwardPickUser"
            @forward-pick-saved="onForwardPickSaved"
            @forward-send-targets="onForwardSendTargets"
            @forward-cancel="onForwardCancel"
            @panel-change="onSidebarPanelChange"
          />
        </div>
      </aside>

      <ResizeHandle @start="(e) => startResize('sidebar', e)" />

      <!-- Chat — flush against 3px dividers (no margin/gap). -->
      <main
        :class="[
          'messenger-col messenger-col--chat h-full flex-1 min-w-0 bg-transparent relative min-h-0 max-w-full',
          chatComposerLift ? 'overflow-visible z-[55]' : 'overflow-hidden',
          (bootReady && paintConversation) ? 'block' : 'hidden lg:block',
          profileOpen || emojiSidebarOpen ? 'hidden lg:block' : '',
        ]"
      >
        <!-- Color/light is CSS (instant). Pattern is a tiled SVG mask.
             Mobile: fixed to the layout viewport so the keyboard does not shift it. -->
        <div v-show="paintConversation" class="messenger-bg-fixed" :style="wallpaperStyle">
          <div class="messenger-wallpaper-image-clip">
            <div class="messenger-wallpaper-image" :style="wallpaperImageStyle"></div>
          </div>
          <div class="messenger-wallpaper-dim" :style="wallpaperDimStyle"></div>
          <div class="messenger-wallpaper-pattern" :style="wallpaperPatternStyle"></div>
          <div
            class="messenger-wallpaper-glow"
            :class="{ 'is-neon': displayWallpaper?.type === 'neon' }"
            :style="wallpaperGlowStyle"
          ></div>
        </div>
        <ChatArea
          ref="chatArea"
          :conversation="paintConversation"
          :messages="paintConversation ? activeMessages : []"
          :me-id="meId"
          :me-user="userInfo"
          :typing-label="paintConversation ? typingLabel : null"
          :typing-activity="paintConversation ? typingActivity : null"
          :sending="sending"
          :has-more="hasMore"
          :messages-loading="paintChatBootLoading || messagesLoading"
          :boot-loading="paintChatBootLoading"
          :profile-open="profileOpen"
          :emoji-sidebar-open="emojiSidebarOpen"
          :connected="connected"
          :connection-state="connectionState"
          :connection-display-status="connectionDisplayStatus"
          :network-online="networkOnline"
          @send="onSend"
          @send-media="onSendMedia"
          @edit="onEdit"
          @edit-media="onEditMedia"
          @request-delete="onRequestDeleteMessage"
          @request-delete-selected="onRequestDeleteSelected"
          @typing="onTyping"
          @clear="onRequestClear"
          @delete-conversation="onRequestDeleteConversation"
          @mute="onMute"
          @load-more="onLoadMore"
          @back="requestBack"
          @open-forward="onOpenForward"
          @confirm-forward="onConfirmForward"
          @open-profile="onOpenProfile"
          @open-chat-with-user="onOpenChatWithUser"
          @open-community="onOpenCommunityFromForward"
          @join-community="onJoinFromPreviewBar"
          @reveal-message="onRevealMessage"
          @retry-message="onRetryMessage"
          @delete-failed-message="onDeleteFailedMessage"
          @cancel-upload="onCancelUpload"
          @open-link="onOpenMessageLink"
          @accessory-change="onAccessoryChange"
          @open-wallpaper="onOpenWallpaper"
          @composer-lift="chatComposerLift = $event"
          @emoji-sidebar-change="onEmojiSidebarChange"
          @sticker-packs-changed="onSidebarStickerPacksChanged"
          @copied="onCopiedToast"
          @saved-to-saved="onSavedToSavedToast"
          @action-error="onMessengerActionError"
          @jump-to-message="onMiniPlayerJump"
          @open-playlist="onOpenMediaPlaylist"
        />

        <!-- Chat wallpaper picker (Telegram-style full panel over the chat) -->
        <div
          v-if="wallpaperPanel.open"
          class="absolute inset-0 z-[80] flex flex-col bg-white dark:bg-[#17212b]"
        >
          <header class="flex items-center gap-1.5 px-2.5 h-[56px] border-b border-black/[0.06] dark:border-white/10 flex-shrink-0 bg-white/90 dark:bg-[#17212b]/90 backdrop-blur-md">
            <button
              type="button"
              class="p-2.5 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/10 text-[#707579] dark:text-gray-300 transition"
              @click="closeWallpaperPanel"
            >
              <svg class="w-5 h-5 ltr:rotate-180" viewBox="0 0 24 24" fill="none"><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 12h16m0 0l-6 6m6-6l-6-6"/></svg>
            </button>
            <h3 class="text-[16px] font-semibold tracking-tight text-[#1c2733] dark:text-gray-100">{{ $t('messenger.chatBackground') }}</h3>
          </header>
          <div class="flex-1 min-h-0 overflow-y-auto">
            <WallpaperPicker
              :conversation-id="wallpaperPanel.conversationId"
              :partner-name="wallpaperPanel.partnerName"
              :initial-config="wallpaperPanel.initialConfig"
              @draft-change="onWallpaperDraftChange"
              @request-apply-chat="onWallpaperApplyRequest"
            />
          </div>
        </div>
      </main>

      <MediaPlaylistSheet
        :open="playlistSheet.open"
        :conversation-id="playlistSheet.conversationId"
        @close="playlistSheet.open = false"
        @jump-to-message="onMiniPlayerJump"
        @forward="onPlaylistForward"
        @save-to-saved="onPlaylistSaveToSaved"
      />

      <ResizeHandle v-if="profileOpen || emojiSidebarOpen" @start="(e) => startResize('profile', e)" />

      <!-- Profile / group info / emoji side panel -->
      <transition name="side-panel">
        <aside
          v-if="profileOpen || emojiSidebarOpen"
          class="messenger-col messenger-col--profile fixed inset-0 z-[70] bg-[#f4f4f5] dark:bg-[#0e1621] lg:static lg:inset-auto lg:z-auto lg:h-full lg:flex-shrink-0 lg:flex lg:flex-col overflow-hidden w-full min-h-0"
          :style="profileStyle"
        >
          <div v-if="emojiSidebarOpen" class="flex flex-col h-full min-h-0">
            <header class="flex items-center justify-between gap-2 px-3 h-14 flex-shrink-0 bg-[#f4f4f5] dark:bg-[#0e1621] border-b border-black/[0.06] dark:border-white/[0.06]">
              <h2 class="text-[15px] font-semibold text-gray-900 dark:text-gray-100 truncate">
                {{ emojiSidebarMode === 'gif' ? $t('messenger.mediaGif') : (emojiSidebarMode === 'stickers' ? $t('messenger.mediaSticker') : $t('messenger.emoji')) }}
              </h2>
              <button
                type="button"
                class="p-2 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/10 text-[#707579] dark:text-[#8b98a5] transition"
                :title="$t('messenger.cancel')"
                :aria-label="$t('messenger.cancel')"
                @click="onCloseProfilePanels"
              >
                <SolarIcon name="close" class="w-5 h-5" />
              </button>
            </header>
            <MessengerEmojiPicker
              ref="emojiSidebarPicker"
              variant="sidebar"
              class="flex-1 min-h-0"
              :initial-mode="emojiSidebarMode"
              @mode-change="onEmojiSidebarModeChange"
              @select="onEmojiSidebarSelect"
              @backspace="onEmojiSidebarBackspace"
              @send-gif="onEmojiSidebarSendGif"
              @send-sticker="onEmojiSidebarSendSticker"
              @compose-stickers="onEmojiSidebarComposeStickers"
              @edit-sticker="onEmojiSidebarEditSticker"
            />
          </div>
          <GroupInfoPanel
            v-else-if="groupInfoOpen && activeConversation && (activeConversation.type === 'group' || activeConversation.type === 'channel')"
            ref="groupInfoPanel"
            :conversation="activeConversation"
            @close="closeProfileLayerOneStep"
            @leave="onLeaveCommunity"
            @delete="onRequestDeleteConversation(activeConversation?.id)"
            @mute="onMute"
            @clear="onRequestClear"
            @updated="onCommunityUpdated"
            @open-member="onOpenMemberProfile"
            @go-to-message="onProfileGoToMessage"
            @open-link="onOpenMessageLink"
          />
          <ProfilePanel
            v-else
            ref="profilePanel"
            :open="profileOpen"
            :profile="profileData"
            :loading="profileLoading"
            :contact="profileContact"
            :is-blocked="profileBlocked"
            :is-saved="profileSavedOpen"
            :conversation-id="profileMediaConversationId"
            @close="closeProfileLayerOneStep"
            @message="onProfileMessage"
            @block="onBlock"
            @unblock="onUnblock"
            @rename-contact="onRenameContact"
            @delete-contact="onRequestDeleteContact"
            @add-contact="onAddUserContact"
            @save-contact="onSaveContactFromProfile"
            @go-to-message="onProfileGoToMessage"
            @open-link="onOpenMessageLink"
            @search-in-chat="onProfileSearchInChat"
            @mute="onMute"
            @clear-conversation="onRequestClear(activeConversation?.id)"
            @delete-conversation="onRequestDeleteConversation(activeConversation?.id)"
          />
        </aside>
      </transition>
    </div>

    <ExitMessengerSheet
      :open="!appLocked && exitSheetOpen"
      @close="exitSheetOpen = false; focusActiveComposer()"
      @confirm="onExitSheetConfirm"
    />

    <ActionSheet
      :open="!appLocked && confirm.open"
      :title="confirm.title"
      :message="confirm.message"
      :actions="confirm.actions"
      @close="confirm.open = false; focusActiveComposer()"
      @select="onConfirmSelect"
    />

    <DeleteMessageSheet
      :open="!appLocked && deleteSheet.open"
      :partner-name="deleteSheet.partner"
      :count="deleteSheet.count"
      :is-album="deleteSheet.isAlbum"
      :can-delete-for-everyone="deleteSheet.canDeleteForEveryone"
      :chat-kind="deleteSheet.chatKind"
      @close="deleteSheet.open = false; focusActiveComposer()"
      @confirm="onDeleteConfirm"
    />

    <WallpaperApplySheet
      :open="!appLocked && wallpaperApply.open"
      :partner-name="wallpaperApply.partnerName"
      @close="wallpaperApply.open = false; focusActiveComposer()"
      @confirm="onWallpaperApplyConfirm"
    />

    <InputSheet
      :open="!appLocked && renameSheet.open"
      :title="$t('messenger.renameContact')"
      :hint="$t('messenger.renameContactHint')"
      :placeholder="renameSheet.placeholder"
      :initial-value="renameSheet.value"
      @close="renameSheet.open = false; focusActiveComposer()"
      @confirm="onRenameConfirm"
    />

    <JoinPreviewSheet
      :open="!appLocked && joinPreview.open"
      :conversation="joinPreview.conversation"
      :can-preview="!!joinPreview.canPreview"
      :busy="joinPreview.busy"
      @close="closeJoinPreview"
      @join="confirmJoinPreview"
      @preview-chat="previewChatFromJoinSheet"
    />

    <!-- Telegram-style Chat Peek Preview (long-press avatar in chat list) -->
    <teleport to="body">
      <transition name="chat-peek-pop">
        <div
          v-if="!appLocked && chatPreview.open && chatPreviewConversation"
          class="chat-peek-backdrop fixed inset-0 z-[2000000180] flex flex-col items-center justify-center px-4 py-4 sm:px-6 sm:py-6 select-none"
          :style="fontStyle"
          role="dialog"
          aria-modal="true"
          @click.self="closeChatPreview"
        >
          <div class="w-full max-w-[380px] sm:max-w-[420px] mx-auto flex flex-col items-start" @click.self="closeChatPreview">
            <div
              class="messenger-shell chat-peek-card relative w-full h-[60vh] min-h-[320px] max-h-[580px] rounded-2xl overflow-hidden shadow-2xl border-0 flex flex-col"
              @click.stop
            >
            <!-- Wallpaper layers for the previewed chat -->
            <div class="messenger-bg-fixed" :style="chatPreviewStyle">
              <div class="messenger-wallpaper-image-clip">
                <div class="messenger-wallpaper-image" :style="chatPreviewImageStyle" />
              </div>
              <div class="messenger-wallpaper-dim" :style="chatPreviewDimStyle" />
              <div class="messenger-wallpaper-pattern" :style="chatPreviewPatternStyle" />
              <div
                class="messenger-wallpaper-glow"
                :class="{ 'is-neon': chatPreviewWallpaper?.type === 'neon' }"
                :style="chatPreviewGlowStyle"
              />
            </div>

            <ChatArea
              class="relative z-[1] flex-1 min-h-0"
              :preview-mode="true"
              :conversation="chatPreviewConversation"
              :messages="chatPreviewMessages"
              :me-id="meId"
              :me-user="userInfo"
              :has-more="chatPreviewHasMore"
              :messages-loading="chatPreview.loading"
              :connected="connected"
              :connection-state="connectionState"
              :connection-display-status="connectionDisplayStatus"
              :network-online="networkOnline"
              @load-more="loadMoreChatPreview"
              @open-preview-chat="openChatFromPreview"
              @jump-to-message="openChatFromPreview"
            />
          </div>

            <div
              class="tg-menu tg-menu--context chat-peek-menu mt-3 select-none"
              @click.stop
            >
            <button
              v-if="!chatPreviewIsSaved"
              type="button"
              class="tg-menu-item"
              @click="chatPreviewToggleRead"
            >
              <span class="tg-menu-item-glyph" aria-hidden="true">
                <SolarIcon :name="chatPreviewHasUnread ? 'checkBold' : 'chatPlus'" class="tg-menu-item-icon" />
              </span>
              <span class="tg-menu-item-label">
                {{ chatPreviewHasUnread ? $t('messenger.markAsRead') : $t('messenger.markAsUnread') }}
              </span>
            </button>
            <button
              v-if="!chatPreviewIsSaved"
              type="button"
              class="tg-menu-item"
              @click="chatPreviewTogglePin"
            >
              <span class="tg-menu-item-glyph" aria-hidden="true">
                <SolarIcon :name="chatPreviewIsPinned ? 'unpin' : 'pin'" class="tg-menu-item-icon" />
              </span>
              <span class="tg-menu-item-label">
                {{ chatPreviewIsPinned ? $t('messenger.unpin') : $t('messenger.pin') }}
              </span>
            </button>
            <button
              type="button"
              class="tg-menu-item"
              @click="chatPreviewToggleMute"
            >
              <span class="tg-menu-item-glyph" aria-hidden="true">
                <SolarIcon :name="chatPreviewIsMuted ? 'bell' : 'bellOff'" class="tg-menu-item-icon" />
              </span>
              <span class="tg-menu-item-label">
                {{ chatPreviewIsMuted ? $t('messenger.unmute') : $t('messenger.mute') }}
              </span>
            </button>
            <div class="tg-menu-divider" />
            <button
              type="button"
              class="tg-menu-item is-danger"
              @click="chatPreviewDelete"
            >
              <span class="tg-menu-item-glyph" aria-hidden="true">
                <SolarIcon name="trash" class="tg-menu-item-icon" />
              </span>
              <span class="tg-menu-item-label">{{ $t('messenger.delete') }}</span>
            </button>
          </div>
          </div>
        </div>
      </transition>
    </teleport>

    <CallOverlay ref="callOverlay" />

    <!-- Glass notice when browser blocks closing standalone tab on exit confirm -->
    <transition name="fwd-glass-toast">
      <div
        v-if="!appLocked && exitBlockedNotice.visible"
        class="exit-blocked-toast"
        role="status"
      >
        <span class="exit-blocked-toast__text">{{ $t('messenger.exitBlockedNotice') }}</span>
        <div class="exit-blocked-toast__actions">
          <button type="button" class="exit-blocked-toast__btn" @click="exitToSiteHome">
            {{ $t('messenger.goToHome') }}
          </button>
          <button
            type="button"
            class="exit-blocked-toast__close"
            :aria-label="$t('messenger.cancel')"
            @click="dismissExitBlockedNotice"
          >
            <SolarIcon name="close" class="w-4 h-4" />
          </button>
        </div>
      </div>
    </transition>

    <!-- Telegram-style 5s Undo Snackbar for chat delete -->
    <transition name="fwd-glass-toast">
      <div
        v-if="!appLocked && deleteUndo.visible"
        class="fwd-glass-toast delete-undo-toast"
        role="status"
        @pointerdown.stop
        @click.stop
      >
        <span class="delete-undo-ring" aria-hidden="true">
          <svg viewBox="0 0 28 28" class="w-[26px] h-[26px] -rotate-90">
            <circle cx="14" cy="14" r="11" fill="none" stroke="currentColor" stroke-opacity="0.18" stroke-width="2.4" />
            <circle
              cx="14"
              cy="14"
              r="11"
              fill="none"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
              :stroke-dasharray="69.115"
              :stroke-dashoffset="69.115 * (1 - (deleteUndo.secondsLeft / 5))"
              class="transition-[stroke-dashoffset] duration-700 ease-linear"
            />
          </svg>
          <span class="delete-undo-num">{{ deleteUndo.secondsLeft }}</span>
        </span>
        <span class="fwd-glass-toast__text">{{ deleteUndoText }}</span>
        <button
          type="button"
          class="delete-undo-btn"
          @click.stop="undoDeleteConversations"
        >
          {{ $t('messenger.undo') || 'بازگردانی' }}
        </button>
      </div>
    </transition>

    <!-- Glass toast for multi-recipient forward (stays on list, no navigation) -->
    <transition name="fwd-glass-toast">
      <div
        v-if="!appLocked && forwardToast.visible"
        class="fwd-glass-toast"
        role="status"
      >
        <span class="fwd-glass-toast__text">{{ forwardToast.text }}</span>
        <span
          v-if="forwardToast.showTimer !== false && forwardToast.seconds > 0"
          class="fwd-glass-toast__timer"
        >{{ forwardToast.seconds }}</span>
      </div>
    </transition>

    <AppLockOverlay :open="appLocked && !accessBlocked" @unlocked="onAppUnlocked" />

    <E2eRecoveryDialog
      :open="!!e2eRecovery?.prompt && !appLocked && !accessBlocked"
      :mode="e2eRecovery?.prompt === 'restore' ? 'restore' : 'setup'"
    />

  </div>
</template>

<script>
import { useAuthStore } from '@/stores/auth'
import { useMessengerStore } from '@/stores/messenger'
import { mapState, mapActions } from 'pinia'
import MessengerSidebar from '@/views/components/messenger/MessengerSidebar.vue';
import ChatArea from '@/views/components/messenger/ChatArea.vue';
import MediaPlaylistSheet from '@/views/components/messenger/MediaPlaylistSheet.vue';
import ProfilePanel from '@/views/components/messenger/ProfilePanel.vue';
import GroupInfoPanel from '@/views/components/messenger/GroupInfoPanel.vue';
import MessengerEmojiPicker from '@/views/components/messenger/MessengerEmojiPicker.vue';
import JoinPreviewSheet from '@/views/components/messenger/JoinPreviewSheet.vue';
import CallOverlay from '@/views/components/messenger/CallOverlay.vue';
import ResizeHandle from '@/views/components/messenger/ResizeHandle.vue';
import SolarIcon from '@/views/components/messenger/SolarIcon.vue';
import {
  buildWallpaperStyle,
  buildWallpaperImageStyle,
  buildWallpaperDimStyle,
  buildWallpaperPatternStyle,
  buildWallpaperGlowStyle,
  warmWallpaperAssets,
} from '@/views/components/messenger/wallpaper';
import { fontSlotStyle } from '@/views/components/messenger/appearance';
import ActionSheet from '@/views/components/messenger/ActionSheet.vue';
import DeleteMessageSheet from '@/views/components/messenger/DeleteMessageSheet.vue';
import ExitMessengerSheet from '@/views/components/messenger/ExitMessengerSheet.vue';
import WallpaperPicker from '@/views/components/messenger/WallpaperPicker.vue';
import WallpaperApplySheet from '@/views/components/messenger/WallpaperApplySheet.vue';
import InputSheet from '@/views/components/messenger/InputSheet.vue';
import { stopMediaPlayer } from '@/views/components/messenger/mediaPlayer';
import E2eRecoveryDialog from '@/views/components/messenger/E2eRecoveryDialog.vue';
import {
  getUserProfile, presenceOfflineBeacon, leaveCommunity,
  previewJoin, joinByInvite, joinByUsername, joinConversation, getConversation, lookupContact, searchUsers,
} from '@/services/messenger';
import { formatTypingStatus } from '@/views/components/messenger/typingHelpers';
import { peerDisplayName, conversationPartner, conversationIdentityReady } from '@/utils/messengerPeerName';
import { shouldPeriodicSync, contactsFromCache } from '@/utils/contactSync';
import { encodeChatId, decodeChatId } from '@/views/components/messenger/chatIdCodec';
import { canClearConversationHistory } from '@/views/components/messenger/chatLock';
import AppLockOverlay from '@/views/components/messenger/AppLockOverlay.vue';
import {
  subscribeAppLock,
  onAppLockVisibilityChange,
  isAppLocked,
} from '@/views/components/messenger/appLock';
import {
  createNavigationHistory,
  runBackPriority,
  dismissKeyboard,
  isKeyboardOpen,
  closeTopOverlay,
  getTopOverlay,
  openAfterPointerSettled,
  registerOverlay,
  OVERLAY_PRIORITY,
} from '@/views/components/messenger/interactionManagers';

const PANEL_WIDTHS_KEY = 'messenger_panel_widths';
function loadPanelWidths() {
  if (!import.meta.client) return { sidebar: 380, profile: 340, sidebarCollapsed: false };
  try {
    const v = JSON.parse(localStorage.getItem(PANEL_WIDTHS_KEY));
    return { sidebar: v?.sidebar || 380, profile: v?.profile || 340, sidebarCollapsed: !!v?.sidebarCollapsed };
  } catch (e) {
    return { sidebar: 380, profile: 340, sidebarCollapsed: false };
  }
}

export default {
		setup() { return { authStore: useAuthStore(), messengerStore: useMessengerStore() } },
  components: {
    MessengerSidebar, ChatArea, MediaPlaylistSheet, ProfilePanel, GroupInfoPanel,
    MessengerEmojiPicker, JoinPreviewSheet, CallOverlay, ResizeHandle, SolarIcon, ActionSheet, DeleteMessageSheet, ExitMessengerSheet,
    WallpaperPicker, WallpaperApplySheet, InputSheet, AppLockOverlay, E2eRecoveryDialog,
  },
  data() {
    const pw = loadPanelWidths();
    return {
      panelWidths: { ...pw },
      resizing: null,
      profileOpen: false,
      emojiSidebarOpen: false,
      emojiSidebarMode: 'emoji',
      playlistSheet: {
        open: false,
        conversationId: null,
      },
      groupInfoOpen: false,
      profileSavedOpen: false,
      profileData: null,
      profileLoading: false,
      /** Bumps on each profile-panel sync so stale getUserProfile results are ignored. */
      profileSyncGen: 0,
      confirm: { open: false, title: '', message: '', actions: [], kind: null, payload: null },
      deleteSheet: {
        open: false,
        count: 1,
        kind: null,
        payload: null,
        partner: '',
        isAlbum: false,
        canDeleteForEveryone: false,
        chatKind: 'private',
      },
      wallpaperPanel: { open: false, conversationId: null, partnerName: '', initialConfig: null },
      wallpaperLiveDraft: null,
      wallpaperApply: { open: false, config: null, conversationId: null, partnerName: '' },
      /** ChatArea mic waves / lock rail need overflow escape on mobile. */
      chatComposerLift: false,
      renameSheet: { open: false, contactId: null, value: '', placeholder: '' },
      revealingMessage: false,
      revealToken: 0,
      // Visual viewport tracking so the chat shrinks above the soft keyboard.
      vvHeight: null,
      vvOffsetTop: 0,
      winWidth: typeof window !== 'undefined' ? window.innerWidth : 1024,
      winHeight: typeof window !== 'undefined' ? window.innerHeight : 800,
      baseVpHeight: typeof window !== 'undefined' ? window.innerHeight : 800,
      /** Locks shell height while the mobile emoji panel replaces the soft keyboard. */
      accessoryLock: null,
      // Exit confirmation frosted bottom sheet
      exitSheetOpen: false,
      // Must start false so SSR and client hydration match; mounted() syncs isAppLocked().
      appLocked: false,
      unsubAppLock: null,
      joinPreview: { open: false, conversation: null, inviteCode: null, canPreview: false, busy: false },
      pendingInviteCode: null,
      isDesktopLayout: typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
      forwardToast: { visible: false, text: '', seconds: 5 },
      forwardToastTimer: null,
      forwardToastTick: null,
      deleteUndo: { visible: false, ids: [], snapshots: [], secondsLeft: 5, previousActiveId: null },
      deleteUndoTimer: null,
      deleteUndoInterval: null,
      chatPreview: { open: false, conversation: null, loading: false },
      /** Skip route→select while we are the ones writing the URL. */
      syncingChatUrl: false,
      /**
       * False until auth + bootstrap + route sync + stream init finish.
       * Prevents painting a stale conversation that then disappears.
       */
      bootReady: false,
      wallpaperAssetTick: 0,
      panelOrder: [],
      sidebarPanelName: 'list',
      profileReturnToGroupInfo: false,
      chatExplicitlyClosed: false,
      exitBlockedNotice: { visible: false, timer: null },
    };
  },
  computed: {
    ...mapState(useMessengerStore, ['conversations', 'activeConversationId', 'contacts', 'sending', 'loading', 'messagesLoading', 'messagesMeta', 'connected', 'connectionState', 'connectionDisplayStatus', 'networkOnline', 'conversationsHasMore', 'conversationsLoadingMore', 'font', 'fontSlots', 'draftConversation', 'forwardPick', 'pendingForward', 'accessBlocked', 'accessBlockedMessage', 'e2eRecovery', 'wallpaper', 'liveUserProfiles', 'activeCall', 'callMinimized']),
    ...mapState(useAuthStore, { userInfo: (s) => s.status.userInfo }),
    ...mapState(useMessengerStore, ['activeConversation', 'activeMessages', 'typingInActive', 'sidebarConversations', 'effectiveWallpaper']),
    hasMore() {
      const id = this.activeConversationId;
      if (id == null || id === 'draft') return false;
      const meta = this.messagesMeta?.[id]
        || this.messagesMeta?.[String(id)]
        || this.messagesMeta?.[Number(id)]
        || null;
      return !!meta?.hasMore;
    },
    /** Hide hollow "— / ?" rows until boot + conversation fetch finish. */
    showListSkeleton() {
      return !this.bootReady || !this.meId || this.loading;
    },
    paintConversations() {
      // Never feed the sidebar a partial list during boot — skeleton only.
      if (this.showListSkeleton) return [];
      return this.sidebarConversations;
    },
    /** Chat pane: never mount a conversation shell before identity is known. */
    paintConversation() {
      if (!this.bootReady || !this.meId) return null;
      const c = this.activeConversation;
      if (!c) return null;
      if (c.type === 'private' && !conversationIdentityReady(c, this.meId)) return null;
      return c;
    },
    paintChatBootLoading() {
      if (!this.bootReady) return true;
      // Route selected a chat but partner/title not ready yet → skeleton, not "—".
      if (this.activeConversationId && !this.paintConversation) return true;
      return false;
    },
    /** Live picker draft while editing a chat wallpaper; else resolved effective. */
    displayWallpaper() {
      if (this.wallpaperPanel.open && this.wallpaperLiveDraft) {
        return this.wallpaperLiveDraft;
      }
      return this.effectiveWallpaper;
    },
    chatPreviewConversation() {
      const c = this.chatPreview?.conversation;
      if (!c) return null;
      const live = (this.conversations || []).find((row) => Number(row.id) === Number(c.id));
      return live || c;
    },
    chatPreviewMessages() {
      const cid = this.chatPreviewConversation?.id;
      if (!cid) return [];
      return this.messengerStore?.messages?.[cid] || this.messengerStore?.messages?.[String(cid)] || [];
    },
    chatPreviewHasMore() {
      const cid = this.chatPreviewConversation?.id;
      if (!cid) return false;
      const meta = this.messagesMeta?.[cid] || this.messagesMeta?.[String(cid)] || this.messagesMeta?.[Number(cid)] || null;
      return !!meta?.hasMore;
    },
    chatPreviewWallpaper() {
      const cid = this.chatPreviewConversation?.id;
      if (cid != null && this.messengerStore?.conversationWallpapers) {
        const key = String(cid);
        if (Object.prototype.hasOwnProperty.call(this.messengerStore.conversationWallpapers, key)) {
          const ov = this.messengerStore.conversationWallpapers[key];
          if (ov) return ov;
        }
      }
      return this.wallpaper;
    },
    chatPreviewStyle() {
      void this.wallpaperAssetTick;
      return buildWallpaperStyle(this.chatPreviewWallpaper);
    },
    chatPreviewImageStyle() {
      void this.wallpaperAssetTick;
      return buildWallpaperImageStyle(this.chatPreviewWallpaper, () => {
        this.wallpaperAssetTick += 1;
      });
    },
    chatPreviewDimStyle() {
      void this.wallpaperAssetTick;
      return buildWallpaperDimStyle(this.chatPreviewWallpaper);
    },
    chatPreviewPatternStyle() {
      void this.wallpaperAssetTick;
      return buildWallpaperPatternStyle(this.chatPreviewWallpaper);
    },
    chatPreviewGlowStyle() {
      void this.wallpaperAssetTick;
      return buildWallpaperGlowStyle(this.chatPreviewWallpaper);
    },
    chatPreviewIsSaved() {
      const c = this.chatPreviewConversation;
      return !!(c && (c.is_saved || c.type === 'saved'));
    },
    chatPreviewHasUnread() {
      const c = this.chatPreviewConversation;
      return !!(c && ((Number(c.unread_count) || 0) > 0 || c.pivot?.marked_unread));
    },
    chatPreviewIsMuted() {
      return !!(this.chatPreviewConversation?.pivot?.muted_at);
    },
    chatPreviewIsPinned() {
      return !!(this.chatPreviewConversation?.pivot?.pinned_at);
    },
    wallpaperStyle() {
      void this.wallpaperAssetTick;
      return buildWallpaperStyle(this.displayWallpaper);
    },
    wallpaperImageStyle() {
      void this.wallpaperAssetTick;
      return buildWallpaperImageStyle(this.displayWallpaper, () => {
        this.wallpaperAssetTick += 1;
      });
    },
    wallpaperDimStyle() {
      void this.wallpaperAssetTick;
      return buildWallpaperDimStyle(this.displayWallpaper);
    },
    wallpaperPatternStyle() {
      void this.wallpaperAssetTick;
      return buildWallpaperPatternStyle(this.displayWallpaper);
    },
    wallpaperGlowStyle() {
      void this.wallpaperAssetTick;
      return buildWallpaperGlowStyle(this.displayWallpaper);
    },
    fontStyle() {
      return fontSlotStyle(this.fontSlots);
    },
    isSidebarCompact() {
      if (typeof window !== 'undefined' && window.innerWidth < 1024) return false;
      if (this.sidebarPanelName && this.sidebarPanelName !== 'list') return false;
      return !!this.panelWidths.sidebarCollapsed;
    },
    sidebarStyle() {
      if (typeof window !== 'undefined' && window.innerWidth < 1024) return {};
      const transition = this.resizing?.which === 'sidebar'
        ? 'none'
        : 'width 180ms cubic-bezier(0.22, 1, 0.36, 1)';
      if (this.isSidebarCompact) {
        return { width: '74px', minWidth: '74px', maxWidth: '74px', transition };
      }
      return { width: `${this.panelWidths.sidebar}px`, maxWidth: '42vw', transition };
    },
    profileStyle() {
      if (typeof window !== 'undefined' && window.innerWidth < 1024) return {};
      return { width: `${this.panelWidths.profile}px`, maxWidth: '36vw' };
    },
    // On touch devices the soft keyboard shrinks the visual viewport but not the
    // layout viewport, so a `fixed inset-0` shell would keep its full height and
    // hide the composer behind the keyboard. Pin the shell to the visual
    // viewport instead so the chat area collapses to the remaining space.
    shellViewportStyle() {
      const winW = this.winWidth || (typeof window !== 'undefined' ? window.innerWidth : 1024);
      if (winW >= 1024) return {};
      const winH = this.winHeight || (typeof window !== 'undefined' ? window.innerHeight : 0);
      const vv = typeof window !== 'undefined' ? window.visualViewport : null;
      const vvTop = Math.max(0, vv ? (vv.offsetTop || 0) : (this.vvOffsetTop || 0));
      const vvH = vv ? vv.height : (this.vvHeight ?? winH);
      const refH = Math.max(winH, this.baseVpHeight || 0);
      const kh = Math.max(0, refH - vvH - vvTop);
      const lock = this.accessoryLock;
      // Emoji dock lives INSIDE ChatArea. While `mode === 'emoji'` (dock open,
      // OS keyboard closed or closing), keep full un-shrunk `refH` so the dock
      // occupies the exact same bottom band. During `mode === 'keyboard-pending'`,
      // pin to `vvH` while ChatArea's spacer shrinks by `(emojiPanelHeight - liveKbHeight)`
      // so `shellHeight - spacerHeight === refH - emojiPanelHeight` at every frame.
      if (lock?.active && lock.mode === 'emoji' && typeof window !== 'undefined') {
        const lockTop = Number.isFinite(lock.offsetTop)
          ? Math.max(0, Math.round(lock.offsetTop))
          : Math.round(vvTop);
        const offsetTop = Math.min(lockTop, Math.round(vvTop) || lockTop);
        const fullH = Math.max(winH, refH);
        const height = Math.max(0, Math.round(fullH - offsetTop));
        if (height > 0) {
          return {
            height: `${height}px`,
            top: `${offsetTop}px`,
            bottom: 'auto',
          };
        }
      }
      if (lock?.active && lock.mode === 'keyboard-pending') {
        return {
          top: `${Math.max(0, Math.round(vvTop))}px`,
          height: `${Math.max(120, Math.floor(vvH))}px`,
          bottom: 'auto',
        };
      }
      if (this.vvHeight == null && vv == null) return {};
      // Keyboard closed: pin to the layout viewport so a 1–2px visualViewport
      // mismatch cannot flash wallpaper under the composer.
      if (kh < 80 && vvTop < 2) {
        return {
          top: '0px',
          bottom: '0px',
          height: 'auto',
        };
      }
      // Keyboard open: pin with explicit `top` + `height` (never `bottom` vs
      // layout viewport, which drifts below `vvH` when mobile browser toolbars
      // change layout height) so the composer always sits above the keyboard.
      return {
        top: `${Math.max(0, Math.round(vvTop))}px`,
        height: `${Math.max(120, Math.floor(vvH))}px`,
        bottom: 'auto',
      };
    },
    deleteUndoText() {
      const n = this.deleteUndo?.ids?.length || 0;
      if (n <= 1) return this.$t('messenger.chatDeleted');
      return this.$t('messenger.chatsDeleted', { count: n });
    },
    meId() {
      const u = this.userInfo;
      if (!u) return null;
      if (typeof u === 'object' && u.value != null && typeof u.value === 'object') return u.value.id ?? null;
      return u.id ?? null;
    },
    typingStatus() {
      const users = this.typingInActive || [];
      const c = this.activeConversation;
      const privateChat = !!c && c.type !== 'group' && c.type !== 'channel' && c.type !== 'saved';
      return formatTypingStatus(this.$t.bind(this), users, {
        privateChat,
        fallbackName: this.$t('messenger.user'),
      });
    },
    typingLabel() {
      return this.typingStatus?.label || null;
    },
    typingActivity() {
      return this.typingStatus?.activity || null;
    },
    profileBlocked() {
      if (!this.profileData?.id) return false;
      return this.contacts.some((ct) => Number(ct.contact_user?.id) === Number(this.profileData.id) && ct.is_blocked)
        || !!this.profileData?.is_blocked;
    },
    profileContact() {
      if (!this.profileData?.id || this.profileSavedOpen) return null;
      return this.contacts.find((ct) => ct.contact_user?.id === this.profileData.id) || null;
    },
    /** Conversation whose shared media should appear in the user/saved profile panel. */
    profileMediaConversationId() {
      if (this.profileSavedOpen) {
        return this.activeConversation?.type === 'saved' ? this.activeConversation.id : null;
      }
      const p = this.profileData;
      if (!p?.id) return null;
      const active = this.activeConversation;
      if (active && active.type !== 'group' && active.type !== 'channel' && active.type !== 'saved') {
        const partnerId = this.partnerIdOf(active);
        if (Number(partnerId) === Number(p.id)) return active.id;
      }
      const dm = (this.conversations || []).find((c) => (
        c.type !== 'group' && c.type !== 'channel' && c.type !== 'saved'
        && Number(this.partnerIdOf(c)) === Number(p.id)
      ));
      return dm?.id || null;
    },
    anySheetOpen() {
      return this.confirm.open
        || this.exitSheetOpen
        || this.deleteSheet.open
        || this.renameSheet.open
        || this.joinPreview?.open
        || this.wallpaperApply.open;
    },
    activePartner() {
      return conversationPartner(this.activeConversation, this.meId);
    },
    activeIsPrivate() {
      const c = this.activeConversation;
      if (!c) return false;
      return c.type !== 'group' && c.type !== 'channel' && c.type !== 'saved' && !!this.activePartner;
    },
    activeIsSaved() {
      return this.activeConversation?.type === 'saved';
    },
    activeIsCommunity() {
      const t = this.activeConversation?.type;
      return t === 'group' || t === 'channel';
    },
    activeChatKind() {
      if (this.activeIsSaved) return 'saved';
      if (this.activeConversation?.type === 'channel') return 'channel';
      if (this.activeConversation?.type === 'group') return 'group';
      return 'private';
    },
    canDeleteOthersInActive() {
      if (!this.activeIsCommunity) return false;
      const role = this.activeConversation?.my_role || this.activeConversation?.pivot?.role;
      return ['owner', 'admin', 'moderator'].includes(role);
    },
    activePartnerName() {
      const p = this.activePartner;
      if (!p) return '';
      const nick = (this.contacts || []).find((ct) => Number(ct.contact_user?.id) === Number(p.id))?.name;
      return peerDisplayName(p, nick);
    },
    /**
     * Identity of the open chat for the profile rail. Includes partner id so
     * draft→draft contact switches (same conversation id `"draft"`) still sync.
     */
    activeProfileSyncKey() {
      const c = this.activeConversation;
      if (!c?.id && c?.id !== 0) return '';
      const t = c.type || 'private';
      if (t === 'group' || t === 'channel' || t === 'saved') return `${t}:${c.id}`;
      const pid = this.partnerIdOf(c) || conversationPartner(c, this.meId)?.id || '';
      return `dm:${c.id}:${pid}`;
    },
  },
  watch: {
    'messengerStore.pendingCallLaunch': {
      immediate: true,
      handler(val) {
        if (val?.callUuid) {
          this.launchCallFromNotification(val.callUuid, val.action || 'show');
        }
      },
    },
    displayWallpaper: {
      immediate: true,
      handler(cfg) {
        warmWallpaperAssets(cfg);
      },
    },
    '$route.fullPath'() {
      if (!this.bootReady || this.syncingChatUrl) return;
      if (this.$route?.params?.code || this.getRouteTargetUsername()) {
        this.handleJoinRoute();
        return;
      }
      if (this.$route?.name === 'panel-messenger') {
        this.applyChatRoute();
      }
    },
    activeConversationId(id) {
      if (!this.bootReady) return;
      if (this.syncingChatUrl) return;
      // Keep the address bar in sync with the open chat (skip drafts / join flows).
      if (this.$route?.params?.code || this.getRouteTargetUsername()) return;
      this.syncChatUrl(id);
    },
    // Keep the open profile/group rail aligned with the chat being viewed.
    activeProfileSyncKey(key) {
      if (!this.profileOpen || !key) return;
      this.syncProfilePanelToConversation(this.activeConversation);
    },
    liveUserProfiles: {
      deep: true,
      handler(map) {
        const pid = Number(this.profileData?.id);
        if (!Number.isFinite(pid)) return;
        const patch = map?.[pid];
        if (!patch) return;
        this.profileData = { ...this.profileData, ...patch };
      },
    },
    fontSlots: {
      deep: true,
      immediate: true,
      handler(slots) {
        // Teleported menus (body) need CSS vars outside .messenger-shell.
        if (typeof document === 'undefined') return;
        const style = fontSlotStyle(slots);
        const root = document.documentElement;
        Object.keys(style).forEach((k) => {
          if (k.startsWith('--')) root.style.setProperty(k, style[k]);
        });
      },
    },
  },
  async created() {
    // Hold chat paint until auth + conversation list HTTP finish. Route sync
    // (deep-link select / join) must not block the sidebar first paint.
    this.bootReady = false;
    this.messengerStore.setSessionReady(false);
    this.syncFontsToDirection();

    try {
      await this.waitForAuthReady();
      // One orchestrated boot: settings + stream + conversations (+ unread via meta).
      // The socket must not hold the first paint — the header already shows connecting.
      await this.messengerStore.bootstrapSession();
      this.waitForStreamReady(2000);
      this.maybePeriodicContactSync();
    } catch (e) {
      console.warn('[messenger] initial session bootstrap failed', e);
      // Do not leave SPA navigation stuck on loading/connecting on transient errors.
      setTimeout(() => {
        if (!this.messengerStore.conversations?.length) {
          this.messengerStore.bootstrapSession().catch(() => {});
        } else {
          this.messengerStore.startStream({ force: true }).catch(() => {});
        }
      }, 600);
    } finally {
      this.bootReady = true;
      this.messengerStore.setSessionReady(true);
    }

    // Deep-link / join after first paint — chat skeleton covers the interim.
    this.handleJoinRoute()
      .then(() => this.applyChatRoute())
      .catch((e) => console.warn('[messenger] route sync failed', e));
  },
  mounted() {
    this.$refs.shell?.focus?.();
    warmWallpaperAssets(this.wallpaper);
    this.appLocked = isAppLocked();
    this.unsubAppLock = subscribeAppLock((snap) => {
      this.appLocked = !!snap.locked;
    });
    window.addEventListener('beforeunload', this.onBeforeUnload);
    window.addEventListener('pagehide', this.onBeforeUnload);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('focus', this.onWindowFocus);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    document.addEventListener('mousemove', this.onResizeMove);
    document.addEventListener('mouseup', this.stopResize);
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    this.onViewportResize();
    window.addEventListener('resize', this.onViewportResize);
    window.addEventListener('focusin', this.onShellFocusViewportSync, true);
    window.addEventListener('pageshow', this.onViewportResizeWithSettle);
    window.addEventListener('focus', this.onViewportResizeWithSettle);
    document.addEventListener('visibilitychange', this.onVisibilityViewportSync);
    if (vv) {
      vv.addEventListener('resize', this.onViewportResize);
      vv.addEventListener('scroll', this.onViewportResize);
    }
    // Block page refresh (F5 / Ctrl+R / Cmd+R) and pull-to-refresh.
    window.addEventListener('keydown', this.onGlobalKeydown, true);
    document.documentElement.classList.add('messenger-no-refresh');
    document.body.classList.add('messenger-no-refresh');
    // Trap the browser/mobile back button so it steps one logical level back
    // (overlay → keyboard → panel → chat → list → exit confirm).
    this._navHistory = createNavigationHistory({
      isLocked: () => this.appLocked || this.accessBlocked,
      isAtRoot: () => this.isAtListRoot(),
      onBack: () => this.handleMessengerBack(),
      onRootBack: () => this.openExitConfirm(),
    });
    this._navHistory.arm();
    // Notifications click-to-open kept for legacy; browser OS toasts are disabled.
    window.addEventListener('messenger:open-conversation', this.onOpenConversationEvent);
    // Block pinch / double-tap / ctrl-wheel zoom while the messenger is open.
    this.disableZoom();
    this.bindDesktopLayoutMq();
    document.documentElement.addEventListener('onChangeLanguage', this.syncFontsToDirection);
    document.documentElement.addEventListener('onChangeTheme', this.onThemeChanged);
    window.addEventListener('messenger-appearance-change', this.onThemeChanged);
    if (this.$route?.query?.call_uuid) {
      this.launchCallFromNotification(
        String(this.$route.query.call_uuid),
        String(this.$route.query.call_action || 'show')
      );
    }
  },
  beforeUnmount() {
    this._isUnmounted = true;
    this.bootReady = false;
    this.messengerStore.setSessionReady(false);
    stopMediaPlayer();
    this.unbindDesktopLayoutMq();
    this.clearForwardToastTimers();
    this.dismissExitBlockedNotice();
    window.removeEventListener('beforeunload', this.onBeforeUnload);
    window.removeEventListener('pagehide', this.onBeforeUnload);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('focus', this.onWindowFocus);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('mousemove', this.onResizeMove);
    document.removeEventListener('mouseup', this.stopResize);
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    window.removeEventListener('resize', this.onViewportResize);
    window.removeEventListener('focusin', this.onShellFocusViewportSync, true);
    window.removeEventListener('pageshow', this.onViewportResizeWithSettle);
    window.removeEventListener('focus', this.onViewportResizeWithSettle);
    document.removeEventListener('visibilitychange', this.onVisibilityViewportSync);
    this.clearViewportSettleTimers();
    if (vv) {
      vv.removeEventListener('resize', this.onViewportResize);
      vv.removeEventListener('scroll', this.onViewportResize);
    }
    window.removeEventListener('keydown', this.onGlobalKeydown, true);
    document.documentElement.removeEventListener('onChangeTheme', this.onThemeChanged);
    window.removeEventListener('messenger-appearance-change', this.onThemeChanged);
    document.documentElement.classList.remove('messenger-no-refresh');
    document.body.classList.remove('messenger-no-refresh');
    if (this._navHistory) {
      this._navHistory.disarm();
      this._navHistory = null;
    }
    window.removeEventListener('messenger:open-conversation', this.onOpenConversationEvent);
    document.documentElement.removeEventListener('onChangeLanguage', this.syncFontsToDirection);
    if (typeof this.unsubAppLock === 'function') this.unsubAppLock();
    this.restoreZoom();
    this.commitPendingDeleteUndo();
    if (this._unregisterChatPreviewOverlay) {
      this._unregisterChatPreviewOverlay();
      this._unregisterChatPreviewOverlay = null;
    }
    this.messengerStore.stopStream();
  },
  methods: {
    syncFontsToDirection() {
      const dir = typeof document !== 'undefined' ? document.documentElement.dir : undefined;
      this.messengerStore.applyFontDirection(dir);
    },
    maybePeriodicContactSync() {
      if (!shouldPeriodicSync()) return;
      const cached = contactsFromCache();
      if (cached.length) {
        this.messengerStore.syncContactsAction(cached).catch(() => {});
      } else {
        this.messengerStore.refreshContactSyncAction().catch(() => {});
      }
    },
    bindDesktopLayoutMq() {
      if (typeof window === 'undefined' || !window.matchMedia) return;
      this._desktopLayoutMq = window.matchMedia('(min-width: 1024px)');
      this._onDesktopLayoutMq = () => {
        this.isDesktopLayout = !!this._desktopLayoutMq.matches;
      };
      this._onDesktopLayoutMq();
      if (this._desktopLayoutMq.addEventListener) {
        this._desktopLayoutMq.addEventListener('change', this._onDesktopLayoutMq);
      } else if (this._desktopLayoutMq.addListener) {
        this._desktopLayoutMq.addListener(this._onDesktopLayoutMq);
      }
    },
    unbindDesktopLayoutMq() {
      if (!this._desktopLayoutMq || !this._onDesktopLayoutMq) return;
      if (this._desktopLayoutMq.removeEventListener) {
        this._desktopLayoutMq.removeEventListener('change', this._onDesktopLayoutMq);
      } else if (this._desktopLayoutMq.removeListener) {
        this._desktopLayoutMq.removeListener(this._onDesktopLayoutMq);
      }
      this._desktopLayoutMq = null;
      this._onDesktopLayoutMq = null;
    },
    ...mapActions(useMessengerStore, [
      'fetchConversations',
      'fetchContacts',
      'selectConversation',
      'openSavedMessages',
      'sendMessageAction',
      'sendMediaAction',
      'editMessageAction',
      'editMessageMediaAction',
      'deleteMessageAction',
      'startChatWithUser',
      'forwardMessagesAction',
      'fetchSettings',
      'fetchUnreadCount',
      'deleteConversationAction',
      'clearConversationAction',
      'muteConversationAction',
      'markConversationReadAction',
      'addContactAction',
      'updateContactAction',
      'deleteContactAction',
      'sendTypingAction',
      'fetchMessages',
      'loadMoreConversations',
      'startStream',
      'blockUserAction',
      'unblockUserAction',
      'presenceVisibility',
      'retryFailedMessage',
      'deleteFailedMessage',
      'cancelMediaUpload',
      'applyConversationWallpaper',
      'setCallMinimized',
      'clearActiveCall',
    ]),

    /** Resolve once auth has a real user id (router gate alone can race session restore). */
    async waitForAuthReady(timeoutMs = 5000) {
      const started = Date.now();
      while (Date.now() - started < timeoutMs) {
        const status = this.authStore?.status || {};
        const loggedIn = !!status.loggedIn;
        const user = status.userInfo?.value || status.userInfo;
        const userId = user?.id ?? null;
        if (loggedIn && userId) return true;
        // Wait until auth restore has actually settled before bailing out as logged out.
        if (status.ready && !loggedIn && Date.now() - started > 150) return false;
        await new Promise((r) => setTimeout(r, 30));
      }
      const status = this.authStore?.status || {};
      const user = status.userInfo?.value || status.userInfo;
      return !!(status.loggedIn && user?.id);
    },

    /**
     * Soft-wait for Echo/Pusher to leave "connecting" so the first paint is not
     * mid-socket. Times out so offline / slow networks never block the UI.
     */
    async waitForStreamReady(timeoutMs = 2000) {
      if (!this.networkOnline) return;
      if (this.connectionState === 'connected' || this.connectionState === 'unavailable') return;
      const started = Date.now();
      while (Date.now() - started < timeoutMs) {
        if (this.connectionState === 'connected' || this.connectionState === 'unavailable') return;
        await new Promise((r) => setTimeout(r, 40));
      }
    },

    async onOpenWallpaper() {
      const c = this.activeConversation;
      if (!c?.id || c.id === 'draft') return;
      const partner = (c.type === 'private') ? this.activePartnerName : '';
      let initial = null;
      try {
        initial = await this.messengerStore.fetchConversationWallpaper(c.id);
      } catch (e) { /* fall back to global */ }
      // Do NOT mutate the global default — chat editing uses a local draft.
      this.wallpaperLiveDraft = null;
      this.wallpaperPanel = {
        open: true,
        conversationId: c.id,
        partnerName: partner || '',
        initialConfig: initial || this.messengerStore.wallpaper,
      };
    },

    onWallpaperDraftChange(cfg) {
      if (!this.wallpaperPanel.open) return;
      this.wallpaperLiveDraft = cfg || null;
    },

    closeWallpaperPanel() {
      this.wallpaperPanel = {
        open: false,
        conversationId: null,
        partnerName: '',
        initialConfig: null,
      };
      this.wallpaperLiveDraft = null;
      this.focusActiveComposer();
    },

    onCloseProfilePanels() {
      this.groupInfoOpen = false;
      this.profileOpen = false;
      this.profileSavedOpen = false;
      this.profileReturnToGroupInfo = false;
      this.emojiSidebarOpen = false;
      this.removeSurfaceFromOrder('profile');
      this.removeSurfaceFromOrder('emojiSidebar');
      this.focusActiveComposer();
    },

    onEmojiSidebarChange({ open, mode } = {}) {
      if (open) {
        // Swap into the same right rail; close profile content.
        this.profileOpen = false;
        this.groupInfoOpen = false;
        this.profileSavedOpen = false;
        this.profileReturnToGroupInfo = false;
        this.removeSurfaceFromOrder('profile');
        if (mode && ['emoji', 'gif', 'stickers'].includes(mode)) {
          this.emojiSidebarMode = mode;
        }
        this.emojiSidebarOpen = true;
        this.markSurfaceActive('emojiSidebar');
        return;
      }
      this.emojiSidebarOpen = false;
      this.removeSurfaceFromOrder('emojiSidebar');
    },
    onEmojiSidebarModeChange(mode) {
      if (!['emoji', 'gif', 'stickers'].includes(mode)) return;
      this.emojiSidebarMode = mode;
      this.$refs.chatArea?.onEmojiPanelModeChange?.(mode);
    },
    onEmojiSidebarSelect(emoji) {
      this.$refs.chatArea?.onEmojiSelect?.(emoji);
    },
    onEmojiSidebarBackspace() {
      this.$refs.chatArea?.onEmojiBackspace?.();
    },
    onEmojiSidebarSendGif(payload) {
      this.$refs.chatArea?.onSendGifFromPanel?.(payload);
    },
    onEmojiSidebarSendSticker(payload) {
      this.$refs.chatArea?.onSendStickerFromPanel?.(payload);
    },
    onEmojiSidebarComposeStickers(payload) {
      this.$refs.chatArea?.openStickerComposer?.(payload);
    },
    onEmojiSidebarEditSticker(sticker) {
      this.$refs.chatArea?.openStickerEditor?.(sticker);
    },
    onSidebarStickerPacksChanged(payload) {
      const picker = this.$refs.emojiSidebarPicker;
      if (!picker || typeof picker.refreshStickerPacks !== 'function') return;
      picker.refreshStickerPacks({ sync: false });
      if (payload?.packId) {
        picker.packViewId = payload.packId;
        picker.activePackId = payload.packId;
      }
      setTimeout(() => {
        if (typeof picker.syncRemotePacks === 'function') picker.syncRemotePacks();
      }, 800);
    },

    focusActiveComposer() {
      this.$nextTick(() => {
        this.$refs.chatArea?.focusInput?.(false);
      });
    },

    wallpaperCanShareCommunity() {
      const type = this.activeConversation?.type;
      if (type !== 'group' && type !== 'channel') return false;
      const role = String(this.activeConversation?.my_role || this.activeConversation?.pivot?.role || '');
      return ['owner', 'admin', 'moderator'].includes(role);
    },

    onWallpaperApplyRequest({ config, partnerName, cleared = false } = {}) {
      const cid = this.wallpaperPanel.conversationId || this.activeConversationId;
      if (!cid || cid === 'draft') return;
      const isPrivate = this.activeConversation?.type === 'private';
      const canShareCommunity = this.wallpaperCanShareCommunity();

      // "Use my default" — staff clear shared wallpaper for everyone (badge); others only self.
      if (cleared || config == null) {
        const forBoth = !isPrivate && canShareCommunity;
        this.messengerStore.clearConversationWallpaper({ conversationId: cid, forBoth })
          .catch(() => {})
          .finally(() => { this.closeWallpaperPanel(); });
        return;
      }
      if (!isPrivate) {
        this.applyConversationWallpaper({
          conversationId: cid,
          config,
          forBoth: canShareCommunity,
        }).then(() => { this.closeWallpaperPanel(); }).catch(() => {});
        return;
      }
      this.wallpaperApply = {
        open: true,
        config,
        conversationId: cid,
        partnerName: partnerName || this.wallpaperPanel.partnerName || '',
      };
    },

    async onWallpaperApplyConfirm(forBoth) {
      const { config, conversationId } = this.wallpaperApply;
      this.wallpaperApply.open = false;
      if (!conversationId) return;
      try {
        await this.applyConversationWallpaper({
          conversationId,
          config,
          forBoth: !!forBoth,
        });
        this.closeWallpaperPanel();
      } catch (e) {
        const msg = e?.response?.data?.message || this.$t('messenger.inviteInvalidOrExpired');
        this.onMessengerActionError(msg);
      }
    },

    onRetryMessage(message) {
      if (!message || !this.activeConversationId) return;
      // Failure is shown inline on the bubble (red ! + retry), no toast.
      this.retryFailedMessage({ conversationId: this.activeConversationId, message }).catch(() => {});
    },

    onDeleteFailedMessage(message) {
      if (!message?.client_id || !this.activeConversationId) return;
      this.deleteFailedMessage({ conversationId: this.activeConversationId, clientId: message.client_id });
    },

    onCancelUpload(message) {
      if ((!message?.client_id && !message?.id) || !this.activeConversationId) return;
      this.cancelMediaUpload({
        conversationId: this.activeConversationId,
        clientId: message.client_id || null,
        messageId: message.id || null,
      });
    },

    onBeforeUnload() {
      presenceOfflineBeacon({ force: true });
    },

    onWindowBlur() {
      this.presenceVisibility(true);
    },

    onWindowFocus() {
      this.presenceVisibility(!!document.hidden);
    },

    onVisibilityChange() {
      this.presenceVisibility(document.hidden);
      onAppLockVisibilityChange(document.hidden);
      this.appLocked = isAppLocked();
      if (!document.hidden && this.activeConversationId && this.activeConversationId !== 'draft') {
        if (this.messengerStore.activeAtBottom && !this.$refs.chatArea?.showNewBadge) {
          this.messengerStore.markConversationReadIfViewing?.(this.activeConversationId);
        }
      }
    },

    onAppUnlocked() {
      this.appLocked = false;
    },
    onThemeChanged() {
      this.wallpaperAssetTick += 1;
    },

    clearViewportSettleTimers() {
      if (Array.isArray(this._vpSettleTimers)) {
        this._vpSettleTimers.forEach((id) => clearTimeout(id));
        this._vpSettleTimers = [];
      }
    },
    onViewportResizeWithSettle() {
      if (typeof window === 'undefined' || window.innerWidth >= 1024) return;
      this.clearViewportSettleTimers();
      this.onViewportResize();
      this._vpSettleTimers = [
        setTimeout(() => this.onViewportResize(), 60),
        setTimeout(() => this.onViewportResize(), 180),
        setTimeout(() => this.onViewportResize(), 380),
        setTimeout(() => this.onViewportResize(), 650),
        setTimeout(() => this.onViewportResize(), 1000),
      ];
    },
    onVisibilityViewportSync() {
      if (typeof document === 'undefined' || typeof window === 'undefined') return;
      if (window.innerWidth >= 1024) return;
      if (document.visibilityState === 'hidden') {
        const ae = document.activeElement;
        if (ae && ae.matches?.('textarea, input, [contenteditable="true"]') && this.$refs.shell?.contains?.(ae)) {
          try { ae.blur(); } catch (e) { /* noop */ }
        }
        return;
      }
      if (document.visibilityState === 'visible') {
        this.onViewportResizeWithSettle();
      }
    },
    onShellFocusViewportSync(e) {
      if (typeof window === 'undefined' || window.innerWidth >= 1024) return;
      if (!e?.target?.matches?.('textarea, input, [contenteditable="true"]')) return;
      this.clearViewportSettleTimers();
      this.onViewportResize();
      this._vpSettleTimers = [
        setTimeout(() => this.onViewportResize(), 120),
        setTimeout(() => this.onViewportResize(), 300),
      ];
    },
    onViewportResize() {
      if (typeof window === 'undefined') return;
      const prevW = this.winWidth;
      this.winWidth = window.innerWidth;
      this.winHeight = window.innerHeight;
      const vv = window.visualViewport;
      const nextVvH = vv ? Math.round(vv.height) : Math.round(window.innerHeight);
      if (prevW && Math.abs(this.winWidth - prevW) > 40) {
        // Orientation changed: reset baseline height.
        this.baseVpHeight = Math.max(this.winHeight, nextVvH);
      } else {
        this.baseVpHeight = Math.max(this.baseVpHeight || 0, this.winHeight, nextVvH);
      }
      if (vv) {
        this.vvHeight = nextVvH;
        this.vvOffsetTop = Math.round(vv.offsetTop || 0);
      } else {
        this.vvHeight = Math.round(window.innerHeight);
        this.vvOffsetTop = 0;
      }
      this.$refs.chatArea?.onVisualViewportChange?.();
    },

    onAccessoryChange(payload) {
      this.accessoryLock = payload?.active ? payload : null;
    },

    // Swallow refresh shortcuts so the chat session is never reloaded.
    onGlobalKeydown(e) {
      const key = (e.key || '').toLowerCase();
      const isReload = key === 'f5'
        || ((e.ctrlKey || e.metaKey) && key === 'r');
      if (isReload) {
        e.preventDefault();
        e.stopPropagation();
      }
    },

    /** Block custom menus on chrome, but keep native OS/browser menus on text fields. */
    onShellContextMenu(e) {
      const t = e?.target;
      if (t && typeof t.closest === 'function') {
        if (t.closest('textarea, input, [contenteditable="true"]')) return;
      }
      if (e?.preventDefault) e.preventDefault();
    },

    markSurfaceActive(surface) {
      if (!surface) return;
      this.panelOrder = [...this.panelOrder.filter((s) => s !== surface), surface];
    },
    removeSurfaceFromOrder(surface) {
      if (!surface) return;
      if (this.panelOrder.includes(surface)) {
        this.panelOrder = this.panelOrder.filter((s) => s !== surface);
      }
    },
    onSidebarPanelChange(nextPanel) {
      this.sidebarPanelName = nextPanel || 'list';
      if (this.sidebarPanelName !== 'list') {
        this.markSurfaceActive('sidebar');
      } else {
        this.removeSurfaceFromOrder('sidebar');
      }
    },
    requestBack() {
      if (this.appLocked || this.accessBlocked) return true;
      if (this._navHistory && typeof this._navHistory.stepBack === 'function') {
        return this._navHistory.stepBack();
      }
      if (this.handleMessengerBack()) return true;
      if (this.isAtListRoot()) {
        this.openExitConfirm();
        return true;
      }
      return false;
    },
    closeProfileLayerOneStep() {
      if (!this.profileOpen) return false;
      const panel = this.groupInfoOpen ? this.$refs.groupInfoPanel : this.$refs.profilePanel;
      if (panel && typeof panel.handleBack === 'function' && panel.handleBack()) return true;
      if (!this.groupInfoOpen && this.profileReturnToGroupInfo && this.activeIsCommunity && this.activeConversation) {
        this.profileReturnToGroupInfo = false;
        this.onOpenProfile(this.activeConversation);
        return true;
      }
      this.profileOpen = false;
      this.groupInfoOpen = false;
      this.profileSavedOpen = false;
      this.profileReturnToGroupInfo = false;
      this.removeSurfaceFromOrder('profile');
      this.focusActiveComposer();
      return true;
    },
    // The messenger's true root: the conversation list with nothing layered on
    // top of it. Used to decide when the back button should offer "Exit messenger?".
    isAtListRoot() {
      if (this.anySheetOpen || this.playlistSheet.open || this.wallpaperPanel.open) return false;
      if (this.e2eRecovery?.prompt && !this.appLocked && !this.accessBlocked) return false;
      if (this.activeCall && !this.callMinimized) return false;
      if (this.profileOpen) return false;
      if (this.emojiSidebarOpen) return false;
      if (this.activeConversationId) return false;
      if (this.messengerStore.selectionMode) return false;
      const chat = this.$refs.chatArea;
      if (chat && typeof chat.hasOverlay === 'function' && chat.hasOverlay()) return false;
      const sb = this.$refs.sidebar;
      if (sb && typeof sb.isAtListRoot === 'function' && !sb.isAtListRoot()) return false;
      if (isKeyboardOpen()) return false;
      return true;
    },

    profilePanelHasOverlay() {
      const panel = this.groupInfoOpen ? this.$refs.groupInfoPanel : this.$refs.profilePanel;
      return panel && typeof panel.hasOverlay === 'function' && panel.hasOverlay();
    },

    /** Telegram-style exit confirmation — never leave on the first root back press. */
    openExitConfirm() {
      if (this.exitSheetOpen) return;
      this.dismissExitBlockedNotice();
      this.exitSheetOpen = true;
    },
    onExitSheetConfirm() {
      this.exitSheetOpen = false;
      this.exit({ fromRootBack: true });
    },
    showExitBlockedNotice() {
      this.dismissExitBlockedNotice();
      this.exitBlockedNotice = {
        visible: true,
        timer: setTimeout(() => {
          this.dismissExitBlockedNotice();
        }, 7000),
      };
    },
    dismissExitBlockedNotice() {
      if (this.exitBlockedNotice?.timer) {
        clearTimeout(this.exitBlockedNotice.timer);
      }
      this.exitBlockedNotice = { visible: false, timer: null };
    },
    exitToSiteHome() {
      this.dismissExitBlockedNotice();
      this.exit({ fromRootBack: false, forceHome: true });
    },

    // Returns true if a navigation level was popped (stay in messenger),
    // false when nothing was left to close (at list root).
    handleMessengerBack() {
      if (this.appLocked && this.activeCall && !this.callMinimized) {
        const co = this.$refs.callOverlay;
        if (co && typeof co.handleBack === 'function' && co.handleBack()) return true;
        this.setCallMinimized(true);
        return true;
      }
      if (this.appLocked || this.accessBlocked) return true;

      const closeActiveConfirmOrSheet = () => {
        const top = getTopOverlay();
        if (top || this.anySheetOpen) {
          if (top && typeof top.close === 'function') {
            return closeTopOverlay();
          }
          this.confirm.open = false;
          this.exitSheetOpen = false;
          this.deleteSheet.open = false;
          this.renameSheet.open = false;
          this.joinPreview.open = false;
          this.wallpaperApply.open = false;
          this.focusActiveComposer();
          return true;
        }
        return false;
      };

      const closeSidebarDropdowns = () => {
        const sb = this.$refs.sidebar;
        if (!sb) return false;
        if (sb.headerMenuOpen) { sb.headerMenuOpen = false; return true; }
        if (sb.accountMenuOpen) { sb.accountMenuOpen = false; return true; }
        if (sb.convMenu?.visible) { sb.convMenu.visible = false; return true; }
        if (sb.entityMenu?.visible) { sb.entityMenu.visible = false; return true; }
        return false;
      };

      const dismissActiveKeyboard = () => {
        if (!isKeyboardOpen()) return false;
        if (this.$refs.chatArea && typeof this.$refs.chatArea.dismissSoftKeyboard === 'function') {
          this.$refs.chatArea.dismissSoftKeyboard();
          return true;
        }
        return dismissKeyboard();
      };

      return runBackPriority([
        // 1) Highest: registered modal/confirm/exit sheet or local sheets.
        closeActiveConfirmOrSheet,
        // 2) Full-viewport playlist / wallpaper / expanded call overlays.
        () => {
          if (!this.playlistSheet.open) return false;
          this.playlistSheet.open = false;
          return true;
        },
        () => {
          if (!this.wallpaperPanel.open) return false;
          this.closeWallpaperPanel();
          return true;
        },
        () => {
          const co = this.$refs.callOverlay;
          if (co && typeof co.handleBack === 'function' && co.handleBack()) return true;
          if (this.activeCall && !this.callMinimized) {
            this.setCallMinimized(true);
            return true;
          }
          return false;
        },
        // 3) Mobile vs Desktop column-aware navigation.
        () => {
          if (this.isDesktopLayout) return false;
          // On mobile only one column is visible at a time; never close hidden columns underneath.
          if (this.emojiSidebarOpen) {
            this.emojiSidebarOpen = false;
            this.removeSurfaceFromOrder('emojiSidebar');
            this.focusActiveComposer();
            return true;
          }
          if (this.profileOpen) {
            return this.closeProfileLayerOneStep();
          }
          if (this.paintConversation) {
            if (this.$refs.chatArea?.handleBack?.()) return true;
            if (dismissActiveKeyboard()) return true;
            if (this.messengerStore.selectionMode) {
              this.messengerStore.clearSelection();
              return true;
            }
            if (this.activeConversationId) {
              this.backToList();
              return true;
            }
          }
          if (this.$refs.sidebar?.handleBack?.()) return true;
          if (dismissActiveKeyboard()) return true;
          return false;
        },
        // Desktop path: chat overlays -> keyboard -> sidebar popups -> selection -> MRU side panel -> open chat.
        () => !!(this.isDesktopLayout && this.$refs.chatArea?.handleBack?.()),
        dismissActiveKeyboard,
        closeSidebarDropdowns,
        () => {
          if (!this.messengerStore.selectionMode) return false;
          this.messengerStore.clearSelection();
          return true;
        },
        () => {
          const order = [...this.panelOrder].reverse();
          for (const key of ['sidebar', 'emojiSidebar', 'profile']) {
            if (!order.includes(key)) order.push(key);
          }
          for (const surface of order) {
            if (surface === 'emojiSidebar' && this.emojiSidebarOpen) {
              this.emojiSidebarOpen = false;
              this.removeSurfaceFromOrder('emojiSidebar');
              this.focusActiveComposer();
              return true;
            }
            if (surface === 'profile' && this.profileOpen) {
              return this.closeProfileLayerOneStep();
            }
            if (surface === 'sidebar' && this.$refs.sidebar?.handleBack?.()) {
              return true;
            }
          }
          return false;
        },
        () => {
          if (!this.activeConversationId) return false;
          this.backToList();
          return true;
        },
      ]);
    },

    startResize(which, e) {
      const startW = which === 'sidebar' && this.isSidebarCompact ? 74 : this.panelWidths[which];
      this.resizing = { which, startX: e.clientX, startW };
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    },
    onResizeMove(e) {
      if (!this.resizing) return;
      const rtl = document.documentElement.dir === 'rtl';
      const dx = e.clientX - this.resizing.startX;
      const delta = rtl ? -dx : dx;
      let next = this.resizing.startW + (this.resizing.which === 'sidebar' ? delta : -delta);
      if (this.resizing.which === 'sidebar') {
        if (this.panelWidths.sidebarCollapsed) {
          if (next > 145) {
            this.panelWidths.sidebarCollapsed = false;
            this.panelWidths.sidebar = Math.min(520, Math.max(300, next));
            this.resizing.startX = e.clientX;
            this.resizing.startW = this.panelWidths.sidebar;
          }
        } else if (next < 200) {
          this.panelWidths.sidebarCollapsed = true;
          this.resizing.startX = e.clientX;
          this.resizing.startW = 74;
        } else {
          this.panelWidths.sidebar = Math.min(520, Math.max(300, next));
        }
      } else {
        next = Math.min(480, Math.max(280, next));
        this.panelWidths.profile = next;
      }
    },
    stopResize() {
      if (!this.resizing) return;
      try {
        localStorage.setItem(PANEL_WIDTHS_KEY, JSON.stringify(this.panelWidths));
      } catch (e) {
        const msg = e?.response?.data?.message || this.$t('messenger.inviteInvalidOrExpired');
        this.onMessengerActionError(msg);
      }
      this.resizing = null;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    },

    onKeydown(e) {
      if (e.key !== 'Escape') return;
      if (this.appLocked || this.accessBlocked) return;
      // Avoid intercepting Esc inside an open sheet only if the sheet handles it itself;
      // ExitMessengerSheet handles Esc, and requestBack() guarantees uniform 1-level pop.
      if (this.exitSheetOpen) {
        this.exitSheetOpen = false;
        this.focusActiveComposer();
        return;
      }
      e.preventDefault();
      this.requestBack();
    },

    async onSelectConversation(conv, opts) {
      this.chatExplicitlyClosed = false;
      // Conversation rows can receive repeated pointer/click events while the
      // async history request is still in flight. Serialize normal selections
      // so the legacy store cannot start overlapping fetch/subscribe cycles.
      if (!conv?.id) return;
      const keepPending = !!(opts && typeof opts === 'object' && opts.keepPendingForward);
      if (!keepPending && this._selectingConversationId === conv.id) return;
      if (!keepPending) this._selectingConversationId = conv.id;

      // Switching chats cancels an unfinished forward compose — unless we are
      // opening the target chat for an in-progress forward pick.
      if (!keepPending) {
        this.messengerStore.clearPendingForward();
      }
      this.messengerStore.clearDraftConversation();

      // Always arm the chat shell immediately. History/pins/wallpaper must never
      // gate the first paint (Telegram-style instant open).
      try {
        await this.selectConversation(conv.id);
        if (this.profileOpen) {
          this.syncProfilePanelToConversation(conv).catch(() => {});
        }
      } catch (error) {
        // Keep the messenger shell mounted when a conversation API call fails.
        // The store may reject on a transient 401/network error; that must not
        // bubble into Vue and tear down the page.
        console.error('[messenger] conversation selection failed', error);
      } finally {
        if (this._selectingConversationId === conv.id) {
          this._selectingConversationId = null;
        }
      }
    },

    async onOpenSearchMessage({ conversation, messageId } = {}) {
      if (!conversation?.id || messageId == null) return;
      const existing = this.conversations.find((c) => Number(c.id) === Number(conversation.id));
      await this.onSelectConversation(existing || conversation);
      await this.$nextTick();
      await this.onRevealMessage({ id: Number(messageId), duration: 5000 });
    },

    async syncProfilePanelToConversation(conv) {
      if (!this.profileOpen) return;
      // Prefer the store-backed active chat (draft partner, overlay, enriched row).
      const active = this.activeConversation;
      let resolved = conv || active;
      if (active && conv?.id != null) {
        const same = String(active.id) === String(conv.id)
          || (Number(active.id) === Number(conv.id) && Number.isFinite(Number(conv.id)));
        if (same) resolved = active;
      } else if (!resolved) {
        resolved = active;
      }
      if (!resolved) return;

      if (resolved.type === 'group' || resolved.type === 'channel') {
        this.groupInfoOpen = true;
        this.profileSavedOpen = false;
        this.profileData = null;
        return;
      }
      if (resolved.type === 'saved') {
        this.groupInfoOpen = false;
        this.profileSavedOpen = true;
        this.profileData = null;
        return;
      }
      this.groupInfoOpen = false;
      this.profileSavedOpen = false;

      const partner = conversationPartner(resolved, this.meId)
        || resolved.partner
        || (resolved.users || []).find((u) => Number(u.id) !== Number(this.meId));
      const partnerId = partner?.id ?? this.partnerIdOf(resolved);
      if (!partnerId) {
        // Never keep the previous peer visible when the new chat has no partner yet.
        this.profileData = null;
        return;
      }
      if (Number(this.profileData?.id) === Number(partnerId) && !this.profileSavedOpen) return;

      this.profileData = partner || { id: partnerId };
      const gen = (this.profileSyncGen += 1);
      this.profileLoading = true;
      try {
        const fresh = await getUserProfile(partnerId);
        if (gen !== this.profileSyncGen || !this.profileOpen) return;
        this.profileData = fresh;
      } catch (e) { /* keep brief data */ }
      finally {
        if (gen === this.profileSyncGen) this.profileLoading = false;
      }
    },

    partnerIdOf(c) {
      if (!c) return null;
      if (c.partner) return c.partner.id;
      const u = (c.users || []).find((x) => x.id !== this.meId);
      return u ? u.id : null;
    },

    // `payload` is a single string, an array of chunks when a long message
    // was split (Telegram-style), or a rich object `{ body, type, meta }`
    // (e.g. location). Chunks are sent sequentially to keep order.
    async onSend(payload) {
      const items = this.normalizeSendPayload(payload);
      if (!items.length) return;
      const conversationId = this.activeConversationId;
      if (!conversationId) return;
      // Draft or existing: paint bubbles immediately. Store promotes draft→real
      // in the background (Telegram-style — never block the composer on create).
      this.sendBodiesSequentially(conversationId, items).catch(() => {});
    },

    async onSendMedia(payload) {
      if (!payload?.type) return;
      const hasFile = !!payload.file;
      const hasMediaId = payload.mediaId != null && payload.mediaId !== '';
      if (!hasFile && !hasMediaId) return;
      const conversationId = this.activeConversationId;
      if (!conversationId) return;
      this.sendMediaAction({
        conversationId,
        file: payload.file || null,
        mediaId: hasMediaId ? payload.mediaId : null,
        type: payload.type,
        caption: payload.caption || '',
        duration: payload.duration,
        width: payload.width,
        height: payload.height,
        localUrl: payload.localUrl || null,
        coverFile: payload.coverFile || null,
        localCover: payload.localCover || null,
        silent: !!payload.silent,
        animation: !!payload.animation,
        albumId: payload.albumId || null,
        albumIndex: payload.albumIndex != null ? payload.albumIndex : null,
        albumCount: payload.albumCount != null ? payload.albumCount : null,
        sticker: !!payload.sticker,
        stickerId: payload.stickerId || null,
        stickerPackId: payload.stickerPackId || null,
        stickerEmoji: payload.stickerEmoji || null,
        stickerKind: payload.stickerKind || null,
      }).catch(() => {});
    },

    normalizeSendPayload(payload) {
      if (payload == null) return [];
      if (Array.isArray(payload)) {
        return payload.map((p) => this.normalizeSendPayload(p)).flat();
      }
      if (typeof payload === 'object' && payload.body != null) {
        return [{
          body: payload.body,
          type: payload.type || 'text',
          meta: payload.meta || null,
        }];
      }
      return [{ body: String(payload), type: 'text', meta: null }];
    },

    sendBodiesSequentially(conversationId, items) {
      // The store keeps a per-conversation send queue, so enqueueing each body
      // in order is enough — ordering is guaranteed and one failed chunk won't
      // abort the rest (each failed bubble stays retriable).
      let last = Promise.resolve();
      items.forEach((item) => {
        last = this.sendMessageAction({
          conversationId,
          body: item.body,
          type: item.type || 'text',
          meta: item.meta || null,
        });
      });
      return last;
    },

    async onEdit({ messageId, body, noLinkPreview = null }) {
      try {
        await this.editMessageAction({
          conversationId: this.activeConversationId,
          messageId,
          body,
          noLinkPreview,
        });
      } catch (e) {
        const msg = e?.response?.data?.message || this.$t('messenger.inviteInvalidOrExpired');
        this.onMessengerActionError(msg);
      }
    },

    async onEditMedia(payload) {
      if (!payload?.messageId || !payload?.file || !payload?.type) return;
      try {
        await this.editMessageMediaAction({
          conversationId: this.activeConversationId,
          ...payload,
        });
      } catch (e) {
        const msg = e?.response?.data?.message || this.$t('messenger.inviteInvalidOrExpired');
        this.onMessengerActionError(msg);
      }
    },

    // -------- Confirm / action sheet plumbing --------
    openDeleteSheet(partial) {
      // Defer past the context-menu ghost click (same pattern as pin confirm).
      openAfterPointerSettled(() => {
        this.deleteSheet = {
          count: 1,
          kind: null,
          payload: null,
          partner: '',
          isAlbum: false,
          canDeleteForEveryone: false,
          chatKind: 'private',
          ...partial,
          open: true,
        };
      });
    },

    openConfirmSheet(partial) {
      openAfterPointerSettled(() => {
        this.confirm = {
          title: '',
          message: '',
          actions: [],
          kind: null,
          payload: null,
          ...partial,
          open: true,
        };
      });
    },

    onRequestDeleteMessage(message) {
      const mine = Number(message.user_id) === Number(this.meId);
      const chatKind = this.activeChatKind;
      let canDeleteForEveryone = false;
      let partner = '';

      if (chatKind === 'saved') {
        canDeleteForEveryone = true;
      } else if (chatKind === 'private' && mine) {
        canDeleteForEveryone = true;
        partner = this.activePartnerName;
      } else if (this.activeIsCommunity && (mine || this.canDeleteOthersInActive)) {
        canDeleteForEveryone = true;
      }

      this.openDeleteSheet({
        count: 1,
        kind: 'delete-message',
        payload: { messageId: message.id, mine },
        partner,
        isAlbum: false,
        canDeleteForEveryone,
        chatKind,
      });
    },

    onRequestDeleteSelected(payload) {
      // Accept either an id array (selection bar) or { messageIds, isAlbum }.
      const messageIds = Array.isArray(payload) ? payload : (payload?.messageIds || []);
      const isAlbum = !Array.isArray(payload) && !!payload?.isAlbum;
      if (!messageIds.length) return;

      const chatKind = this.activeChatKind;
      const selected = (this.activeMessages || []).filter((m) => messageIds.some((id) => Number(id) === Number(m.id)));
      const allMine = selected.length > 0 && selected.every((m) => Number(m.user_id) === Number(this.meId));
      let canDeleteForEveryone = false;
      let partner = '';

      if (chatKind === 'saved') {
        canDeleteForEveryone = true;
      } else if (chatKind === 'private' && allMine) {
        canDeleteForEveryone = true;
        partner = this.activePartnerName;
      } else if (this.activeIsCommunity && (allMine || this.canDeleteOthersInActive)) {
        canDeleteForEveryone = true;
      }

      this.openDeleteSheet({
        count: messageIds.length,
        kind: 'delete-selected',
        payload: { messageIds, mine: allMine || this.canDeleteOthersInActive },
        partner,
        isAlbum,
        canDeleteForEveryone,
        chatKind,
      });
    },

    async onDeleteConfirm(scope) {
      const { kind, payload, canDeleteForEveryone, chatKind } = this.deleteSheet;
      this.deleteSheet.open = false;
      // Saved Messages always permanently deletes (self-chat).
      let effectiveScope = scope;
      if (chatKind === 'saved') {
        effectiveScope = 'everyone';
      } else if (!payload.mine && !canDeleteForEveryone) {
        effectiveScope = 'me';
      } else if (scope === 'everyone' && !canDeleteForEveryone) {
        effectiveScope = 'me';
      }
      try {
        if (kind === 'delete-message') {
          await this.deleteMessageAction({
            conversationId: this.activeConversationId,
            messageId: payload.messageId,
            scope: effectiveScope,
          });
        } else if (kind === 'delete-selected') {
          await this.messengerStore.bulkDeleteAction({
            conversationId: this.activeConversationId,
            messageIds: payload.messageIds,
            scope: effectiveScope,
          });
          this.messengerStore.clearSelection();
        }
      } catch (e) {
        const msg = e?.response?.data?.message || e?.message || 'حذف پیام ناموفق بود';
        console.warn('[messenger] delete message failed', msg);
        this.showStatusToast(msg, 3);
      }
      this.focusActiveComposer();
    },

    onRequestClear(conversationId) {
      const id = conversationId || this.activeConversationId;
      if (!id) return;
      const targetConv = (this.conversations || []).find((c) => String(c.id) === String(id))
        || (String(this.activeConversation?.id) === String(id) ? this.activeConversation : null);
      if (targetConv && !canClearConversationHistory(targetConv, this.meId)) return;
      this.openConfirmSheet({
        title: this.$t('messenger.clearConversation'),
        message: this.$t('messenger.confirmClear'),
        actions: [{ label: this.$t('messenger.clearConversation'), value: 'ok', danger: true }],
        kind: 'clear',
        payload: { id },
      });
    },

    onRequestDeleteConversation(conversationId) {
      const id = conversationId || this.activeConversationId;
      if (!id) return;
      this.openConfirmSheet({
        title: this.$t('messenger.deleteConversation'),
        message: this.$t('messenger.confirmDeleteConversation'),
        actions: [{ label: this.$t('messenger.deleteConversation'), value: 'ok', danger: true }],
        kind: 'delete-conversation',
        payload: { id },
      });
    },

    onRequestDeleteContact(contactId) {
      this.openConfirmSheet({
        title: this.$t('messenger.deleteContact'),
        message: this.$t('messenger.confirmDelete'),
        actions: [{ label: this.$t('messenger.delete'), value: 'ok', danger: true }],
        kind: 'delete-contact',
        payload: { contactId },
      });
    },

    onRequestLogout() {
      this.openConfirmSheet({
        title: this.$t('messenger.logoutConfirm'),
        message: this.$t('messenger.logoutConfirmHint'),
        actions: [{ label: this.$t('user.logoutAccount'), value: 'ok', danger: true }],
        kind: 'logout',
        payload: null,
      });
    },

    async onConfirmSelect(value) {
      const { kind, payload } = this.confirm;
      this.confirm.open = false;
      if (value === 'cancel') {
        this.focusActiveComposer();
        return;
      }
      try {
        if (kind === 'exit-messenger' && value === 'exit') {
          this.exit();
          return;
        }
        if (kind === 'clear') {
          await this.clearConversationAction(payload.id);
        } else if (kind === 'delete-conversation') {
          this.startDeleteUndo([payload.id]);
        } else if (kind === 'delete-conversations') {
          const ids = Array.isArray(payload?.ids) ? payload.ids : [];
          this.startDeleteUndo(ids);
          this.$refs.sidebar?.clearConvSelection?.();
        } else if (kind === 'delete-contact') {
          await this.deleteContactAction(payload.contactId);
        } else if (kind === 'leave-community' && value === 'leave') {
          await this.doLeaveCommunity(payload);
        } else if (kind === 'block-user') {
          await this.blockUserAction(payload.id);
          this.profileOpen = false;
          this.groupInfoOpen = false;
        } else if (kind === 'logout') {
          await this.authStore.logout();
          this.exit();
        }
      } catch (e) {
        const msg = e?.response?.data?.message || e?.message || 'حذف پیام ناموفق بود';
        console.warn('[messenger] delete message failed', msg);
        this.showStatusToast(msg, 3);
      }
      this.focusActiveComposer();
    },

    onTyping(activity = 'typing') {
      // Never emit typing for a draft (it has no server-side conversation yet).
      if (this.draftConversation && this.activeConversationId === this.draftConversation.id) return;
      if (!this.activeConversationId) return;
      this.sendTypingAction({
        conversationId: this.activeConversationId,
        activity: activity || 'typing',
      });
    },

    async onMarkRead(conversationId) {
      if (!conversationId) return;
      await this.markConversationReadAction(conversationId);
    },

    async onMarkUnread(conversationId) {
      if (!conversationId) return;
      await this.messengerStore.markConversationUnreadAction(conversationId);
    },

    async onMute(conversationId) {
      if (!conversationId) return;
      await this.muteConversationAction(conversationId);
    },

    async onArchive(conversationId) {
      if (!conversationId) return;
      await this.messengerStore.archiveConversationAction(conversationId);
    },

    async onPin(conversationId) {
      if (!conversationId) return;
      await this.messengerStore.pinConversationAction(conversationId);
    },

    clearDeleteUndoTimers() {
      if (this.deleteUndoTimer) {
        clearTimeout(this.deleteUndoTimer);
        this.deleteUndoTimer = null;
      }
      if (this.deleteUndoInterval) {
        clearInterval(this.deleteUndoInterval);
        this.deleteUndoInterval = null;
      }
    },

    startDeleteUndo(rawIds) {
      const ids = Array.from(new Set((rawIds || []).map((v) => Number(v)).filter((n) => Number.isFinite(n) && n > 0)));
      if (!ids.length) return;
      if (this.deleteUndo.visible) {
        this.commitPendingDeleteUndo();
      }
      const previousActiveId = ids.some((cid) => Number(cid) === Number(this.activeConversationId))
        ? this.activeConversationId
        : null;
      if (previousActiveId != null) {
        this.groupInfoOpen = false;
        this.profileOpen = false;
        this.messengerStore.setActiveConversation(null);
      }
      const snapshots = this.messengerStore.hideConversationsForUndo(ids);
      this.clearDeleteUndoTimers();
      this.deleteUndo = {
        visible: true,
        ids,
        snapshots,
        secondsLeft: 5,
        previousActiveId,
      };
      this.deleteUndoInterval = setInterval(() => {
        if (!this.deleteUndo.visible) return;
        if (this.deleteUndo.secondsLeft > 1) {
          this.deleteUndo.secondsLeft -= 1;
        }
      }, 1000);
      this.deleteUndoTimer = setTimeout(() => {
        this.commitPendingDeleteUndo();
      }, 5000);
    },

    undoDeleteConversations() {
      if (!this.deleteUndo.visible) return;
      const { snapshots, previousActiveId } = this.deleteUndo;
      this.clearDeleteUndoTimers();
      this.deleteUndo = { visible: false, ids: [], snapshots: [], secondsLeft: 5, previousActiveId: null };
      this.messengerStore.restoreConversationsFromUndo(snapshots);
      if (previousActiveId != null && !this.activeConversationId) {
        this.messengerStore.setActiveConversation(previousActiveId);
      }
    },

    async commitPendingDeleteUndo() {
      if (!this.deleteUndo.visible) return;
      const ids = [...(this.deleteUndo.ids || [])];
      const snapshots = [...(this.deleteUndo.snapshots || [])];
      this.clearDeleteUndoTimers();
      this.deleteUndo = { visible: false, ids: [], snapshots: [], secondsLeft: 5, previousActiveId: null };
      if (!ids.length) return;
      try {
        await this.messengerStore.bulkConversationAction({ ids, action: 'delete' });
      } catch (e) {
        this.messengerStore.restoreConversationsFromUndo(snapshots);
        const msg = e?.response?.data?.message || e?.message || 'حذف چت ناموفق بود';
        this.showStatusToast(msg, 3);
      }
    },

    async onBatchPin({ ids, pinned }) {
      await this.messengerStore.bulkConversationAction({ ids, action: pinned ? 'pin' : 'unpin' });
    },

    async onBatchMute({ ids, mute }) {
      await this.messengerStore.bulkConversationAction({ ids, action: mute ? 'mute' : 'unmute' });
    },

    async onBatchArchive({ ids, archived }) {
      await this.messengerStore.bulkConversationAction({ ids, action: archived ? 'archive' : 'unarchive' });
    },

    async onBatchMarkRead(ids) {
      await this.messengerStore.bulkConversationAction({ ids, action: 'read' });
    },

    async onBatchMarkUnread(ids) {
      await this.messengerStore.bulkConversationAction({ ids, action: 'unread' });
    },

    onRequestBatchDeleteConversations(ids) {
      const list = Array.isArray(ids) ? ids.filter(Boolean) : [];
      if (!list.length) return;
      if (list.length === 1) {
        this.onRequestDeleteConversation(list[0]);
        return;
      }
      this.openConfirmSheet({
        title: this.$t('messenger.deleteConversations'),
        message: this.$t('messenger.deleteConversationsQuestion', { count: list.length }),
        actions: [{ label: this.$t('messenger.delete'), value: 'ok', danger: true }],
        kind: 'delete-conversations',
        payload: { ids: list },
      });
    },

    async openChatPreview(conv) {
      if (!conv?.id) return;
      const cid = conv.id;
      const existing = this.messengerStore?.messages?.[cid] || this.messengerStore?.messages?.[String(cid)] || [];
      this.chatPreview = { open: true, conversation: conv, loading: !existing.length };
      if (this._unregisterChatPreviewOverlay) {
        this._unregisterChatPreviewOverlay();
        this._unregisterChatPreviewOverlay = null;
      }
      this._unregisterChatPreviewOverlay = registerOverlay({
        kind: 'sheet',
        priority: OVERLAY_PRIORITY.sheet + 8,
        close: () => {
          this.closeChatPreview();
          return true;
        },
      });
      try {
        await Promise.allSettled([
          this.messengerStore.fetchMessages({ conversationId: cid }),
          this.messengerStore.fetchPins(cid),
          this.messengerStore.fetchConversationWallpaper(cid),
        ]);
      } finally {
        if (this.chatPreview.open && Number(this.chatPreview.conversation?.id) === Number(cid)) {
          this.chatPreview.loading = false;
        }
      }
    },

    closeChatPreview() {
      if (this._unregisterChatPreviewOverlay) {
        this._unregisterChatPreviewOverlay();
        this._unregisterChatPreviewOverlay = null;
      }
      this.chatPreview = { open: false, conversation: null, loading: false };
    },

    async loadMoreChatPreview() {
      const cid = this.chatPreviewConversation?.id;
      if (!cid) return;
      const msgs = this.chatPreviewMessages;
      const oldest = msgs[0]?.id;
      if (!oldest) return;
      await this.messengerStore.fetchMessages({ conversationId: cid, beforeId: oldest }).catch(() => {});
    },

    openChatFromPreview() {
      const c = this.chatPreviewConversation;
      this.closeChatPreview();
      if (c) this.onSelectConversation(c);
    },

    async chatPreviewToggleRead() {
      const c = this.chatPreviewConversation;
      if (!c?.id) return;
      const hasUnread = this.chatPreviewHasUnread;
      this.closeChatPreview();
      if (hasUnread) {
        await this.onMarkRead(c.id);
      } else {
        await this.onMarkUnread(c.id);
      }
    },

    async chatPreviewTogglePin() {
      const c = this.chatPreviewConversation;
      if (!c?.id) return;
      this.closeChatPreview();
      await this.onPin(c.id);
    },

    async chatPreviewToggleMute() {
      const c = this.chatPreviewConversation;
      if (!c?.id) return;
      this.closeChatPreview();
      await this.onMute(c.id);
    },

    chatPreviewDelete() {
      const c = this.chatPreviewConversation;
      if (!c?.id) return;
      this.closeChatPreview();
      this.onRequestDeleteConversation(c.id);
    },

    async launchCallFromNotification(callUuid, action = 'show') {
      if (!callUuid) return;
      this.messengerStore.setPendingCallLaunch?.(null);
      if (this.$route?.query?.call_uuid) {
        const nextQuery = { ...this.$route.query };
        delete nextQuery.call_uuid;
        delete nextQuery.call_action;
        this.$router?.replace?.({ query: nextQuery }).catch(() => {});
      }
      const res = await this.messengerStore.hydrateIncomingCallFromPush({ callUuid, action });
      if (res?.ok && action === 'answer') {
        await this.$nextTick();
        setTimeout(() => {
          this.$refs.callOverlay?.handleAccept?.();
        }, 80);
      }
    },

    // Reveal a (possibly not-yet-loaded) message: keep page-loading older
    // history until the target id appears, then scroll to + highlight it.
    async onRevealMessage(payload) {
      const messageId = (payload && typeof payload === 'object') ? payload.id : payload;
      const duration = (payload && typeof payload === 'object' && payload.duration) || 3000;
      if (messageId == null) return;
      const target = Number(messageId);
      if (!Number.isFinite(target)) return;
      const token = ++this.revealToken;
      const has = () => this.activeMessages.some((m) => Number(m.id) === target);
      if (has()) {
        this.$refs.chatArea?.scrollToMessage?.(target, { duration });
        return;
      }
      this.revealingMessage = true;
      this.$refs.chatArea?.setRevealLoading?.(true);
      try {
        let guard = 0;
        // Bound the loop so a missing/deleted target can never spin forever.
        // Enough headroom for deep history (e.g. page 16 of a long chat).
        while (this.hasMore && !has() && guard < 120) {
          if (token !== this.revealToken) return;
          guard += 1;
          const msgs = this.activeMessages;
          const firstReal = msgs.find((m) => (typeof m.id === 'number' || (typeof m.id === 'string' && /^\d+$/.test(m.id))) && Number(m.id) > 0);
          if (!firstReal) break;
          await this.fetchMessages({
            conversationId: this.activeConversationId,
            beforeId: firstReal.id,
          });
        }
      } catch (e) {
        /* swallow — we simply won't scroll if loading failed */
      } finally {
        if (token === this.revealToken) {
          this.revealingMessage = false;
          this.$refs.chatArea?.setRevealLoading?.(false);
        }
      }
      if (token !== this.revealToken) return;
      if (has()) {
        await this.$nextTick();
        this.$refs.chatArea?.scrollToMessage?.(target, { duration });
      }
    },

    async onLoadMore() {
      const msgs = this.activeMessages;
      if (!msgs.length) return;
      // Use the oldest *real* durable message id as the cursor (skip system notes / id=0 / client ids).
      const firstReal = msgs.find((m) => (typeof m.id === 'number' || (typeof m.id === 'string' && /^\d+$/.test(m.id))) && Number(m.id) > 0);
      if (!firstReal) return;
      await this.fetchMessages({
        conversationId: this.activeConversationId,
        beforeId: Number(firstReal.id),
      });
    },

    onStartChat(user) {
      if (!user || !user.id) return;
      // Reuse an existing private conversation only when it already has messages.
      const existing = this.conversations.find(
        (c) => c.type === 'private'
          && this.partnerIdOf(c) === user.id
          && (c.last_message || c.last_message_at),
      );
      if (existing) {
        this.onSelectConversation(existing);
        return;
      }
      // Drop any empty private leftover so it cannot resurface in the list.
      const empty = this.conversations.find(
        (c) => c.type === 'private' && this.partnerIdOf(c) === user.id,
      );
      if (empty) {
        this.messengerStore.removeConversation(empty.id);
      }
      // Otherwise open a draft chat: it's not created on the server and never
      // appears in the sidebar until the first message is sent.
      this.messengerStore.clearOverlayConversation();
      this.messengerStore.setDraftConversation({
        id: 'draft',
        type: 'private',
        isDraft: true,
        partner: user,
        users: [user],
        unread_count: 0,
      });
      this.messengerStore.setActiveConversation('draft');
      // Profile rail must follow the new peer (draft id stays `"draft"` so id-only
      // watchers miss contact→contact switches).
      if (this.profileOpen) {
        this.syncProfilePanelToConversation(this.activeConversation);
      }
      // Create conversation + warm crypto while the user types (Telegram-fast first send).
      this.messengerStore.prefetchDraftConversation().catch(() => {});
    },

    async onOpenSaved() {
      try {
        const conv = await this.openSavedMessages();
        await this.onSelectConversation(conv);
      } catch (e) {
        const msg = e?.response?.data?.message || this.$t('messenger.inviteInvalidOrExpired');
        this.onMessengerActionError(msg);
      }
    },

    async onForwardPickSaved() {
      await this.applyForwardTarget(async () => {
        const conv = await this.openSavedMessages();
        await this.onSelectConversation(conv, { keepPendingForward: true });
      });
    },

    onOpenForward(payload) {
      let messageIds;
      let dropAuthor = false;
      if (Array.isArray(payload)) {
        messageIds = payload;
      } else {
        messageIds = payload?.messageIds || [];
        dropAuthor = !!payload?.dropAuthor;
      }
      if (!messageIds.length) return;

      const idSet = new Set(messageIds.map(Number));
      const fromActive = (this.activeMessages || []).filter((m) => idSet.has(Number(m.id)));
      const fromSelected = (this.messengerStore.selectedMessages || [])
        .filter((m) => idSet.has(Number(m.id)));
      const resolved = fromActive.length ? fromActive : fromSelected;
      const messages = resolved.length
        ? resolved
        : messageIds.map((id) => ({ id, body: '', type: 'text', user: null }));

      this.messengerStore.clearPendingForward();
      this.messengerStore.setForwardPick({ messageIds, messages, dropAuthor });
      this.messengerStore.clearSelection();
      this.profileOpen = false;
      this.groupInfoOpen = false;

      // Open the forward panel BEFORE leaving the chat so a leftover finger-up
      // from the menu/toolbar never lands on the conversation list underneath.
      this.$refs.sidebar?.openForward?.();

      // Mobile: leave chat so the sidebar forward list is visible (Telegram-style).
      const mobile = typeof window !== 'undefined' && window.innerWidth < 1024;
      if (mobile && this.activeConversationId) {
        this.backToList();
      }
    },

    async applyForwardTarget(openTarget) {
      const pick = this.forwardPick;
      if (!pick?.messageIds?.length) return;
      this.$refs.sidebar?.closeForward?.({ cancel: false });
      this.messengerStore.clearForwardPick();
      // Arm the forward bar BEFORE opening the chat so it appears immediately,
      // even while message history is still loading.
      this.messengerStore.setPendingForward({
        messageIds: pick.messageIds,
        messages: pick.messages || [],
        dropAuthor: !!pick.dropAuthor,
      });
      this.messengerStore.setReply(null);
      try {
        await openTarget();
        this.$nextTick(() => {
          // Mobile: keep the soft keyboard closed until the user taps the input.
          if (this.$refs.chatArea?.isCoarsePointer?.()) {
            this.$refs.chatArea?.blurComposer?.();
          } else {
            this.$refs.chatArea?.focusInput?.(true);
          }
        });
      } catch (e) {
        this.messengerStore.clearPendingForward();
      }
    },

    async onForwardPickConversation({ conversationId }) {
      if (!conversationId) return;
      await this.applyForwardTarget(async () => {
        await this.onSelectConversation({ id: conversationId }, { keepPendingForward: true });
      });
    },

    async onForwardPickUser({ user }) {
      if (!user) return;
      await this.applyForwardTarget(async () => {
        const conv = await this.startChatWithUser(user);
        await this.onSelectConversation(conv, { keepPendingForward: true });
      });
    },

    onForwardCancel() {
      this.messengerStore.clearForwardPick();
    },

    /**
     * Multi-recipient forward: send in place on the picker/list — do not open a chat.
     * Shows a glass toast with a countdown.
     */
    async onForwardSendTargets({ targets }) {
      const pick = this.forwardPick;
      const list = Array.isArray(targets) ? targets : [];
      if (!pick?.messageIds?.length || list.length < 2) return;

      const { messageIds, messages, dropAuthor } = pick;
      this.$refs.sidebar?.closeForward?.({ cancel: false });
      this.messengerStore.clearForwardPick();

      // Resolve destinations first (saved / new DM need a network hop).
      const destIds = [];
      for (const t of list) {
        try {
          let convId = null;
          if (t.type === 'saved') {
            // eslint-disable-next-line no-await-in-loop
            const conv = await this.openSavedMessages();
            convId = conv?.id;
          } else if (t.type === 'user' && t.user) {
            // eslint-disable-next-line no-await-in-loop
            const conv = await this.startChatWithUser(t.user);
            convId = conv?.id;
          } else if (t.conversationId) {
            convId = t.conversationId;
          }
          if (convId) destIds.push(convId);
        } catch (e) {
          /* skip failed destination */
        }
      }

      let sent = 0;
      destIds.forEach((convId) => {
        this.forwardMessagesAction({
          messageIds,
          toConversationId: convId,
          dropAuthor: !!dropAuthor,
          sourceMessages: messages || [],
        }).catch(() => {});
        sent += messageIds.length;
      });
      this.showForwardGlassToast(sent);
    },

    showStatusToast(text, durationSec = 2, { showTimer = false } = {}) {
      this.clearForwardToastTimers();
      const message = String(text || '').trim();
      if (!message) return;
      const secs = Math.max(1, Number(durationSec) || 2);
      this.forwardToast = {
        visible: true,
        text: message,
        seconds: secs,
        showTimer: !!showTimer,
      };
      this.forwardToastTick = setInterval(() => {
        if (this.forwardToast.seconds <= 1) {
          this.hideForwardGlassToast();
          return;
        }
        this.forwardToast = {
          ...this.forwardToast,
          seconds: this.forwardToast.seconds - 1,
        };
      }, 1000);
      this.forwardToastTimer = setTimeout(() => {
        this.hideForwardGlassToast();
      }, secs * 1000);
    },

    onCopiedToast() {
      const label = this.$te?.('messenger.copied') ? this.$t('messenger.copied') : 'کپی شد';
      this.showStatusToast(label, 2);
    },

    onSavedToSavedToast() {
      const label = this.$te?.('messenger.savedToSaved')
        ? this.$t('messenger.savedToSaved')
        : 'در پیام‌های ذخیره‌شده ذخیره شد';
      this.showStatusToast(label, 2);
    },

    onMessengerActionError(detail) {
      const msg = typeof detail === 'string' && detail.trim() ? detail.trim() : 'عملیات انجام نشد';
      this.showStatusToast(msg, 3);
    },

    showForwardGlassToast(count) {
      const n = Number(count) || 0;
      if (n <= 0) return;
      this.showStatusToast(this.$t('messenger.messagesSentCount', { n }), 5, { showTimer: true });
    },

    hideForwardGlassToast() {
      this.clearForwardToastTimers();
      this.forwardToast = { visible: false, text: '', seconds: 5, showTimer: true };
    },

    clearForwardToastTimers() {
      if (this.forwardToastTimer) {
        clearTimeout(this.forwardToastTimer);
        this.forwardToastTimer = null;
      }
      if (this.forwardToastTick) {
        clearInterval(this.forwardToastTick);
        this.forwardToastTick = null;
      }
    },

    async onConfirmForward({ messageIds, dropAuthor, caption }) {
      const ids = messageIds || this.pendingForward?.messageIds || [];
      const sourceMessages = this.pendingForward?.messages || [];
      const toId = this.activeConversationId;
      if (!ids.length || !toId || toId === 'draft') return;
      // Fire-and-forget: optimistic bubbles paint in the same tick; do not block the UI.
      this.forwardMessagesAction({
        messageIds: ids,
        toConversationId: toId,
        dropAuthor: !!dropAuthor,
        sourceMessages,
      }).catch((e) => {
        const msg = e?.response?.data?.message || e?.message || 'فوروارد پیام ناموفق بود';
        console.warn('[messenger] confirm forward failed', msg, { toId, ids });
        this.showStatusToast(msg, 3);
      });
      if (caption) {
        this.sendMessageAction({ conversationId: toId, body: caption }).catch(() => {});
      }
      this.messengerStore.clearPendingForward();
      this.focusActiveComposer();
    },

    async onCommunityCreated(conversation) {
      const conv = conversation?.id ? conversation : conversation?.data;
      if (!conv?.id) return;
      this.messengerStore.upsertConversation(conv);
      await this.selectConversation(conv.id);
    },

    onCommunityUpdated(conversation) {
      this.messengerStore.upsertConversation(conversation);
    },

    async onOpenProfile(userOrConversation, opts = {}) {
      if (!userOrConversation) return;
      if (!opts?.preserveGroupReturn) {
        this.profileReturnToGroupInfo = false;
      }

      // Opening profile swaps the right rail away from emoji.
      this.emojiSidebarOpen = false;
      this.removeSurfaceFromOrder('emojiSidebar');

      const active = this.activeConversation;
      const isCommunityPayload = userOrConversation.type === 'group'
        || userOrConversation.type === 'channel';
      // Fake "partner" for communities reuses conversation.id without a type —
      // never treat that as a user profile.
      const looksLikeActiveCommunity = active
        && (active.type === 'group' || active.type === 'channel')
        && Number(userOrConversation.id) === Number(active.id)
        && !userOrConversation.type;

      if (userOrConversation.type === 'saved' || (active?.type === 'saved' && Number(userOrConversation.id) === Number(active.id))) {
        this.groupInfoOpen = false;
        this.profileSavedOpen = true;
        this.profileData = null;
        this.profileOpen = true;
        this.markSurfaceActive('profile');
        return;
      }

      if (isCommunityPayload || looksLikeActiveCommunity) {
        this.groupInfoOpen = true;
        this.profileSavedOpen = false;
        this.profileOpen = true;
        this.profileData = null;
        this.markSurfaceActive('profile');
        return;
      }

      if (!userOrConversation.id) return;
      // Never open "my profile" from chat avatars/names — only Saved Messages menu.
      if (Number(userOrConversation.id) === Number(this.meId)) return;

      this.groupInfoOpen = false;
      this.profileSavedOpen = false;
      this.profileData = userOrConversation;
      this.profileOpen = true;
      this.markSurfaceActive('profile');
      this.profileLoading = true;
      try {
        this.profileData = await getUserProfile(userOrConversation.id);
      } catch (e) {
        /* keep the brief data we already have */
      } finally {
        this.profileLoading = false;
      }
    },

    onProfileGoToMessage(messageId) {
      if (messageId == null) return;
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        this.profileOpen = false;
        this.groupInfoOpen = false;
        this.profileSavedOpen = false;
      }
      this.$nextTick(() => this.onRevealMessage({ id: messageId, duration: 5000 }));
    },

    getRouteTargetUsername() {
      if (this.$route?.params?.username) {
        return String(this.$route.params.username).replace(/^@+/, '').trim();
      }
      const chatId = this.$route?.params?.chatId;
      if (typeof chatId === 'string' && chatId.startsWith('@')) {
        return chatId.replace(/^@+/, '').trim();
      }
      const fullPath = this.$route?.fullPath || this.$route?.path || '';
      if (fullPath.includes('/messenger/@')) {
        const seg = fullPath.split('/messenger/@')[1]?.split('/')[0]?.split('?')[0];
        if (seg) return seg.replace(/^@+/, '').trim();
      }
      return null;
    },

    async handleJoinRoute() {
      const code = this.$route?.params?.code;
      const username = this.getRouteTargetUsername();
      if (!code && !username) return;
      await this.openJoinTarget({ code, username });
    },

    findLocalUserByUsername(username) {
      const target = String(username || '').replace(/^@+/, '').trim().toLowerCase();
      if (!target) return null;
      const match = (u) => u && String(u.username || '').trim().toLowerCase() === target;
      const active = this.activeConversation;
      if (active) {
        if (match(active.partner)) return active.partner;
        if (Array.isArray(active.users)) {
          const hit = active.users.find(match);
          if (hit) return hit;
        }
      }
      for (const c of (this.conversations || [])) {
        if (match(c?.partner)) return c.partner;
        if (Array.isArray(c?.users)) {
          const hit = c.users.find(match);
          if (hit) return hit;
        }
      }
      const contacts = Array.isArray(this.messengerStore?.contacts) ? this.messengerStore.contacts : [];
      for (const c of contacts) {
        const u = c?.contact_user || c?.user || c;
        if (match(u)) return u;
      }
      const msgs = this.activeMessages || [];
      for (let i = msgs.length - 1; i >= 0; i -= 1) {
        if (match(msgs[i]?.user)) return msgs[i].user;
      }
      return null;
    },

    async openMentionProfile(user) {
      if (!user?.id) return;
      if (Number(user.id) === Number(this.meId)) {
        await this.onOpenProfile({ id: this.meId, type: 'saved' });
        return;
      }
      await this.onOpenProfile(user);
    },

    /** Open invite / @username destination from a route or in-message link. */
    async openJoinTarget({ code = null, username = null, preferProfile = false } = {}) {
      if (!code && !username) return;
      const cleanUsername = username ? String(username).replace(/^@+/, '').trim() : null;

      // 1. Try resolving as user (local cache -> lookupContact -> searchUsers)
      if (cleanUsername) {
        const localUser = this.findLocalUserByUsername(cleanUsername);
        if (localUser?.id) {
          if (preferProfile) {
            await this.openMentionProfile(localUser);
          } else {
            await this.onStartChat(localUser);
          }
          return;
        }
        try {
          const res = await lookupContact(cleanUsername);
          if (res?.user?.id) {
            if (preferProfile) {
              await this.openMentionProfile(res.user);
            } else {
              await this.onStartChat(res.user);
            }
            return;
          }
        } catch (e) {
          /* try searchUsers fallback */
        }
        try {
          const list = await searchUsers(cleanUsername, 10);
          const arr = Array.isArray(list) ? list : (Array.isArray(list?.users) ? list.users : (Array.isArray(list?.data) ? list.data : []));
          const target = cleanUsername.toLowerCase();
          const hit = arr.find((u) => u && String(u.username || '').trim().toLowerCase() === target);
          if (hit?.id) {
            if (preferProfile) {
              await this.openMentionProfile(hit);
            } else {
              await this.onStartChat(hit);
            }
            return;
          }
        } catch (e) {
          /* continue to channel/group preview */
        }
      }

      // 2. Try group/channel previewJoin
      try {
        const preview = await previewJoin({
          code: code || undefined,
          username: cleanUsername || undefined,
        });
        const conv = preview?.conversation;
        if (!conv?.id) return;

        if (preview.is_member) {
          this.messengerStore.clearOverlayConversation();
          this.messengerStore.upsertConversation({ ...conv, is_preview: false });
          await this.selectConversation(conv.id);
          this.normalizeMessengerUrl();
          return;
        }

        this.joinPreview = {
          open: true,
          conversation: conv,
          inviteCode: preview.invite_code || code || null,
          canPreview: Boolean(preview.can_preview && conv.is_public && !conv.join_approval_required),
          busy: false,
        };
      } catch (e) {
        const msg = e?.response?.data?.message || this.$t('messenger.inviteInvalidOrExpired');
        this.onMessengerActionError(msg);
      }
    },

    onOpenMessageLink(info) {
      if (!info) return;
      if (info.kind === 'invite') {
        this.openJoinTarget({ code: info.value });
        return;
      }
      if (info.kind === 'community') {
        this.openJoinTarget({ username: info.value, preferProfile: true });
        return;
      }
      if (info.kind === 'internal' && info.href) {
        this.$router.push(info.href).catch(() => {});
      }
    },

    normalizeMessengerUrl() {
      this.syncChatUrl(this.activeConversationId);
    },

    /**
     * Keep the address bar in sync with the open chat without page-level loading.
     * Uses replace so selecting chats does not spam history (back still uses mzrTrap).
     * Messenger-internal swaps skip NProgress / cancelAllPending in the router.
     */
    syncChatUrl(conversationId) {
      if (this.$route?.params?.code || this.$route?.params?.username) return;
      const name = this.$route?.name;
      if (name && name !== 'panel-messenger') return;

      const key = encodeChatId(conversationId);
      const targetUrl = key ? `/messenger/${encodeURIComponent(key)}` : '/messenger';
      this.syncingChatUrl = true;
      this._navHistory?.setPendingUrl(targetUrl);
      const done = () => {
        this._navHistory?.stampTrap(targetUrl);
        this.$nextTick(() => {
          this._navHistory?.stampTrap(targetUrl);
          this.syncingChatUrl = false;
        });
      };
      if (key) {
        if (this.$route.params.chatId === key) {
          this._navHistory?.stampTrap(targetUrl);
          this.syncingChatUrl = false;
          return;
        }
        Promise.resolve(
          this.$router.replace({ name: 'panel-messenger', params: { chatId: key } }),
        ).catch(() => {}).finally(done);
        return;
      }
      if (!this.$route.params.chatId) {
        this._navHistory?.stampTrap(targetUrl);
        this.syncingChatUrl = false;
        return;
      }
      Promise.resolve(
        this.$router.replace({ name: 'panel-messenger' }),
      ).catch(() => {}).finally(done);
    },

    /** Open the chat encoded in /messenger/:chatId (deep link / refresh). */
    async applyChatRoute() {
      if (this.syncingChatUrl) return;
      if (this.$route?.params?.code || this.$route?.params?.username) return;
      const chatId = this.$route?.params?.chatId;
      if (!chatId) {
        // Bare /messenger with an open chat → keep URL in sync.
        if (this.activeConversationId && this.$route?.name === 'panel-messenger') {
          this.syncChatUrl(this.activeConversationId);
        }
        return;
      }
      if (this.chatExplicitlyClosed && !this.activeConversationId) {
        this.syncChatUrl(null);
        return;
      }
      const id = decodeChatId(chatId);
      if (id == null) {
        this.messengerStore.setActiveConversation(null);
        this.syncChatUrl(null);
        return;
      }
      if (Number(this.activeConversationId) === Number(id)) return;
      await this.openConversationAt({ conversationId: id });
    },

    async openCommunityPreview(conv, inviteCode = null) {
      if (!conv?.id) return;
      this.pendingInviteCode = inviteCode || null;
      this.messengerStore.setOverlayConversation({ ...conv, is_preview: true });
      this.messengerStore.removeFromSidebar(conv.id);
      await this.selectConversation({ conversationId: conv.id, asPreview: true });
      this.normalizeMessengerUrl();
    },

    async onOpenJoinPreviewFromMenu(payload) {
      const conv = payload?.conversation;
      if (!conv?.id) return;
      this.joinPreview = {
        open: true,
        conversation: conv,
        inviteCode: payload.inviteCode || null,
        canPreview: Boolean((payload.canPreview || conv.is_public) && !conv.join_approval_required),
        busy: false,
      };
    },

    closeJoinPreview() {
      this.joinPreview = { open: false, conversation: null, inviteCode: null, canPreview: false, busy: false };
      this.normalizeMessengerUrl();
    },

    async previewChatFromJoinSheet() {
      const conv = this.joinPreview?.conversation;
      const inviteCode = this.joinPreview?.inviteCode || null;
      if (!conv?.id) return;
      this.closeJoinPreview();
      await this.openCommunityPreview(conv, inviteCode);
    },

    async confirmJoinPreview() {
      if (this.joinPreview.busy) return;
      this.joinPreview.busy = true;
      try {
        let conv = null;
        if (this.joinPreview.inviteCode) {
          conv = await joinByInvite(this.joinPreview.inviteCode);
        } else if (this.joinPreview.conversation?.username) {
          conv = await joinByUsername(this.joinPreview.conversation.username);
        } else if (this.joinPreview.conversation?.id) {
          conv = await joinConversation(this.joinPreview.conversation.id);
        }
        conv = conv?.id ? conv : (conv?.conversation || conv?.data || null);
        if (conv?.id) {
          if (conv.join_request_pending) {
            this.joinPreview.conversation = {
              ...this.joinPreview.conversation,
              ...conv,
              join_request_pending: true,
            };
            this.joinPreview.busy = false;
            return;
          }
          this.messengerStore.clearOverlayConversation();
          this.messengerStore.upsertConversation({ ...conv, is_preview: false });
          await this.selectConversation(conv.id);
        }
        this.closeJoinPreview();
      } catch (e) {
        this.joinPreview.busy = false;
        const msg = e?.response?.data?.message || this.$t('messenger.inviteInvalidOrExpired');
        this.onMessengerActionError(msg);
      }
    },

    async onJoinFromPreviewBar(conversation) {
      const id = conversation?.id;
      if (!id) return;
      try {
        let conv = null;
        if (this.pendingInviteCode) {
          conv = await joinByInvite(this.pendingInviteCode);
        } else if (conversation.username) {
          conv = await joinByUsername(conversation.username);
        } else {
          conv = await joinConversation(id);
        }
        conv = conv?.id ? conv : (conv?.conversation || conv?.data || null);
        this.pendingInviteCode = null;
        if (conv?.id) {
          if (conv.join_request_pending) {
            this.messengerStore.setOverlayConversation({ ...conv, is_preview: true, join_request_pending: true });
            return;
          }
          this.messengerStore.clearOverlayConversation();
          this.messengerStore.upsertConversation({ ...conv, is_preview: false });
          await this.selectConversation(conv.id);
        }
      } catch (e) {
        const msg = e?.response?.data?.message || this.$t('messenger.inviteInvalidOrExpired');
        this.onMessengerActionError(msg);
      }
    },

    onOpenMediaPlaylist(payload) {
      const cid = payload?.conversationId ?? this.activeConversationId;
      if (!cid) return;
      this.playlistSheet = { open: true, conversationId: cid };
    },
    onPlaylistForward(message) {
      if (!message?.id) return;
      this.playlistSheet.open = false;
      this.onOpenForward({ messageIds: [message.id], messages: [message], dropAuthor: false });
    },
    async onPlaylistSaveToSaved(message) {
      const mid = Number(message?.id);
      if (!Number.isFinite(mid) || mid <= 0) return;
      try {
        const existingSaved = (this.conversations || []).find((c) => c?.type === 'saved');
        const conv = existingSaved?.id ? existingSaved : await this.messengerStore.openSavedMessages();
        if (!conv?.id) throw new Error('saved_unavailable');
        const cid = message.conversation_id ?? this.playlistSheet.conversationId;
        const list = this.messengerStore?.messages?.[cid]
          || this.messengerStore?.messages?.[String(cid)]
          || [];
        const storeMsg = list.find((m) => Number(m?.id) === mid);
        this.onSavedToSavedToast();
        this.messengerStore.forwardMessagesAction({
          messageIds: [mid],
          toConversationId: conv.id,
          dropAuthor: false,
          sourceMessages: [storeMsg || message],
        }).catch((e) => {
          const detail = e?.response?.data?.message || e?.message;
          this.onMessengerActionError(detail);
        });
      } catch (e) {
        const detail = e?.response?.data?.message || e?.message;
        this.onMessengerActionError(detail);
      }
    },
    async onMiniPlayerJump(payload) {
      const cid = payload?.conversationId;
      const mid = payload?.messageId;
      if (!cid || !mid) return;
      await this.openConversationAt({ conversationId: cid, messageId: mid });
    },
    async onOpenCommunityFromForward(chat) {
      if (!chat?.id) return;
      const existing = (this.conversations || []).find((c) => c.id === chat.id);
      if (existing) {
        await this.selectConversation(existing.id);
        return;
      }
      try {
        if (chat.username) {
          const preview = await previewJoin({ username: chat.username });
          const conv = preview?.conversation;
          if (!conv?.id) return;
          if (preview.is_member) {
            this.messengerStore.clearOverlayConversation();
            this.messengerStore.upsertConversation({ ...conv, is_preview: false });
            await this.selectConversation(conv.id);
            return;
          }
          this.joinPreview = {
            open: true,
            conversation: conv,
            inviteCode: preview.invite_code || null,
            canPreview: Boolean(preview.can_preview && conv.is_public && !conv.join_approval_required),
            busy: false,
          };
        } else {
          const conv = await getConversation(chat.id);
          if (!conv?.id) return;
          if (conv.is_preview) {
            await this.openCommunityPreview(conv);
            return;
          }
          this.messengerStore.clearOverlayConversation();
          this.messengerStore.upsertConversation(conv);
          await this.selectConversation(conv.id);
        }
      } catch (e) {
        const msg = e?.response?.data?.message || this.$t('messenger.inviteInvalidOrExpired');
        this.onMessengerActionError(msg);
      }
    },

    async onLeaveCommunity() {
      const c = this.activeConversation;
      if (!c) return;
      const isChannel = c.type === 'channel';
      this.openConfirmSheet({
        title: isChannel ? this.$t('messenger.leaveChannel') : this.$t('messenger.leaveGroup'),
        message: isChannel ? this.$t('messenger.leaveChannelConfirm') : this.$t('messenger.leaveGroupConfirm'),
        actions: [
          { label: isChannel ? this.$t('messenger.leaveChannel') : this.$t('messenger.leaveGroup'), value: 'leave', danger: true },
        ],
        kind: 'leave-community',
        payload: { id: c.id, isChannel },
      });
    },

    async doLeaveCommunity(payload) {
      if (!payload?.id) return;
      try {
        await leaveCommunity(payload.id);
        this.groupInfoOpen = false;
        this.profileOpen = false;
        this.messengerStore.removeConversation(payload.id);
      } catch (e) {
        const raw = e?.response?.data?.message || '';
        let message = raw || this.$t('messenger.saveError');
        if (/transfer ownership/i.test(raw)) {
          message = this.$t('messenger.ownerMustTransfer');
        } else if (/forbidden/i.test(raw)) {
          message = this.$t('messenger.leaveForbidden');
        }
        this.confirm = {
          open: true,
          title: this.$t('messenger.error'),
          message,
          actions: [{ label: this.$t('messenger.ok'), value: 'ok' }],
          kind: null,
          payload: null,
        };
      }
    },

    async onOpenMemberProfile(member) {
      if (!member?.user?.id) return;
      this.profileReturnToGroupInfo = true;
      this.groupInfoOpen = false;
      await this.onOpenProfile(member.user, { preserveGroupReturn: true });
    },

    // Open an existing conversation with a user (avatar / forwarded-author tap).
    // Does nothing when no matching conversation exists in the sidebar list.
    async onOpenChatWithUser(user) {
      if (!user?.id) return;
      let target = null;
      if (user.id === this.meId) {
        target = this.conversations.find((c) => c.type === 'saved');
      } else {
        target = this.conversations.find(
          (c) => c.type !== 'saved' && this.partnerIdOf(c) === user.id,
        );
      }
      if (!target) return;
      await this.onSelectConversation(target);
      this.$nextTick(() => this.$refs.sidebar?.scrollToConversation?.(target.id));
    },

    async onProfileMessage(profile) {
      this.profileOpen = false;
      if (!profile || !profile.id) return;
      await this.onStartChat(profile);
    },

    onProfileSearchInChat() {
      this.profileOpen = false;
      this.$nextTick(() => {
        this.$refs.chatArea?.enterSearchMode?.();
      });
    },

    async onBlock(target) {
      const id = (target && typeof target === 'object') ? target.id : target;
      if (!id) return;
      const name = (target && typeof target === 'object')
        ? (target.name || target.username || target.first_name || '')
        : (this.profileData?.name || this.profileData?.username || '');
      this.openConfirmSheet({
        title: name
          ? this.$t('messenger.blockConfirmNamed', { name })
          : this.$t('messenger.blockConfirm'),
        message: this.$t('messenger.blockConfirmHint'),
        actions: [{ label: this.$t('messenger.block'), value: 'ok', danger: true }],
        kind: 'block-user',
        payload: { id },
      });
    },

    async onUnblock(target) {
      const id = (target && typeof target === 'object') ? target.id : target;
      if (!id) return;
      try {
        await this.unblockUserAction(id);
      } catch (e) {
        const msg = e?.response?.data?.message || this.$t('messenger.inviteInvalidOrExpired');
        this.onMessengerActionError(msg);
      }
    },

    async onUpdateContact({ contactId, data }) {
      await this.updateContactAction({ contactId, data });
    },

    onRenameContact(contact) {
      if (!contact?.id) return;
      this.renameSheet = {
        open: true,
        contactId: contact.id,
        value: contact.name || '',
        placeholder: contact.contact_user?.username || contact.name || '',
      };
    },

    async onRenameConfirm(name) {
      const { contactId } = this.renameSheet;
      this.renameSheet.open = false;
      if (!contactId) return;
      try {
        await this.updateContactAction({ contactId, data: { name: name || null } });
      } catch (e) {
        const msg = e?.response?.data?.message || this.$t('messenger.inviteInvalidOrExpired');
        this.onMessengerActionError(msg);
      }
    },

    async onAddUserContact(user) {
      if (!user?.id) return;
      try {
        await this.addContactAction({ contactUserId: user.id, name: null });
      } catch (e) {
        const msg = e?.response?.data?.message || this.$t('messenger.inviteInvalidOrExpired');
        this.onMessengerActionError(msg);
      }
    },

    async onSaveContactFromProfile({ contactId, userId, name }) {
      try {
        if (contactId) {
          await this.updateContactAction({ contactId, data: { name: name || null } });
        } else if (userId) {
          await this.addContactAction({ contactUserId: userId, name: name || null });
        }
      } catch (e) {
        const msg = e?.response?.data?.message || this.$t('messenger.inviteInvalidOrExpired');
        this.onMessengerActionError(msg);
      }
    },

    backToList() {
      this.chatExplicitlyClosed = true;
      this.emojiSidebarOpen = false;
      this.profileOpen = false;
      this.groupInfoOpen = false;
      this.profileSavedOpen = false;
      this.profileReturnToGroupInfo = false;
      this.removeSurfaceFromOrder('profile');
      this.removeSurfaceFromOrder('emojiSidebar');
      const active = this.activeConversation;
      this.messengerStore.clearDraftConversation();
      this.messengerStore.clearOverlayConversation();
      this.pendingInviteCode = null;
      // Defensive: drop any leaked preview / empty private from the list.
      if (active?.id && active.id !== 'draft') {
        if (active.is_preview || (active.type === 'private' && !active.last_message && !active.last_message_at)) {
          this.messengerStore.removeConversation(active.id);
        } else if (!this.$refs.chatArea?.showNewBadge) {
          this.messengerStore.flushMarkReadOnLeave?.(active.id);
        }
      }
      this.messengerStore.setActiveConversation(null);
      this.syncChatUrl(null);
    },

    exit(opts = {}) {
      stopMediaPlayer();
      const { fromRootBack = false, forceHome = false } = opts || {};
      const entryReturnPath = this._navHistory?.getEntryReturnPath?.() || null;

      if (forceHome || entryReturnPath || !fromRootBack) {
        const dest = forceHome ? '/' : (entryReturnPath || '/');
        const go = () => {
          try {
            this.$router.replace(dest);
          } catch {
            if (typeof window !== 'undefined') window.location.assign(dest);
          }
        };
        if (this._navHistory) {
          this._navHistory.allowExit(go);
          this._navHistory = null;
          return;
        }
        go();
        return;
      }

      // Root Back confirmation when Messenger was opened directly (standalone tab / PWA):
      // try safe close first; if the browser blocks window.close(), keep Messenger usable
      // and show a frosted notice without crashing or forcing an unwanted redirect.
      const tryCloseWindow = () => {
        if (typeof window === 'undefined') return;
        try {
          window.close();
        } catch { /* browser blocked script-close */ }
        window.setTimeout(() => {
          if (this._isUnmounted || window.closed) return;
          this._navHistory?.rearm?.();
          this.showExitBlockedNotice();
        }, 160);
      };
      if (this._navHistory) {
        this._navHistory.allowExit(tryCloseWindow);
        return;
      }
      tryCloseWindow();
    },

    // -------- Notifications (browser-native only) --------
    onOpenConversationEvent(e) {
      const d = (e && e.detail) || {};
      if (d.conversationId == null) return;
      this.openConversationAt({ conversationId: d.conversationId, messageId: d.messageId });
    },
    async openConversationAt({ conversationId, messageId }) {
      let target = this.conversations.find((c) => Number(c.id) === Number(conversationId));
      if (!target) {
        await this.fetchConversations();
        target = this.conversations.find((c) => Number(c.id) === Number(conversationId));
      }
      if (!target) {
        try {
          const conv = await getConversation(conversationId);
          const c = conv?.id ? conv : conv?.data;
          if (c?.id) {
            this.messengerStore.upsertConversation(c);
            target = c;
          }
        } catch (e) { /* invalid / unauthorized */ }
      }
      if (!target) {
        this.messengerStore.setActiveConversation(null);
        this.syncChatUrl(null);
        return;
      }
      await this.onSelectConversation(target);
      if (messageId != null) {
        this.$nextTick(() => this.$refs.chatArea?.scrollToMessage?.(messageId, { fallbackToBottom: true }));
      }
    },
    requestNotificationPermission() {
      // Browser notifications disabled — never prompt.
    },

    // -------- Zoom lock (messenger only) --------
    disableZoom() {
      const meta = document.querySelector('meta[name="viewport"]');
      if (meta) {
        this._origViewport = meta.getAttribute('content');
        meta.setAttribute(
          'content',
          'width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no',
        );
      }
      this._onGestureZoom = (e) => { e.preventDefault(); };
      document.addEventListener('gesturestart', this._onGestureZoom, { passive: false });
      document.addEventListener('gesturechange', this._onGestureZoom, { passive: false });
      this._onWheelZoom = (e) => { if (e.ctrlKey) e.preventDefault(); };
      window.addEventListener('wheel', this._onWheelZoom, { passive: false });
    },
    restoreZoom() {
      const meta = document.querySelector('meta[name="viewport"]');
      if (meta && this._origViewport != null) meta.setAttribute('content', this._origViewport);
      if (this._onGestureZoom) {
        document.removeEventListener('gesturestart', this._onGestureZoom);
        document.removeEventListener('gesturechange', this._onGestureZoom);
      }
      if (this._onWheelZoom) window.removeEventListener('wheel', this._onWheelZoom);
    },

  },
};
</script>

<style>
/* Disable text selection everywhere inside the messenger, except editable inputs. */
.messenger-shell,
.messenger-shell * {
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
  user-select: none;
}
.messenger-shell input,
.messenger-shell textarea,
.messenger-shell [contenteditable="true"] {
  -webkit-user-select: text;
  -moz-user-select: text;
  -ms-user-select: text;
  user-select: text;
}
.messenger-shell:focus {
  outline: none;
}
/* Block pull-to-refresh / overscroll bounce and release root scrollbar-gutter while the messenger is open. */
html.messenger-no-refresh,
body.messenger-no-refresh,
html:has(.messenger-shell) {
  overscroll-behavior: none;
  overflow: hidden;
  scrollbar-gutter: auto !important;
}
.messenger-shell {
  overscroll-behavior: none;
  overflow: hidden;
  /* Kill double-tap-to-zoom; pinch zoom is blocked via the viewport meta. */
  touch-action: manipulation;
}
/* Laptops (≤1920px): edge-to-edge shell. Keep column dividers (ResizeHandle 3px). */
@media (max-width: 1920.98px) {
  .messenger-shell {
    padding: 0 !important;
    align-items: stretch !important;
    justify-content: flex-start !important;
  }
  .messenger-shell .messenger-layout {
    width: 100% !important;
    height: 100% !important;
    max-width: none !important;
    max-height: none !important;
    margin: 0 !important;
    border-radius: 0 !important;
    box-shadow: none !important;
  }
}

/* Flush columns — no margin/gap between sidebar, chat, profile. */
.messenger-layout {
  gap: 0;
}
.messenger-col {
  margin: 0;
  border: 0;
}
.messenger-shell .custom-scrollbar {
  overscroll-behavior: contain;
  /* Hide native/custom scrollbars everywhere in the shell; ChatArea messages
     keep their own scoped scrollbar styles. */
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.messenger-shell .custom-scrollbar::-webkit-scrollbar {
  width: 0 !important;
  height: 0 !important;
  display: none !important;
}
.messenger-shell .hide-scrollbar {
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.messenger-shell .hide-scrollbar::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}

/* Bio / description: single line, horizontal overflow, no visible scrollbar.
   Scroll with touch swipe or mouse wheel (mapped to X). */
.messenger-hline {
  display: block;
  width: 100%;
  white-space: nowrap;
  overflow-x: auto;
  overflow-y: hidden;
  resize: none;
  field-sizing: fixed;
  scrollbar-width: none;
  -ms-overflow-style: none;
  overscroll-behavior-x: contain;
  touch-action: pan-x;
}
.messenger-hline::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}
/* Wallpaper stays fixed to the layout viewport on mobile so soft-keyboard /
   shell resize does not shift the chat background (Telegram-like). */
.messenger-bg-fixed {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
}
@media (max-width: 1023px) {
  .messenger-bg-fixed {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
  }
}
.messenger-wallpaper-image-clip {
  position: absolute;
  inset: 0;
  overflow: hidden;
}
.messenger-wallpaper-image,
.messenger-wallpaper-dim,
.messenger-wallpaper-pattern,
.messenger-wallpaper-glow {
  position: absolute;
  inset: 0;
}
.messenger-wallpaper-glow.is-neon {
  animation: messenger-neon-drift 18s ease-in-out infinite alternate;
}
@keyframes messenger-neon-drift {
  from { transform: translate3d(0, 0, 0) scale(1); }
  to { transform: translate3d(14px, -10px, 0) scale(1.05); }
}
.conn-fade-enter-active,
.conn-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.conn-fade-enter-from,
.conn-fade-leave-to {
  opacity: 0;
  transform: translateY(-100%);
}

/* Profile side panel: soft, quick slide-in from the end side */
.side-panel-enter-active,
.side-panel-leave-active {
  transition: opacity var(--tg-dur-normal, 200ms) ease,
    transform var(--tg-dur-med, 240ms) var(--tg-ease-out, cubic-bezier(0.22, 1, 0.36, 1));
  will-change: transform, opacity;
}
.side-panel-enter-from,
.side-panel-leave-to {
  opacity: 0;
  transform: translateX(24px);
}
[dir="rtl"] .side-panel-enter-from,
[dir="rtl"] .side-panel-leave-to {
  transform: translateX(-24px);
}
@media (max-width: 1023px) {
  .side-panel-enter-from,
  .side-panel-leave-to {
    transform: translateY(12px) scale(0.985);
  }
  [dir="rtl"] .side-panel-enter-from,
  [dir="rtl"] .side-panel-leave-to {
    transform: translateY(12px) scale(0.985);
  }
}

/* Multi-forward success: small glass toast at the bottom of the shell */
.fwd-glass-toast {
  position: fixed;
  z-index: 2000000600;
  left: 50%;
  bottom: max(18px, env(safe-area-inset-bottom, 0px));
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 10px;
  max-width: min(92vw, 360px);
  padding: 10px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.72);
  -webkit-backdrop-filter: blur(18px) saturate(1.25);
  backdrop-filter: blur(18px) saturate(1.25);
  border: 1px solid rgba(0, 0, 0, 0.06);
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.12);
  pointer-events: none;
}

.dark .fwd-glass-toast {
  background: rgba(30, 44, 58, 0.78);
  border-color: rgba(255, 255, 255, 0.1);
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.35);
}

.fwd-glass-toast__text {
  font-size: 13px;
  font-weight: 600;
  color: #111827;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.exit-blocked-toast {
  position: fixed;
  z-index: 2000000600;
  left: 50%;
  bottom: max(18px, env(safe-area-inset-bottom, 0px));
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: min(92vw, 390px);
  padding: 12px 14px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.84);
  -webkit-backdrop-filter: blur(24px) saturate(1.7);
  backdrop-filter: blur(24px) saturate(1.7);
  border: 1px solid rgba(255, 255, 255, 0.6);
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.18);
  color: #0f172a;
}

.dark .exit-blocked-toast {
  background: rgba(26, 37, 50, 0.88);
  border-color: rgba(255, 255, 255, 0.12);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.48);
  color: #f1f5f9;
}

.exit-blocked-toast__text {
  font-size: 12.5px;
  line-height: 1.5;
  font-weight: 500;
}

.exit-blocked-toast__actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.exit-blocked-toast__btn {
  border: 0;
  border-radius: 10px;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  background: var(--tg-blue, #3390ec);
  color: var(--tg-on-accent, #ffffff);
}

.exit-blocked-toast__close {
  border: 0;
  border-radius: 9999px;
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  background: rgba(148, 163, 184, 0.16);
  color: inherit;
}

.dark .fwd-glass-toast__text {
  color: #f3f4f6;
}

.fwd-glass-toast__timer {
  flex-shrink: 0;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.15);
  color: var(--tg-blue, #3390ec);
}

.dark .fwd-glass-toast__timer {
  background: rgba(var(--tg-blue-rgb, 106, 178, 242), 0.18);
  color: var(--tg-blue-dark, #6ab2f2);
}

.fwd-glass-toast-enter-active,
.fwd-glass-toast-leave-active {
  transition: opacity var(--tg-dur-normal, 200ms) ease,
    transform var(--tg-dur-med, 240ms) var(--tg-ease-out, cubic-bezier(0.22, 1, 0.36, 1));
}

.fwd-glass-toast-enter-from,
.fwd-glass-toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(14px) scale(0.96);
}

.delete-undo-toast {
  pointer-events: auto !important;
  width: max-content;
  max-width: min(94vw, 400px);
  gap: 12px;
  padding: 9px 12px;
  border-radius: 18px;
  border: none !important;
  background: rgba(255, 255, 255, 0.72);
  -webkit-backdrop-filter: blur(32px) saturate(1.9);
  backdrop-filter: blur(32px) saturate(1.9);
  box-shadow: 0 14px 36px rgba(15, 23, 42, 0.18);
}

.dark .delete-undo-toast {
  background: rgba(28, 36, 47, 0.72);
  border: none !important;
  box-shadow: 0 16px 42px rgba(0, 0, 0, 0.45);
}

.delete-undo-ring {
  position: relative;
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--tg-blue, #3390ec);
}

.dark .delete-undo-ring {
  color: var(--tg-blue-dark, #6ab2f2);
}

.delete-undo-num {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 800;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.delete-undo-btn {
  flex-shrink: 0;
  cursor: pointer;
  border: none;
  padding: 6px 14px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 700;
  color: var(--tg-blue, #3390ec);
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.14);
  transition: background-color 0.15s ease, transform 0.12s ease;
}

.delete-undo-btn:hover {
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.22);
}

.delete-undo-btn:active {
  transform: scale(0.95);
}

.dark .delete-undo-btn {
  color: var(--tg-blue-dark, #6ab2f2);
  background: rgba(var(--tg-blue-rgb, 106, 178, 242), 0.18);
}

.dark .delete-undo-btn:hover {
  background: rgba(var(--tg-blue-rgb, 106, 178, 242), 0.28);
}

.chat-peek-backdrop {
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(18px) saturate(1.25);
  -webkit-backdrop-filter: blur(18px) saturate(1.25);
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.chat-peek-card {
  background: #0e1621;
  border: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.chat-peek-menu {
  background: #ffffff !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  border: 0 !important;
  border-radius: 14px !important;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.16) !important;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.dark .chat-peek-menu {
  background: #17212b !important;
  border: 0 !important;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45) !important;
}

.chat-peek-card .messenger-bg-fixed {
  position: absolute !important;
  inset: 0 !important;
}

.chat-peek-pop-enter-active {
  transition: opacity 200ms ease;
}
.chat-peek-pop-leave-active {
  transition: opacity 170ms ease;
}
.chat-peek-pop-enter-from,
.chat-peek-pop-leave-to {
  opacity: 0;
}

.chat-peek-pop-enter-active .chat-peek-card {
  transition: transform 300ms cubic-bezier(0.34, 1.45, 0.64, 1), opacity 200ms ease;
}
.chat-peek-pop-leave-active .chat-peek-card {
  transition: transform 170ms cubic-bezier(0.4, 0, 1, 1), opacity 160ms ease;
}
.chat-peek-pop-enter-from .chat-peek-card {
  opacity: 0;
  transform: scale(0.84) translateY(10px);
}
.chat-peek-pop-leave-to .chat-peek-card {
  opacity: 0;
  transform: scale(0.9) translateY(6px);
}

.chat-peek-pop-enter-active .chat-peek-menu {
  transition: transform 280ms cubic-bezier(0.34, 1.35, 0.64, 1) 35ms, opacity 190ms ease 35ms;
}
.chat-peek-pop-leave-active .chat-peek-menu {
  transition: transform 150ms ease, opacity 140ms ease;
}
.chat-peek-pop-enter-from .chat-peek-menu {
  opacity: 0;
  transform: scale(0.88) translateY(-8px);
}
.chat-peek-pop-leave-to .chat-peek-menu {
  opacity: 0;
  transform: scale(0.92) translateY(-4px);
}
</style>

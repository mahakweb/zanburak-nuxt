<template>
  <div :data-mid="message.id" :data-gutter-menu="gutterMenuEnabled ? '1' : null" :class="[
    'msg-row relative flex w-full',
    tight ? 'msg-row--tight' : 'msg-row--loose',
    isSingleEmojiOnly ? 'msg-row--big-emoji' : '',
    isSticker ? 'msg-row--sticker' : '',
    selectionMode ? 'cursor-pointer' : '',
    searchCurrent ? 'msg-search-current' : '',
  ]" @click="onRootClick" @touchstart.passive="onTouchStart" @touchend="onTouchEnd" @touchmove.passive="onTouchMove" @touchcancel="onTouchCancel">
    <!-- Selection tint: absolute overlay — never changes row metrics -->
    <div
      v-show="selectionMode && selected"
      class="msg-select-tint pointer-events-none absolute inset-y-0 inset-x-[-8px] rounded-lg"
      aria-hidden="true"
    />

    <!-- Selection circle: overlay rail — no flex/layout shift -->
    <button
      type="button"
      class="msg-select-circle"
      :class="{ 'is-on': selectionMode, 'is-selected': selected, 'is-mine': isMine }"
      :tabindex="selectionMode ? 0 : -1"
      :aria-hidden="!selectionMode"
      :aria-pressed="selected"
      :aria-label="$t('messenger.select')"
      @click.stop="$emit('toggle-select', message.id)"
    >
      <SolarIcon v-if="selected" name="check" class="msg-select-check" />
    </button>

    <div
      :class="[
        'msg-row-body flex-1 flex items-end gap-2.5 min-w-0 relative',
        isMine ? 'justify-end is-mine' : 'justify-start',
        selectionMode ? 'is-selecting' : '',
      ]"
    >
      <!-- Avatar column: fixed-width gutter only — avatar is absolute so its
           height never stretches the row / opens a gap above the bubble. -->
      <div v-if="!isMine && showAvatarColumn" :class="avatarColumnClass">
        <button
          v-if="showAvatar && avatarUser"
          type="button"
          class="msg-avatar-btn"
          :aria-label="$t('messenger.profilePhoto')"
          @click.stop="onAvatarClick"
        >
          <MessengerAvatar :user="avatarUser" size="xs" />
        </button>
      </div>

      <!-- Reply hint revealed while swiping (Telegram-style progress ring). -->
      <span
        v-if="swipeActive"
        class="msg-reply-fab pointer-events-none"
        :class="{
          'is-armed': swipeProgress >= 1,
          'is-pulse': swipePulse,
        }"
        :style="replyIconStyle"
        aria-hidden="true"
      >
        <svg class="msg-reply-ring" viewBox="0 0 40 40" aria-hidden="true">
          <circle class="msg-reply-ring-track" cx="20" cy="20" r="16" />
          <circle
            class="msg-reply-ring-prog"
            cx="20"
            cy="20"
            r="16"
            :style="{ strokeDashoffset: replyRingOffset }"
          />
        </svg>
        <span class="msg-reply-orb">
          <SolarIcon name="replyBold" class="msg-reply-ico" />
        </span>
      </span>

      <!-- Empty side (mine): tap opens context — opposite of the bubble, not on the card. -->
      <button
        v-if="gutterMenuEnabled && isMine"
        type="button"
        class="msg-gutter-hit"
        aria-label="message menu"
        @click.stop="onGutterMenu"
      />

      <div data-msg-bubble @contextmenu.prevent="onContextMenu" :style="bubbleSwipeStyle" :class="[
          'relative msg-bubble-text-size',
          (isFullBleedMedia || isSticker)
            ? (isFullBleedMedia && hasMediaCaption
              ? 'w-full max-w-[320px]'
              : (isFullBleedMedia ? 'w-min max-w-[82%] sm:max-w-[70%]' : 'w-fit max-w-[82%] sm:max-w-[70%]'))
            : (hasLinkPreview ? 'max-w-[82%] sm:max-w-[380px]' : 'max-w-[82%] sm:max-w-[70%]'),
          (isSingleEmojiOnly || isSticker)
            ? 'bg-transparent text-gray-900 dark:text-gray-100 p-0'
            : (isFullBleedMedia ? 'p-0.5' : (tight ? 'px-3 py-1' : 'px-3 py-1.5')),
          !isSingleEmojiOnly && !isSticker && (isMine
            ? 'msg-bubble-mine text-gray-900 dark:text-gray-100'
            : 'msg-bubble-other text-gray-900 dark:text-gray-100'),
          !isSingleEmojiOnly && !isSticker ? bubbleShape : '',
          isSticker ? 'msg-sticker-bubble' : '',
        ]">
        <!-- Telegram-style tail on the last bubble of a group (must stay outside overflow clip). -->
        <span v-if="hasTail && !isSticker" :class="[
          'msg-tail absolute bottom-[1px] w-[12px] h-[15px] pointer-events-none z-[2]',
          isMine ? 'msg-tail-mine' : 'msg-tail-other',
        ]">
        <svg class="w-4 h-4 block transform rtl:scale-x-[-1]" fill="none" viewBox="0 0 20 20">
          <path
            d="M20 20 V6 C20 10 18 13 16 15 C14.5 16.5 13 17.5 12 18 C10.8 18.5 10 18.8 10 19.4 C10 20 11 20 13 20 Z"
            fill="currentColor" />
        </svg>
        </span>

        <div
          v-if="forwardedFromName"
          data-forward-preview
          class="msg-fwd"
          :class="{
            'is-tappable': forwardTapEnabled,
            'msg-fwd--padded': forwardNeedsPad,
          }"
          @click.stop="onForwardHeaderTap"
        >
          <div class="msg-fwd-row">
            <SolarIcon name="forwardBold" class="msg-fwd-icon" />
            <span class="msg-fwd-label">{{ $t('messenger.forwardedFrom') }}</span>
          </div>
          <button
            type="button"
            class="msg-fwd-name"
            dir="auto"
            :tabindex="forwardTapEnabled ? 0 : -1"
            :aria-disabled="!forwardTapEnabled"
            @click.stop="onForwardHeaderTap"
          >{{ forwardedFromName }}</button>
        </div>

        <button
          v-else-if="channelHeader"
          type="button"
          :class="[
            'block text-start text-[13px] font-bold text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)] truncate max-w-full hover:underline',
            isFullBleedMedia ? 'px-2 pt-1.5 pb-1' : 'mb-px',
          ]"
          @click.stop="onChannelHeaderTap"
        >
          {{ channelHeader }}
        </button>

        <div
          v-else-if="senderLabel"
          :class="[
            'text-[12px] font-bold truncate',
            isFullBleedMedia ? 'px-2 pt-1.5 pb-1' : 'mb-px',
          ]"
          :style="{ color: senderColor }"
        >
          {{ senderLabel }}
        </div>

        <ReplyQuotePreview
          v-if="message.reply_to"
          data-reply-preview
          :class="isFullBleedMedia ? 'mx-2 mt-1 mb-1' : 'mb-1'"
          :message="message.reply_to"
          :show-title="!!message.reply_show_title"
          :embedded="true"
          @click.stop="onReplyTap"
        />

        <!-- Call log bubble (Telegram-style incoming / outgoing / missed / rejected) -->
        <div
          v-if="isCallLog"
          class="msg-call-card"
          role="button"
          tabindex="0"
          @click.stop="onCallBubbleTap"
          @keydown.enter.prevent="onCallBubbleTap"
        >
          <span
            class="msg-call-badge"
            :class="callLogIsMissedOrRejected ? 'is-danger' : (isMine ? 'is-mine' : 'is-other')"
            aria-hidden="true"
          >
            <SolarIcon :name="callLogData.call_type === 'video' ? 'videoLinear' : 'phone'" class="w-5 h-5" />
          </span>

          <div class="msg-call-info">
            <div class="msg-call-title">{{ callLogTitle }}</div>
            <div class="msg-call-sub">
              <span
                class="msg-call-arrow"
                :class="callLogIsMissedOrRejected ? 'text-rose-500' : 'text-emerald-500'"
                aria-hidden="true"
              >{{ isMine ? '↗' : '↙' }}</span>
              <span>{{ callLogSubtitle }}</span>
            </div>
          </div>

          <MessageMetaBadge
            variant="bubble"
            :stacked="false"
            :interactive="!static && !selectionMode"
            :is-mine="isMine"
            :pinned="pinned"
            :formatted-time="formattedTime"
            :show-pending-clock="false"
            :show-send-ticks="false"
            :is-read="!!message.read_at"
            :is-delivered="!!message.delivered_at"
            @menu-tap="onMetaMenuTap"
          />
        </div>

        <!-- Location: padded bubble + inner rounded media (follows bubble curve, keeps حاشیه) -->
        <div v-else-if="isLocation" class="msg-body-stack">
          <div
            class="msg-media-clip msg-media-stage relative overflow-hidden w-[min(92vw,320px)] sm:w-[320px] max-w-full"
            :style="mediaClipStyle"
          >
            <button
              type="button"
              class="msg-location block w-full text-start p-0 border-0 bg-transparent cursor-pointer"
              @click.stop="onLocationOpen"
            >
              <LocationMapPreview
                :lat="locationLat"
                :lng="locationLng"
                :height="210"
              />
            </button>
            <MessageMetaBadge
              v-if="!hasMediaCaption"
              variant="overlay"
              :positioned="true"
              :interactive="true"
              :is-mine="isMine"
              :pinned="pinned"
              :edited="!!message.edited_at"
              :show-views="showViews"
              :views-label="viewsLabel"
              :post-author-label="postAuthorLabel"
              :formatted-time="formattedTime"
              :show-pending-clock="showPendingClock"
              :show-send-ticks="showSendTicks"
              :show-failed="showFailedAffordance"
              :is-read="!!message.read_at"
              :is-delivered="!!message.delivered_at"
              @menu-tap="onMetaMenuTap"
            />
          </div>
        </div>

        <!-- Media card (photo / video / voice / audio) -->
        <div
          v-else-if="isFile"
          class="msg-body-stack"
        >
          <DocumentMessageCard
            :message="message"
            :is-mine="isMine"
            :show-menu-btn="showFileMenuBtn"
            @open-link="onMediaLink"
            @open-lightbox="$emit('open-lightbox', $event)"
            @cancel-upload="$emit('cancel-upload', $event)"
            @open-menu="onMediaMenu"
          />
          <MessageMetaBadge
            v-if="!hideAudioBubbleMeta"
            variant="bubble"
            :stacked="true"
            :interactive="true"
            :is-mine="isMine"
            :pinned="pinned"
            :edited="!!message.edited_at"
            :show-views="showViews"
            :views-label="viewsLabel"
            :post-author-label="postAuthorLabel"
            :formatted-time="formattedTime"
            :show-pending-clock="showPendingClock"
            :show-send-ticks="showSendTicks"
            :show-failed="showFailedAffordance"
            :is-read="!!message.read_at"
            :is-delivered="!!message.delivered_at"
            @menu-tap="onMetaMenuTap"
          />
        </div>

        <div
          v-else-if="isSticker"
          class="msg-body-stack msg-sticker-frame"
        >
          <StickerMessageCard
            :message="message"
            :is-mine="isMine"
            :auto-unlock="true"
            :selection-mode="selectionMode"
            @open-pack="$emit('open-sticker-pack', $event)"
            @open-menu="onMediaMenu"
            @cancel-upload="$emit('cancel-upload', $event)"
          />
          <MessageMetaBadge
            variant="overlay"
            :is-mine="isMine"
            :pinned="pinned"
            :edited="!!message.edited_at"
            :show-views="showViews"
            :views-label="viewsLabel"
            :post-author-label="postAuthorLabel"
            :formatted-time="formattedTime"
            :show-pending-clock="showPendingClock"
            :show-send-ticks="showSendTicks"
            :show-failed="showFailedAffordance"
            :is-read="!!message.read_at"
            :is-delivered="!!message.delivered_at"
          />
        </div>

        <div
          v-else-if="isMedia"
          :class="[
            'msg-body-stack',
            isFullBleedMedia ? 'msg-media-frame' : '',
            isFullBleedMedia && hasMediaCaption ? 'has-caption' : '',
          ]"
        >
          <div
            :class="isFullBleedMedia ? 'msg-media-clip msg-media-stage overflow-hidden' : ''"
            :style="isFullBleedMedia ? mediaClipStyle : undefined"
          >
            <MediaMessageCard
              :message="message"
              :auto-unlock="mediaAutoUnlock"
              :auto-play="mediaAutoPlay"
              :is-mine="isMine"
              :flush="isFullBleedMedia"
              :hide-caption="isFullBleedMedia && hasMediaCaption"
              :round-media="isFullBleedMedia && hasMediaCaption"
              :show-menu-btn="showMediaMenuBtn"
              :pinned="pinned"
              :hide-inline-meta="hasMediaCaption || !!postAuthorLabel || showViews"
              @open-link="onMediaLink"
              @open-lightbox="$emit('open-lightbox', $event)"
              @cancel-upload="$emit('cancel-upload', $event)"
              @open-menu="onMediaMenu"
            >
              <template v-if="isFullBleedMedia && !hasMediaCaption" #overlay>
                <MessageMetaBadge
                  variant="overlay"
                  :positioned="true"
                  :interactive="true"
                  :is-mine="isMine"
                  :pinned="pinned"
                  :edited="!!message.edited_at"
                  :show-views="showViews"
                  :views-label="viewsLabel"
                  :post-author-label="postAuthorLabel"
                  :formatted-time="formattedTime"
                  :show-pending-clock="showPendingClock"
                  :show-send-ticks="showSendTicks"
                  :show-failed="showFailedAffordance"
                  :is-read="!!message.read_at"
                  :is-delivered="!!message.delivered_at"
                  @menu-tap="onMetaMenuTap"
                />
              </template>
            </MediaMessageCard>
          </div>
          <p
            v-if="isFullBleedMedia && hasMediaCaption"
            class="msg-media-caption whitespace-pre-wrap break-words leading-snug"
            dir="auto"
          >
            <template v-for="(part, i) in bodyParts" :key="'mc'+i">
              <div
                v-if="part.type === 'codeblock'"
                class="msg-codeblock"
                :class="{ 'is-mine': isMine, 'is-copied': copiedCodeKey === 'mc'+i, 'is-scrolling': !!codeScrollState['mc'+i]?.scrolling }"
                dir="ltr"
                @touchstart.stop
                @touchmove.stop
                @touchend.stop
                @mouseenter="syncCodeScrollFromWrap($event, 'mc'+i)"
                @click.stop="copyCodeBlock(part.text, 'mc'+i)"
              >
                <pre class="msg-codeblock-pre" @scroll.passive="onCodeScroll($event, 'mc'+i)"><code><template v-for="(seg, j) in highlightSegs(part.text)" :key="'mcc'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else><span v-for="(tok, t) in tokenizeCode(seg.text)" :key="'mct'+t" :class="'tok-' + tok.kind">{{ tok.text }}</span></template></template></code></pre>
                <span
                  v-if="codeScrollState['mc'+i]?.hShow"
                  class="msg-code-bar-h"
                  aria-hidden="true"
                  @pointerdown.stop.prevent="onCodeBarDrag($event, 'mc'+i, 'h')"
                  @click.stop
                >
                  <span class="msg-code-bar-thumb" :style="{ left: `${codeScrollState['mc'+i].hLeftPct}%`, width: `${codeScrollState['mc'+i].hWidthPct}%` }" />
                </span>
                <span
                  v-if="codeScrollState['mc'+i]?.vShow"
                  class="msg-code-bar-v"
                  aria-hidden="true"
                  @pointerdown.stop.prevent="onCodeBarDrag($event, 'mc'+i, 'v')"
                  @click.stop
                >
                  <span class="msg-code-bar-thumb" :style="{ top: `${codeScrollState['mc'+i].vTopPct}%`, height: `${codeScrollState['mc'+i].vHeightPct}%` }" />
                </span>
              </div>
              <code
                v-else-if="part.type === 'code'"
                class="msg-inline-code"
                :class="{ 'is-mine': isMine }"
                dir="auto"
              ><template v-for="(seg, j) in highlightSegs(part.text)" :key="'mci'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else>{{ seg.text }}</template></template></code>
              <blockquote
                v-else-if="part.type === 'quote'"
                class="msg-quoteblock"
                :class="{ 'is-mine': isMine }"
                :style="quoteBlockStyle"
                dir="auto"
              >
                <SolarIcon name="quote" class="msg-quoteblock-icon" />
                <template v-for="(qp, qi) in part.parts" :key="'mcq'+qi">
                  <code v-if="qp.type === 'code'" class="msg-inline-code" :class="{ 'is-mine': isMine }" dir="auto"><template v-for="(seg, j) in highlightSegs(qp.text)" :key="'mcqi'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else>{{ seg.text }}</template></template></code>
                  <a v-else-if="qp.type === 'link'" :href="qp.href" :class="['msg-body-link', formatClass(qp), qp.isMention ? 'msg-mention' : '']" rel="noopener noreferrer" @click="onBodyLinkClick(qp, $event)" @contextmenu.prevent.stop="onLinkContextMenu(qp, $event)"><template v-for="(seg, j) in highlightSegs(qp.text)" :key="'mcql'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else>{{ seg.text }}</template></template></a>
                  <span v-else-if="qp.styles && qp.styles.length" :class="formatClass(qp)"><template v-for="(seg, j) in highlightSegs(qp.text)" :key="'mcqs'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else><template v-for="(em, k) in splitEmojiSegments(seg.text)" :key="'mcqe'+k"><img v-if="em.emoji" :src="emojiImgUrl(em.text)" :alt="em.text" class="tg-inline-emoji" loading="lazy" decoding="async" draggable="false" @error="onEmojiImgError($event, em.text)" /><template v-else>{{ em.text }}</template></template></template></template></span>
                  <template v-else><template v-for="(seg, j) in highlightSegs(qp.text)" :key="'mcqt'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else><template v-for="(em, k) in splitEmojiSegments(seg.text)" :key="'mcqte'+k"><img v-if="em.emoji" :src="emojiImgUrl(em.text)" :alt="em.text" class="tg-inline-emoji" loading="lazy" decoding="async" draggable="false" @error="onEmojiImgError($event, em.text)" /><template v-else>{{ em.text }}</template></template></template></template></template>
                </template>
              </blockquote>
              <a
                v-else-if="part.type === 'link'"
                :href="part.href"
                class="msg-body-link"
                rel="noopener noreferrer"
                @click="onBodyLinkClick(part, $event)"
                @contextmenu.prevent.stop="onLinkContextMenu(part, $event)"
              ><template v-for="(seg, j) in highlightSegs(part.text)" :key="'mcs'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else><template v-for="(em, k) in splitEmojiSegments(seg.text)" :key="'e'+k"><img v-if="em.emoji" :src="emojiImgUrl(em.text)" :alt="em.text" :class="'tg-inline-emoji'" loading="lazy" decoding="async" draggable="false" @error="onEmojiImgError($event, em.text)" /><template v-else>{{ em.text }}</template></template></template></template></a>
              <span v-else-if="part.styles && part.styles.length" :class="formatClass(part)"><template v-for="(seg, j) in highlightSegs(part.text)" :key="'mcs'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else><template v-for="(em, k) in splitEmojiSegments(seg.text)" :key="'e'+k"><img v-if="em.emoji" :src="emojiImgUrl(em.text)" :alt="em.text" :class="'tg-inline-emoji'" loading="lazy" decoding="async" draggable="false" @error="onEmojiImgError($event, em.text)" /><template v-else>{{ em.text }}</template></template></template></template></span>
              <template v-else><template v-for="(seg, j) in highlightSegs(part.text)" :key="'mcs'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else><template v-for="(em, k) in splitEmojiSegments(seg.text)" :key="'e'+k"><img v-if="em.emoji" :src="emojiImgUrl(em.text)" :alt="em.text" :class="'tg-inline-emoji'" loading="lazy" decoding="async" draggable="false" @error="onEmojiImgError($event, em.text)" /><template v-else>{{ em.text }}</template></template></template></template></template>
            </template>
          </p>
          <MessageMetaBadge
            v-if="(!isFullBleedMedia || hasMediaCaption) && !hideAudioBubbleMeta"
            variant="bubble"
            :stacked="true"
            :media-caption="isFullBleedMedia || hasMediaCaption"
            :is-mine="isMine"
            :pinned="pinned"
            :edited="!!message.edited_at"
            :show-views="showViews"
            :views-label="viewsLabel"
            :post-author-label="postAuthorLabel"
            :formatted-time="formattedTime"
            :show-pending-clock="showPendingClock"
            :show-send-ticks="showSendTicks"
            :show-failed="showFailedAffordance"
            :is-read="!!message.read_at"
            :is-delivered="!!message.delivered_at"
          />
        </div>

        <div v-else :class="[
          metaStacked ? 'msg-body-stack' : 'msg-body-float',
          isSingleEmojiOnly ? 'msg-body--big-emoji' : '',
          isSingleEmojiOnly && isMine ? 'is-mine-emoji' : '',
        ]">
          <p
            :class="[
              'msg-body-text whitespace-pre-wrap break-words',
              isSingleEmojiOnly ? 'msg-body-text--big-emoji' : 'leading-snug',
              isSingleEmojiOnly && emojiSpinning ? 'is-spinning' : '',
            ]"
            dir="auto"
            @click="onBigEmojiClick"
            @animationend="onBigEmojiAnimationEnd"
          >
            <template v-for="(part, i) in bodyParts" :key="i">
              <div
                v-if="part.type === 'codeblock'"
                class="msg-codeblock"
                :class="{ 'is-mine': isMine, 'is-copied': copiedCodeKey === 'b'+i, 'is-scrolling': !!codeScrollState['b'+i]?.scrolling }"
                dir="ltr"
                @touchstart.stop
                @touchmove.stop
                @touchend.stop
                @mouseenter="syncCodeScrollFromWrap($event, 'b'+i)"
                @click.stop="copyCodeBlock(part.text, 'b'+i)"
              >
                <pre class="msg-codeblock-pre" @scroll.passive="onCodeScroll($event, 'b'+i)"><code><template v-for="(seg, j) in highlightSegs(part.text)" :key="'bc'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else><span v-for="(tok, t) in tokenizeCode(seg.text)" :key="'bt'+t" :class="'tok-' + tok.kind">{{ tok.text }}</span></template></template></code></pre>
                <span
                  v-if="codeScrollState['b'+i]?.hShow"
                  class="msg-code-bar-h"
                  aria-hidden="true"
                  @pointerdown.stop.prevent="onCodeBarDrag($event, 'b'+i, 'h')"
                  @click.stop
                >
                  <span class="msg-code-bar-thumb" :style="{ left: `${codeScrollState['b'+i].hLeftPct}%`, width: `${codeScrollState['b'+i].hWidthPct}%` }" />
                </span>
                <span
                  v-if="codeScrollState['b'+i]?.vShow"
                  class="msg-code-bar-v"
                  aria-hidden="true"
                  @pointerdown.stop.prevent="onCodeBarDrag($event, 'b'+i, 'v')"
                  @click.stop
                >
                  <span class="msg-code-bar-thumb" :style="{ top: `${codeScrollState['b'+i].vTopPct}%`, height: `${codeScrollState['b'+i].vHeightPct}%` }" />
                </span>
              </div>
              <code
                v-else-if="part.type === 'code'"
                class="msg-inline-code"
                :class="{ 'is-mine': isMine }"
                dir="auto"
              ><template v-for="(seg, j) in highlightSegs(part.text)" :key="'bi'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else>{{ seg.text }}</template></template></code>
              <blockquote
                v-else-if="part.type === 'quote'"
                class="msg-quoteblock"
                :class="{ 'is-mine': isMine }"
                :style="quoteBlockStyle"
                dir="auto"
              >
                <SolarIcon name="quote" class="msg-quoteblock-icon" />
                <template v-for="(qp, qi) in part.parts" :key="'bq'+qi">
                  <code v-if="qp.type === 'code'" class="msg-inline-code" :class="{ 'is-mine': isMine }" dir="auto"><template v-for="(seg, j) in highlightSegs(qp.text)" :key="'bqi'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else>{{ seg.text }}</template></template></code>
                  <a v-else-if="qp.type === 'link'" :href="qp.href" :class="['msg-body-link', formatClass(qp), qp.isMention ? 'msg-mention' : '']" rel="noopener noreferrer" @click="onBodyLinkClick(qp, $event)" @contextmenu.prevent.stop="onLinkContextMenu(qp, $event)"><template v-for="(seg, j) in highlightSegs(qp.text)" :key="'bql'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else>{{ seg.text }}</template></template></a>
                  <span v-else-if="qp.styles && qp.styles.length" :class="formatClass(qp)"><template v-for="(seg, j) in highlightSegs(qp.text)" :key="'bqs'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else><template v-for="(em, k) in splitEmojiSegments(seg.text)" :key="'bqe'+k"><img v-if="em.emoji" :src="emojiImgUrl(em.text)" :alt="em.text" class="tg-inline-emoji" loading="lazy" decoding="async" draggable="false" @error="onEmojiImgError($event, em.text)" /><template v-else>{{ em.text }}</template></template></template></template></span>
                  <template v-else><template v-for="(seg, j) in highlightSegs(qp.text)" :key="'bqt'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else><template v-for="(em, k) in splitEmojiSegments(seg.text)" :key="'bqte'+k"><img v-if="em.emoji" :src="emojiImgUrl(em.text)" :alt="em.text" class="tg-inline-emoji" loading="lazy" decoding="async" draggable="false" @error="onEmojiImgError($event, em.text)" /><template v-else>{{ em.text }}</template></template></template></template></template>
                </template>
              </blockquote>
              <a
                v-else-if="part.type === 'link'"
                :href="part.href"
                :class="['msg-body-link', formatClass(part), part.isMention ? 'msg-mention' : '']"
                rel="noopener noreferrer"
                @click="onBodyLinkClick(part, $event)"
                @contextmenu.prevent.stop="onLinkContextMenu(part, $event)"
              ><template v-for="(seg, j) in highlightSegs(part.text)" :key="'s'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else><template v-for="(em, k) in splitEmojiSegments(seg.text)" :key="'e'+k"><span v-if="em.emoji && isSingleEmojiOnly" class="tg-big-emoji-glyph">{{ em.text }}</span><img v-else-if="em.emoji" :src="emojiImgUrl(em.text)" :alt="em.text" class="tg-inline-emoji" loading="lazy" decoding="async" draggable="false" @error="onEmojiImgError($event, em.text)" /><template v-else>{{ em.text }}</template></template></template></template></a>
              <span
                v-else-if="part.styles && part.styles.length"
                :class="formatClass(part)"
              ><template v-for="(seg, j) in highlightSegs(part.text)" :key="'s'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else><template v-for="(em, k) in splitEmojiSegments(seg.text)" :key="'e'+k"><span v-if="em.emoji && isSingleEmojiOnly" class="tg-big-emoji-glyph">{{ em.text }}</span><img v-else-if="em.emoji" :src="emojiImgUrl(em.text)" :alt="em.text" class="tg-inline-emoji" loading="lazy" decoding="async" draggable="false" @error="onEmojiImgError($event, em.text)" /><template v-else>{{ em.text }}</template></template></template></template></span>
              <template v-else><template v-for="(seg, j) in highlightSegs(part.text)" :key="'s'+j"><mark v-if="seg.hit" class="msg-search-hit">{{ seg.text }}</mark><template v-else><template v-for="(em, k) in splitEmojiSegments(seg.text)" :key="'e'+k"><span v-if="em.emoji && isSingleEmojiOnly" class="tg-big-emoji-glyph">{{ em.text }}</span><img v-else-if="em.emoji" :src="emojiImgUrl(em.text)" :alt="em.text" class="tg-inline-emoji" loading="lazy" decoding="async" draggable="false" @error="onEmojiImgError($event, em.text)" /><template v-else>{{ em.text }}</template></template></template></template></template>
            </template>
          </p>

          <LinkPreviewCard
            v-if="firstBodyLink && linkPreview"
            :preview="linkPreview"
            :href="firstBodyLink"
            :is-mine="isMine"
            @open="onBodyLinkClick({ href: firstBodyLink }, $event)"
            @context="onLinkContextMenu({ href: firstBodyLink, text: firstBodyLink }, $event)"
          />

          <!-- Channel: always bottom row. Others: float beside text, wrap down if needed. -->
          <MessageMetaBadge
            :variant="isSingleEmojiOnly ? 'overlay' : 'bubble'"
            :inline="!metaStacked"
            :stacked="metaStacked && !isSingleEmojiOnly"
            :is-mine="isMine"
            :pinned="pinned"
            :edited="!!message.edited_at"
            :show-views="showViews"
            :views-label="viewsLabel"
            :post-author-label="postAuthorLabel"
            :formatted-time="formattedTime"
            :show-pending-clock="showPendingClock"
            :show-send-ticks="showSendTicks"
            :show-failed="showFailedAffordance"
            :is-read="!!message.read_at"
            :is-delivered="!!message.delivered_at"
          />
        </div>
      </div>

      <!-- Empty side (incoming): tap opens context — opposite of the bubble. -->
      <button
        v-if="gutterMenuEnabled && !isMine"
        type="button"
        class="msg-gutter-hit"
        aria-label="message menu"
        @click.stop="onGutterMenu"
      />

      <!-- Own-message avatar: desktop only — absolute in gutter, same as peer -->
      <div v-if="isMine && showAvatarColumn" :class="avatarColumnClass">
        <div v-if="showAvatar && avatarUser" class="msg-avatar-btn msg-avatar-btn--static">
          <MessengerAvatar :user="avatarUser" size="xs" />
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { useMessengerStore } from '@/stores/messenger'
import { mapState } from 'pinia'
import MessengerAvatar from './MessengerAvatar.vue';
import LocationMapPreview from './LocationMapPreview.vue';
import MediaMessageCard from './MediaMessageCard.vue';
import StickerMessageCard from './StickerMessageCard.vue';
import DocumentMessageCard from './DocumentMessageCard.vue';
import ReplyQuotePreview from './ReplyQuotePreview.vue';
import MessageMetaBadge from './MessageMetaBadge.vue';
import SolarIcon from './SolarIcon.vue';
import { shapeUiDigits } from './appearance';
import { useAuthStore } from '@/stores/auth';
import { CLOCK_REVEAL_MS } from './sendPipeline';
import { classifyMessageHref, extractFirstLink } from './messageLinks';
import { fetchLinkPreview, getCachedLinkPreview } from './linkPreview';
import LinkPreviewCard from './LinkPreviewCard.vue';
import { formatMessageBody, stripFormatMarkers, tokenizeCodeSnippet } from './messageFormat';
import { openLocationInMaps } from './geolocation';
import { isMediaType } from './mediaHelpers';
import {
  parseCallLogData,
  isCallLogFailedOrMissed,
  getCallLogTitle,
  getCallLogSubtitle,
} from './callLogHelpers';
import { splitHighlight } from './textHelpers';
import { splitEmojiSegments, emojiImgUrl, onEmojiImgError } from './emojiRender';
import { loadChatAppearance } from './appearance';
import { isAutoDownloadEnabled, isAutoPlayEnabled } from './autoDownloadSettings';
import { peerDisplayName } from '@/utils/messengerPeerName';
import {
  LONG_PRESS_MS,
  SWIPE_REPLY_THRESHOLD,
  TG_EASE_OUT,
  tgTransformTransition,
} from './motion';

export default {
  setup() { return { authStore: useAuthStore() }; },
  inject: {
    consumeChatAccessoryTap: { default: null },
  },
  components: {
    MessengerAvatar,
    LocationMapPreview,
    MediaMessageCard,
    StickerMessageCard,
    DocumentMessageCard,
    ReplyQuotePreview,
    MessageMetaBadge,
    SolarIcon,
    LinkPreviewCard,
  },
  props: {
    message: { type: Object, required: true },
    isMine: { type: Boolean, default: false },
    selectionMode: { type: Boolean, default: false },
    selected: { type: Boolean, default: false },
    groupPos: { type: String, default: 'single' }, // single | first | middle | last
    tight: { type: Boolean, default: false },
    showAvatar: { type: Boolean, default: false },
    avatarUser: { type: Object, default: null },
    pinned: { type: Boolean, default: false },
    /** group | channel | private | saved — drives sender / channel chrome */
    chatType: { type: String, default: 'private' },
    chatTitle: { type: String, default: '' },
    showSenderName: { type: Boolean, default: false },
    // Read-only rendering (e.g. inside the pinned-messages sheet): no context
    // menu, swipe, long-press or selection — a plain click emits `bubble-click`.
    static: { type: Boolean, default: false },
    /** Active in-chat search term — highlights matching spans in the body. */
    highlightQuery: { type: String, default: '' },
    /** True when this message is the currently selected search hit. */
    searchCurrent: { type: Boolean, default: false },
  },
  emits: ['edit', 'delete', 'context', 'link-context', 'reply', 'toggle-select', 'enter-select', 'avatar-click', 'forward-tap', 'forward-chat-tap', 'channel-tap', 'scroll-to-reply', 'bubble-click', 'retry', 'open-link', 'cancel-upload', 'open-lightbox', 'open-sticker-pack', 'call-again'],
  data() {
    return {
      lpTimer: null,
      lpStartPos: null,
      lpFired: false,
      lpOnWave: false,
      touchMoved: false,
      suppressTapUntil: 0,
      // Swipe-to-reply state.
      swipeX: 0,
      swiping: false,
      swipeReleasing: false,
      swipeReleaseTimer: null,
      swipePulse: false,
      swipeArmedFired: false,
      swipePulseTimer: null,
      // Ticks while pending so stalePending can become true without a store update.
      pendingTick: Date.now(),
      pendingTickTimer: null,
      // Delay clock paint so fast wire-sends never flash clock (Telegram-like).
      clockReveal: false,
      clockRevealTimer: null,
      emojiSpinning: false,
      emojiSpinTimer: null,
      emojiDidAutoSpin: false,
      linkPreview: null,
      linkPreviewFor: '',
      copiedCodeKey: null,
      copiedCodeTimer: null,
      codeScrollState: {},
      codeScrollTimers: {},
      largeEmojiEnabled: loadChatAppearance().largeEmoji !== false,
    };
  },
  watch: {
    firstBodyLink: {
      immediate: true,
      handler(href) {
        if (!href || !/^https?:\/\//i.test(href)) {
          this.linkPreview = null;
          this.linkPreviewFor = '';
          return;
        }
        if (this.linkPreviewFor === href && this.linkPreview) return;
        this.linkPreviewFor = href;
        const cached = getCachedLinkPreview(href);
        if (cached) {
          this.linkPreview = cached;
          return;
        }
        this.linkPreview = null;
        fetchLinkPreview(href).then((p) => {
          if (this.firstBodyLink === href) this.linkPreview = p || null;
        }).catch(() => {});
      },
    },
    'message.pending': {
      immediate: true,
      handler() {
        this.syncPendingUi();
      },
    },
    'message.awaiting_server': {
      handler() {
        this.syncPendingUi();
      },
    },
    'message.send_status': {
      handler() {
        this.syncPendingUi();
      },
    },
  },
  mounted() {
    if (typeof window !== 'undefined') {
      window.addEventListener('messenger-appearance-change', this.onAppearanceChange);
    }
    if (this.isSingleEmojiOnly && this.isMine && !this.emojiDidAutoSpin) {
      const t = this.message?.created_at ? new Date(this.message.created_at).getTime() : 0;
      const fresh = this.message?.pending || (t && (Date.now() - t) < 2500);
      if (fresh) this.$nextTick(() => this.playBigEmojiSpin({ force: true }));
    }
  },
  computed: {
    ...mapState(useMessengerStore, ['settings']),
    ...mapState(useMessengerStore, ['contactNameByUserId']),
    /** Pending longer than ~20s unlocks retry menu (still shows clock until failed). */
    stalePending() {
      if (!this.message?.pending && this.message?.send_status !== 'queued' && this.message?.send_status !== 'sending') {
        return false;
      }
      if (this.message?.failed) return false;
      const t = Date.parse(this.message.created_at || '');
      const now = this.pendingTick || Date.now();
      if (!Number.isFinite(t)) return true;
      // Large media uploads can legitimately run >20s; don't paint a false red !
      // while the upload is actively sending.
      const limitMs = (this.isMedia && this.message?.send_status === 'sending') ? 360000 : 20000;
      return (now - t) > limitMs;
    },
    /** Show the failed ! affordance for confirmed failures, failed send_status, or stale (>20s) pending rows. */
    showFailedAffordance() {
      return !!(
        this.message?.failed
        || this.message?.send_status === 'failed'
        || this.stalePending
      );
    },
    isPendingLike() {
      if (this.showFailedAffordance) return false;
      // Wire-sent on live WS: awaiting_server + !pending → show single check, not clock.
      if (this.message?.awaiting_server && !this.message?.pending) return false;
      if (this.message?.awaiting_server) return true;
      if (this.message?.pending) return true;
      const s = this.message?.send_status;
      return s === 'queued' || s === 'sending';
    },
    /**
     * Telegram order: clock (if slow) → single check → double.
     * Fast path: clock reveal is delayed so wire-sent wins first (no flash).
     */
    showPendingClock() {
      if (!this.isPendingLike) return false;
      return !!this.clockReveal;
    },
    /** Single/double checks — wire-sent (live WS) or durable server id. */
    showSendTicks() {
      if (this.message?.failed || this.showPendingClock) return false;
      // Still pending, clock not revealed yet — leave icon slot empty.
      if (this.isPendingLike) return false;
      // Live wire path: single check while awaiting durable id.
      if (this.message?.awaiting_server && !this.message?.pending) return true;
      const id = this.message?.id;
      const serverId = id != null && Number.isFinite(Number(id)) && Number(id) > 0
        && String(id) === String(Number(id));
      return serverId;
    },
    bodyParts() {
      return formatMessageBody(this.message?.body);
    },
    firstBodyLink() {
      if (this.isCallLog || this.isSticker || this.isLocation || this.isMedia || this.isSingleEmojiOnly) return '';
      if (this.message?.meta?.no_link_preview) return '';
      return extractFirstLink(this.message?.body || '');
    },
    hasLinkPreview() {
      const p = this.linkPreview;
      return !!(this.firstBodyLink && p && (p.title || p.description || p.image));
    },
    /** Plain text body with format markers stripped — for single-emoji detection. */
    plainBodyText() {
      return String(stripFormatMarkers(this.message?.body || '') || '').trim();
    },
    /** One standalone emoji (Telegram big-emoji bubble). */
    isSingleEmojiOnly() {
      if (!this.largeEmojiEnabled) return false;
      if (this.isMedia || this.isLocation || this.isFile) return false;
      if (this.message?.reply_to || this.message?.forwarded_from) return false;
      const text = this.plainBodyText;
      if (!text) return false;
      // One emoji / emoji ZWJ sequence, optional variation selector — no other chars.
      try {
        const emojiOnly = /^(?:\p{Extended_Pictographic}|\p{Emoji_Presentation})(?:\uFE0F|\u200D(?:\p{Extended_Pictographic}|\p{Emoji_Presentation}))*$/u;
        return emojiOnly.test(text) && [...text].length <= 8;
      } catch (e) {
        return false;
      }
    },
    callLogData() {
      return parseCallLogData(this.message);
    },
    isCallLog() {
      return !!this.callLogData;
    },
    callLogIsMissedOrRejected() {
      return isCallLogFailedOrMissed(this.callLogData);
    },
    callLogTitle() {
      return getCallLogTitle(this.$t.bind(this), this.callLogData, this.isMine);
    },
    callLogSubtitle() {
      return getCallLogSubtitle(this.$t.bind(this), this.callLogData);
    },
    isLocation() {
      return this.message?.type === 'location'
        && Number.isFinite(Number(this.message?.meta?.lat))
        && Number.isFinite(Number(this.message?.meta?.lng));
    },
    isFile() {
      return this.message?.type === 'file';
    },
    isMedia() {
      if (this.message?.type === 'photo' && this.message?.meta?.sticker) return false;
      return isMediaType(this.message?.type) && !this.isFile;
    },
    /** Auto-download only when the matching setting is on (Telegram-style). */
    mediaAutoUnlock() {
      const m = this.message;
      if (!m) return false;
      if (!this.autoDownloadAllowed(m.type)) return false;
      if (m.is_encrypted || m.meta?.encrypted) {
        return !!(m._mediaKey && m._mediaIv && m._e2e_decrypted);
      }
      return !!(m.meta?.url && String(m.meta.url).includes('/messenger/media/'));
    },
    isAudioMessage() {
      const t = this.message?.type;
      return t === 'audio' || t === 'voice';
    },
    /** Empty gutter beside voice / file / full-bleed media opens the context menu. */
    gutterMenuEnabled() {
      return !this.static && (this.isAudioMessage || this.isFile || this.isFullBleedMedia || this.isSticker);
    },
    /** Audio/voice: inline meta lives inside MediaMessageCard unless caption / views / post author push it below. */
    hideAudioBubbleMeta() {
      if (!this.isAudioMessage) return false;
      return !this.hasMediaCaption && !this.postAuthorLabel && !this.showViews;
    },
    /** Photo / video / location fill the bubble; corners clip to bubbleShape (tail stays outside). */
    isFullBleedMedia() {
      if (this.isSticker) return false;
      if (this.isLocation) return true;
      const t = this.message?.type;
      return t === 'photo' || t === 'video';
    },
    /** Telegram-style sticker: photo with meta.sticker, no bubble chrome. */
    isSticker() {
      return this.message?.type === 'photo' && !!(this.message?.meta?.sticker);
    },
    /** Photo / video / music: Telegram-style ⋮ opens the message menu. */
    showMediaMenuBtn() {
      if (this.static || this.selectionMode || (this.message?.pending && !this.stalePending)) return false;
      const t = this.message?.type;
      return t === 'photo' || t === 'video' || t === 'audio';
    },
    /** File bubble ⋮ (same rules as media menu). */
    showFileMenuBtn() {
      if (this.static || this.selectionMode || (this.message?.pending && !this.stalePending)) return false;
      return this.isFile;
    },
    /** Caption under photo/video — empty body → time badge overlays the media.
     *  Location always overlays (body is auto coords, not a user caption). */
    hasMediaCaption() {
      if (this.isLocation) return false;
      return !!(this.message?.body || '').trim();
    },
    /**
     * Uniform inner media radius (rounded-2xl − p-0.5 ≈ 12px).
     * Keep all corners equally round — no sharp tail corner on the media itself.
     */
    mediaClipStyle() {
      const r = 'max(2px, calc(var(--msg-bubble-radius, 16px) - 2px))';
      const hasHeaderAbove = Boolean(
        this.forwardedFromName || this.channelHeader || this.senderLabel || this.message?.reply_to
      );
      const topR = hasHeaderAbove ? '6px' : r;
      const botBase = this.hasMediaCaption ? '6px' : r;
      const tailCorner = this.hasTail && !this.hasMediaCaption;
      const botStart = tailCorner && !this.isMine ? '3px' : botBase;
      const botEnd = tailCorner && this.isMine ? '3px' : botBase;
      return {
        borderStartStartRadius: topR,
        borderStartEndRadius: topR,
        borderEndStartRadius: botStart,
        borderEndEndRadius: botEnd,
      };
    },
    /** Soft pill like Telegram; all corners rounded (not clipped sharp to the tail). */
    mediaTimeBadgeStyle() {
      return { borderRadius: '10px' };
    },
    locationLat() {
      return Number(this.message?.meta?.lat);
    },
    locationLng() {
      return Number(this.message?.meta?.lng);
    },
    swipeActive() {
      return this.swiping || this.swipeX !== 0 || this.swipeReleasing || this.swipePulse;
    },
    /** 0..1 progress toward the reply threshold (Telegram ~56px). */
    swipeProgress() {
      return Math.min(1, Math.abs(this.swipeX) / SWIPE_REPLY_THRESHOLD);
    },
    replyRingOffset() {
      const c = 2 * Math.PI * 16;
      return c * (1 - this.swipeProgress);
    },
    fwdChat() {
      return this.message.forward_from_chat || this.message.meta?.fwd_chat || null;
    },
    // The forwarded sender controls whether tapping their name opens a chat.
    // Default ON when the flag is absent (Telegram-like).
    forwardTapEnabled() {
      if (this.fwdChat?.id) return true;
      const u = this.message.forwarded_from;
      if (!u) return false;
      if (u.forward_tap_to_chat === false || u.forward_tap_to_chat === 0) return false;
      return true;
    },
    /** Original peer / channel title shown under the “Forwarded from” label. */
    forwardedFromName() {
      if (this.fwdChat?.title) return this.fwdChat.title;
      if (this.message.forwarded_from) return this.forwardedName;
      return '';
    },
    /** Legacy single-line string (tests / previews). */
    forwardHeader() {
      if (!this.forwardedFromName) return '';
      return `${this.$t('messenger.forwardedFrom')} ${this.forwardedFromName}`;
    },
    /** Media / location bubbles use p-0.5 — pad the forward header like Telegram. */
    forwardNeedsPad() {
      return !!(this.isFullBleedMedia || this.isLocation);
    },
    channelHeader() {
      if (this.chatType !== 'channel') return '';
      if (this.fwdChat) return '';
      return this.chatTitle || '';
    },
    hasCodeBlock() {
      return Array.isArray(this.bodyParts) && this.bodyParts.some((p) => p.type === 'codeblock');
    },
    hasQuoteBlock() {
      return Array.isArray(this.bodyParts) && this.bodyParts.some((p) => p.type === 'quote');
    },
    /** Channel posts, big emojis, link previews, and code/quote blocks: meta sits on its own bottom row. */
    metaStacked() {
      return this.chatType === 'channel' || this.isSingleEmojiOnly || this.hasLinkPreview || this.hasCodeBlock || this.hasQuoteBlock;
    },
    senderLabel() {
      if (!this.showSenderName || this.isMine) return '';
      if (this.groupPos === 'middle' || this.groupPos === 'last') return '';
      const u = this.avatarUser || this.message.user;
      if (!u) return '';
      const nick = u.id != null ? this.contactNameByUserId?.[Number(u.id)] : '';
      return peerDisplayName(u, nick);
    },
    senderColor() {
      const id = Number(this.avatarUser?.id || this.message.user_id || 0);
      const palette = ['#e17076', '#eda86c', '#a695e7', '#7bc862', '#6ec9cb', '#65aadd', '#ee7aae'];
      return palette[Math.abs(id) % palette.length];
    },
    quoteBlockStyle() {
      const palette = [
        { accent: '#0ea5e9', rgb: '14, 165, 233' },
        { accent: '#10b981', rgb: '16, 185, 129' },
        { accent: '#e17076', rgb: '225, 112, 118' },
        { accent: '#f59e0b', rgb: '245, 158, 11' },
        { accent: '#ec4899', rgb: '236, 72, 153' },
        { accent: '#6366f1', rgb: '99, 102, 241' },
        { accent: '#8b5cf6', rgb: '139, 92, 246' },
      ];
      const seed = Number(
        (this.chatType === 'group' || this.chatType === 'channel')
          ? (this.avatarUser?.id || this.message?.user_id || this.message?.id || 0)
          : (this.message?.user_id || this.message?.id || 0),
      );
      const chosen = palette[Math.abs(seed) % palette.length];
      return {
        '--quote-accent': chosen.accent,
        '--quote-rgb': chosen.rgb,
      };
    },
    postAuthorLabel() {
      const a = this.message.post_author || this.message.meta?.post_author;
      if (!a) return '';
      const nick = a.id != null ? this.contactNameByUserId?.[Number(a.id)] : '';
      return peerDisplayName(a, nick);
    },
    showViews() {
      if (this.chatType === 'channel' && !this.fwdChat) return true;
      if (this.fwdChat?.type === 'channel') return Number(this.message.view_count) > 0;
      return false;
    },
    viewsLabel() {
      const n = Number(this.message.view_count) || 0;
      let raw;
      if (n >= 1000000) raw = `${(n / 1000000).toFixed(1)}M`;
      else if (n >= 1000) raw = `${(n / 1000).toFixed(1)}K`;
      else raw = n.toLocaleString(this.metaLocale);
      return shapeUiDigits(raw, 'meta');
    },
    metaLocale() {
      const loc = this.$i18n?.locale || 'fa';
      if (String(loc).startsWith('fa')) return 'fa-IR';
      if (String(loc).startsWith('ar')) return 'ar';
      if (String(loc).startsWith('tr')) return 'tr-TR';
      return 'en-US';
    },
    formattedTime() {
      if (!this.message.created_at) return '';
      const d = new Date(this.message.created_at);
      return shapeUiDigits(d.toLocaleTimeString(this.metaLocale, {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }));
    },
    bubbleSwipeStyle() {
      if (this.swipeX === 0 && !this.swiping && !this.swipeReleasing) return {};
      return {
        transform: `translateX(${this.swipeX}px)`,
        transition: this.swiping ? 'none' : tgTransformTransition(220, TG_EASE_OUT),
        willChange: 'transform',
      };
    },
    replyIconStyle() {
      const p = this.swipeProgress;
      const style = {
        opacity: Math.min(1, p * 1.35),
        transform: `translateY(-50%) scale(${0.72 + p * 0.28})`,
      };
      // Reveal the icon on the edge the bubble is dragged away from.
      if (this.swipeX > 0) style.left = '4px';
      else style.right = '4px';
      return style;
    },
    forwardedName() {
      const u = this.message.forwarded_from;
      if (!u) return '';
      // Per-viewer contact nickname (saved name), else the person's real name.
      const nick = u.id != null ? this.contactNameByUserId?.[Number(u.id)] : '';
      return peerDisplayName(u, nick);
    },
    hasTail() {
      // Big single-emoji messages are transparent — no bubble / no tail.
      if (this.isSingleEmojiOnly) return false;
      return this.groupPos === 'single' || this.groupPos === 'last';
    },
    showAvatarColumn() {
      if (this.chatType === 'channel') return false;
      if (this.chatType === 'group') return true;
      if (this.chatType === 'private' || this.chatType === 'saved') return true;
      return false;
    },
    avatarColumnClass() {
      // Width-only gutter; self-stretch so absolute avatar can pin to bottom.
      const base = 'msg-avatar-col w-8 flex-shrink-0 self-stretch';
      if (this.chatType === 'group' && !this.isMine) return `${base} relative`;
      return `${base} relative hidden lg:block`;
    },
    bubbleShape() {
      const g = this.groupPos;
      if (this.isMine) {
        if (g === 'first') return 'rounded-2xl rounded-ee-md';
        if (g === 'middle') return 'rounded-s-2xl rounded-e-md';
        if (g === 'last') return 'rounded-s-2xl rounded-ee-none rounded-e-md';
        return 'rounded-2xl rounded-ee-none';
      }
      if (g === 'first') return 'rounded-2xl rounded-es-md';
      if (g === 'middle') return 'rounded-e-2xl rounded-s-md';
      if (g === 'last') return 'rounded-s-md rounded-es-none rounded-e-2xl';
      return 'rounded-2xl rounded-es-none';
    },
  },
  beforeUnmount() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('messenger-appearance-change', this.onAppearanceChange);
    }
    this.clearLp();
    this.clearPendingTick();
    this.clearClockReveal();
    if (this.emojiSpinTimer) {
      clearTimeout(this.emojiSpinTimer);
      this.emojiSpinTimer = null;
    }
    if (this.swipeReleaseTimer) {
      clearTimeout(this.swipeReleaseTimer);
      this.swipeReleaseTimer = null;
    }
    if (this.swipePulseTimer) {
      clearTimeout(this.swipePulseTimer);
      this.swipePulseTimer = null;
    }
  },
  methods: {
    onAppearanceChange() {
      this.largeEmojiEnabled = loadChatAppearance().largeEmoji !== false;
    },
    /** Telegram-style per-chat-type + media-type auto-download gate. */
    autoDownloadAllowed(type) {
      return isAutoDownloadEnabled(this.settings, this.chatType, type);
    },
    mediaAutoPlay() {
      const m = this.message;
      if (!m) return false;
      if (m.meta?.animation || m.meta?.silent) return isAutoPlayEnabled(this.settings, 'gifs');
      if (m.type === 'video') return isAutoPlayEnabled(this.settings, 'videos');
      return false;
    },
    onBigEmojiClick(e) {
      if (!this.isSingleEmojiOnly) return;
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      this.playBigEmojiSpin();
    },
    playBigEmojiSpin({ force = false } = {}) {
      if (!this.isSingleEmojiOnly) return;
      if (this.emojiSpinning && !force) return;
      if (this.emojiSpinTimer) {
        clearTimeout(this.emojiSpinTimer);
        this.emojiSpinTimer = null;
      }
      this.emojiSpinning = false;
      // Restart CSS animation cleanly.
      this.$nextTick(() => {
        this.emojiSpinning = true;
        this.emojiDidAutoSpin = true;
        this.emojiSpinTimer = setTimeout(() => {
          this.emojiSpinning = false;
          this.emojiSpinTimer = null;
        }, 750);
      });
    },
    onBigEmojiAnimationEnd(e) {
      if (!this.isSingleEmojiOnly) return;
      if (e?.animationName && e.animationName !== 'msg-emoji-coin' && e.animationName !== 'msg-big-emoji-in') return;
      if (e?.animationName === 'msg-emoji-coin') {
        this.emojiSpinning = false;
        if (this.emojiSpinTimer) {
          clearTimeout(this.emojiSpinTimer);
          this.emojiSpinTimer = null;
        }
      }
    },
    clearPendingTick() {
      if (this.pendingTickTimer) {
        clearInterval(this.pendingTickTimer);
        this.pendingTickTimer = null;
      }
    },
    clearClockReveal() {
      if (this.clockRevealTimer) {
        clearTimeout(this.clockRevealTimer);
        this.clockRevealTimer = null;
      }
      this.clockReveal = false;
    },
    /**
     * Telegram-like pending UI:
     * - stay empty briefly while pending (fast path upgrades to check first)
     * - if still pending after CLOCK_REVEAL_MS → show clock
     * - wire-sent / settled → checks only (never clock after check)
     */
    syncPendingUi() {
      this.clearPendingTick();
      const pendingLike = this.isPendingLike;
      if (!pendingLike) {
        this.clearClockReveal();
        return;
      }
      this.pendingTick = Date.now();
      this.pendingTickTimer = setInterval(() => {
        this.pendingTick = Date.now();
      }, 4000);
      if (this.isSingleEmojiOnly && this.isMine && !this.emojiDidAutoSpin) {
        this.$nextTick(() => this.playBigEmojiSpin({ force: true }));
      }
      // Already revealed or timer running — don't reset the delay on every status flicker.
      if (this.clockReveal || this.clockRevealTimer) return;
      this.clockRevealTimer = setTimeout(() => {
        this.clockRevealTimer = null;
        if (this.isPendingLike) this.clockReveal = true;
      }, CLOCK_REVEAL_MS);
    },
    /** Snap the bubble back (optionally animated) after swipe / cancel. */
    resetSwipe(animate = true) {
      const hadOffset = this.swiping || this.swipeX !== 0 || this.swipeReleasing;
      if (!hadOffset && !this.swipePulse) {
        this.swipeArmedFired = false;
        return;
      }
      const fromX = this.swipeX;
      this.swiping = false;
      this.swipeArmedFired = false;
      if (this.swipeReleaseTimer) {
        clearTimeout(this.swipeReleaseTimer);
        this.swipeReleaseTimer = null;
      }
      if (animate && fromX !== 0) {
        this.swipeReleasing = true;
        // Keep offset for one frame so CSS transition can run to 0.
        this.swipeX = fromX;
        this.$nextTick(() => {
          requestAnimationFrame(() => {
            this.swipeX = 0;
          });
        });
        this.swipeReleaseTimer = setTimeout(() => {
          this.swipeReleasing = false;
          this.swipeReleaseTimer = null;
        }, 220);
      } else {
        this.swipeReleasing = false;
        this.swipeX = 0;
      }
    },
    triggerSwipePulse() {
      this.swipePulse = true;
      if (this.swipePulseTimer) clearTimeout(this.swipePulseTimer);
      this.swipePulseTimer = setTimeout(() => {
        this.swipePulse = false;
        this.swipePulseTimer = null;
      }, 420);
    },
    onTouchCancel() {
      this.clearLp();
      this.resetSwipe(true);
    },
    onRootClick(e) {
      if (this.static) { this.$emit('bubble-click', this.message); return; }
      if (this.selectionMode) {
        this.$emit('toggle-select', this.message.id);
        return;
      }
      // Empty gutter beside photo/video/map/voice → open the message menu
      // (tap on the media/voice card itself still plays / opens lightbox).
      if (!this.gutterMenuEnabled) return;
      if (e.target.closest('[data-msg-bubble], button, a, label, .msg-avatar-btn, .msg-gutter-hit')) return;
      this.$emit('context', { event: e, message: this.message });
    },
    onGutterMenu(e) {
      if (this.static || this.selectionMode) return;
      this.$emit('context', { event: e, message: this.message });
    },
    onContextMenu(event) {
      if (this.static || this.selectionMode) return;
      // Mobile long-press fires a native `contextmenu` right before our hold
      // timer enters selection — opening then immediately closing the menu.
      // Touch → selection only; mouse right-click → context menu.
      if (this.lpStartPos || (event && event.pointerType === 'touch')) {
        if (event?.preventDefault) event.preventDefault();
        return;
      }
      if (typeof window !== 'undefined'
        && window.matchMedia
        && window.matchMedia('(hover: none) and (pointer: coarse)').matches) {
        if (event?.preventDefault) event.preventDefault();
        return;
      }
      this.$emit('context', { event, message: this.message });
    },
    /** Time chip / meta strip on media — tap opens the message menu. */
    onMetaMenuTap(event) {
      if (this.static || this.selectionMode) return;
      this.$emit('context', { event, message: this.message });
    },
    onMediaMenu({ event, message }) {
      if (this.static || this.selectionMode) return;
      const el = event?.currentTarget;
      if (el && typeof el.getBoundingClientRect === 'function') {
        const r = el.getBoundingClientRect();
        this.$emit('context', {
          event: { clientX: r.left + r.width / 2, clientY: r.bottom + 4 },
          message: message || this.message,
        });
        return;
      }
      this.$emit('context', { event, message: message || this.message });
    },
    /** True when the touch target should keep its own click (lightbox / controls). */
    isMediaOpenTarget(target) {
      if (!target || typeof target.closest !== 'function') return false;
      // Time chip / ⋮ intentionally open the message menu instead.
      if (target.closest('[data-msg-menu-hit], .media-menu-btn')) return false;
      return !!target.closest(
        '[data-media-interactive], .msg-location, button, a, video, audio'
      );
    },
    /** Controls that must not arm long-press / swipe. */
    isMediaControlTarget(target) {
      if (!target || typeof target.closest !== 'function') return false;
      if (target.closest('.msg-gutter-hit')) return false;
      return !!target.closest(
        'button, a, audio, .media-menu-btn, .media-dl-btn, .media-upload-overlay, [data-media-control]'
      );
    },
    onTouchStart(e) {
      // In selection mode the row's click handler toggles selection, so let the
      // native tap through and don't arm any long-press behaviour here.
      if (this.static || this.selectionMode) return;
      if (e.touches && e.touches.length > 1) {
        this.lpStartPos = null;
        this.touchMoved = true;
        this.clearLp();
        return;
      }
      const t = e.touches && e.touches[0];
      const target = t && document.elementFromPoint(t.clientX, t.clientY);
      // Don't steal long-press from download / menu / cancel / link controls.
      // Photo/video surface itself DOES arm long-press so selection still works.
      if (this.isMediaControlTarget(target)) {
        this.lpStartPos = null;
        this.clearLp();
        return;
      }
      this.lpStartPos = t ? { x: t.clientX, y: t.clientY } : null;
      this.lpFired = false;
      this.touchMoved = false;
      this.lpOnWave = !!(target && typeof target.closest === 'function'
        && target.closest('.voice-wave, .music-wave'));
      this.resetSwipe(false);
      this.clearLp();
      // Long-press → multi-select (Telegram hold-to-select).
      this.lpTimer = setTimeout(() => {
        this.lpFired = true;
        if (navigator.vibrate) { try { navigator.vibrate(12); } catch (err) { /* noop */ } }
        this.$emit('enter-select', this.message.id);
      }, LONG_PRESS_MS);
    },
    onTouchEnd(e) {
      if (this.static || this.selectionMode) return;
      this.clearLp();
      const touch = e.changedTouches && e.changedTouches[0];
      const target = touch && document.elementFromPoint(touch.clientX, touch.clientY);
      // A long-press already entered selection mode — swallow the trailing tap
      // (including on photo/video so the lightbox does not open).
      if (this.lpFired) {
        this.suppressTapUntil = Date.now() + 450;
        this.resetSwipe(true);
        this.lpOnWave = false;
        if (e.cancelable) e.preventDefault();
        return;
      }
      // Finish a swipe-to-reply gesture.
      if (this.swiping || this.swipeX !== 0) {
        this.suppressTapUntil = Date.now() + 450;
        const trigger = this.swipeProgress >= 1 || Math.abs(this.swipeX) > SWIPE_REPLY_THRESHOLD - 4;
        if (trigger) {
          this.triggerSwipePulse();
          if (navigator.vibrate) { try { navigator.vibrate(14); } catch (err) { /* noop */ } }
          this.resetSwipe(true);
          this.$emit('reply', this.message);
        } else {
          this.resetSwipe(true);
        }
        this.lpOnWave = false;
        if (e.cancelable) e.preventDefault();
        return;
      }
      // Tap on photo/video/location/voice surface → let media handlers run.
      if (this.isMediaOpenTarget(target)) {
        this.resetSwipe(true);
        this.lpOnWave = false;
        return;
      }
      // File cards keep tap-to-open; voice/audio waveform drags skip menu, while
      // tapping the rest of the voice/audio bubble opens the context menu on mobile.
      if (this.isFile || this.lpOnWave) {
        this.resetSwipe(true);
        this.lpOnWave = false;
        return;
      }
      if (this.touchMoved) {
        this.lpOnWave = false;
        return;
      }
      if (!this.lpStartPos) {
        this.lpOnWave = false;
        return;
      }
      const pos = this.lpStartPos || { x: 0, y: 0 };
      this.lpOnWave = false;
      // Taps on the reply / forwarded previews must not fall through to the
      // bubble's "open context menu" handler (preventDefault blocks their click).
      if (target && target.closest('[data-reply-preview]')) {
        if (e.cancelable) e.preventDefault();
        this.onReplyTap();
        return;
      }
      if (target && target.closest('[data-forward-preview]') && this.forwardTapEnabled) {
        if (e.cancelable) e.preventDefault();
        this.onForwardTap();
        return;
      }
      // Tap time chip / padding / text → open the message context menu.
      if (e.cancelable) e.preventDefault();
      this.$emit('context', { event: { clientX: pos.x, clientY: pos.y }, message: this.message });
    },
    onTouchMove(e) {
      if (this.static || this.selectionMode || !this.lpStartPos) return;
      // Waveform owns horizontal drag for seeking — don't steal it for reply.
      if (this.lpOnWave) {
        this.clearLp();
        return;
      }
      const t = e.touches && e.touches[0];
      if (!t) return;
      const dx = t.clientX - this.lpStartPos.x;
      const dy = t.clientY - this.lpStartPos.y;
      const adx = Math.abs(dx);
      const ady = Math.abs(dy);
      if (!this.swiping && (adx > 6 || ady > 6)) {
        this.touchMoved = true;
        this.clearLp();
        // Start a horizontal swipe only when the gesture is clearly sideways.
        if (adx > ady && adx > 12) {
          this.swipeReleasing = false;
          this.swipeArmedFired = false;
          if (this.swipeReleaseTimer) {
            clearTimeout(this.swipeReleaseTimer);
            this.swipeReleaseTimer = null;
          }
          this.swiping = true;
        }
      }
      if (this.swiping) {
        // Follow the finger both ways, clamped, with mild resistance past threshold.
        const max = 88;
        let v = dx;
        if (v > max) v = max + (v - max) * 0.18;
        if (v < -max) v = -max + (v + max) * 0.18;
        this.swipeX = v;
        if (!this.swipeArmedFired && Math.abs(v) >= SWIPE_REPLY_THRESHOLD) {
          this.swipeArmedFired = true;
          if (navigator.vibrate) { try { navigator.vibrate(8); } catch (err) { /* noop */ } }
        }
      }
    },
    clearLp() {
      if (this.lpTimer) {
        clearTimeout(this.lpTimer);
        this.lpTimer = null;
      }
    },
    onAvatarClick() {
      const u = this.avatarUser;
      if (!u) return;
      // Never navigate to own profile from a message avatar.
      if (this.isMine) return;
      const id = u.id ?? u.user_id;
      if (id == null) return;
      this.$emit('avatar-click', { ...u, id });
    },
    onForwardTap() {
      if (!this.forwardTapEnabled || !this.message.forwarded_from?.id) return;
      this.$emit('forward-tap', this.message.forwarded_from);
    },
    onForwardHeaderTap() {
      if (this.fwdChat?.id) {
        this.$emit('forward-chat-tap', this.fwdChat);
        return;
      }
      this.onForwardTap();
    },
    onChannelHeaderTap() {
      this.$emit('channel-tap');
    },
    onReplyTap() {
      const replyId = this.message.reply_to?.id;
      if (replyId == null) return;
      this.$emit('scroll-to-reply', replyId);
    },
    onRetry() {
      this.$emit('retry', this.message);
    },
    onCallBubbleTap() {
      if (this.selectionMode || Date.now() < (this.suppressTapUntil || 0)) return;
      this.$emit('call-again', { type: this.callLogData?.call_type === 'video' ? 'video' : 'audio' });
    },
    onLinkContextMenu(part, event) {
      if (this.static || this.selectionMode || !part?.href) return;
      this.$emit('link-context', {
        event,
        href: part.href,
        label: part.text || part.href,
        message: this.message,
      });
    },
    onBodyLinkClick(part, event) {
      event.preventDefault();
      event.stopPropagation();
      if (this.selectionMode) return;
      const isCoarseTouch = typeof window !== 'undefined'
        && window.matchMedia
        && window.matchMedia('(pointer: coarse)').matches;
      if (isCoarseTouch && event?.type === 'click' && !part?.isMention) {
        this.onLinkContextMenu(part, event);
        return;
      }
      const info = classifyMessageHref(part.href);
      if (info.kind === 'invite' || info.kind === 'community') {
        this.$emit('open-link', { ...info, isMention: !!part?.isMention });
        return;
      }
      if (info.kind === 'internal') {
        this.$router.push(info.href).catch(() => {
          window.location.assign(info.href);
        });
        return;
      }
      const win = window.open(info.href, '_blank', 'noopener,noreferrer');
      if (win) win.opener = null;
    },
    onMediaLink(part, event) {
      this.onBodyLinkClick(part, event);
    },
    onLocationOpen() {
      openLocationInMaps(this.locationLat, this.locationLng);
    },
    isSelfMention(part) {
      if (!part?.isMention || !part?.username) return false;
      const myUname = String(this.authStore?.user?.username || '').trim().toLowerCase();
      return !!(myUname && part.username.toLowerCase() === myUname);
    },
    formatClass(part) {
      const styles = part?.styles || [];
      if (!styles.length) return '';
      return styles.map((s) => `msg-fmt-${s}`).join(' ');
    },
    tokenizeCode(text) {
      return tokenizeCodeSnippet(text);
    },
    syncCodeScrollFromWrap(e, key) {
      const pre = e?.currentTarget?.querySelector?.('.msg-codeblock-pre');
      if (pre) this.updateCodeScrollState(pre, key, false);
    },
    onCodeScroll(e, key) {
      const pre = e?.currentTarget;
      if (pre) this.updateCodeScrollState(pre, key, true);
    },
    onCodeBarDrag(e, key, axis) {
      const bar = e?.currentTarget;
      const wrap = bar?.closest?.('.msg-codeblock');
      const pre = wrap?.querySelector?.('.msg-codeblock-pre');
      if (!bar || !pre) return;
      const rect = bar.getBoundingClientRect();
      const st = this.codeScrollState[key] || {};
      const startPos = axis === 'h' ? e.clientX : e.clientY;
      const startScroll = axis === 'h' ? pre.scrollLeft : pre.scrollTop;
      const maxScroll = axis === 'h'
        ? Math.max(1, pre.scrollWidth - pre.clientWidth)
        : Math.max(1, pre.scrollHeight - pre.clientHeight);
      const trackLen = Math.max(1, axis === 'h' ? rect.width : rect.height);
      const thumbFrac = (axis === 'h' ? (st.hWidthPct || 20) : (st.vHeightPct || 20)) / 100;
      const movableTrack = Math.max(1, trackLen * (1 - thumbFrac));
      const onMove = (ev) => {
        const cur = axis === 'h' ? ev.clientX : ev.clientY;
        const delta = cur - startPos;
        const nextScroll = Math.max(0, Math.min(maxScroll, startScroll + (delta / movableTrack) * maxScroll));
        if (axis === 'h') pre.scrollLeft = nextScroll;
        else pre.scrollTop = nextScroll;
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    updateCodeScrollState(el, key, activeScroll) {
      const { scrollLeft, scrollWidth, clientWidth, scrollTop, scrollHeight, clientHeight } = el;
      const hShow = scrollWidth > clientWidth + 2;
      const vShow = scrollHeight > clientHeight + 2;
      const hWidthPct = hShow ? Math.max(14, Math.min(100, (clientWidth / scrollWidth) * 100)) : 100;
      const hLeftPct = hShow && scrollWidth > clientWidth
        ? (scrollLeft / (scrollWidth - clientWidth)) * (100 - hWidthPct)
        : 0;
      const vHeightPct = vShow ? Math.max(14, Math.min(100, (clientHeight / scrollHeight) * 100)) : 100;
      const vTopPct = vShow && scrollHeight > clientHeight
        ? (scrollTop / (scrollHeight - clientHeight)) * (100 - vHeightPct)
        : 0;
      const prev = this.codeScrollState[key] || {};
      this.codeScrollState = {
        ...this.codeScrollState,
        [key]: {
          hShow,
          hLeftPct,
          hWidthPct,
          vShow,
          vTopPct,
          vHeightPct,
          scrolling: activeScroll ? true : !!prev.scrolling,
        },
      };
      if (activeScroll) {
        if (this.codeScrollTimers[key]) clearTimeout(this.codeScrollTimers[key]);
        this.codeScrollTimers[key] = setTimeout(() => {
          const cur = this.codeScrollState[key];
          if (cur) {
            this.codeScrollState = {
              ...this.codeScrollState,
              [key]: { ...cur, scrolling: false },
            };
          }
          delete this.codeScrollTimers[key];
        }, 700);
      }
    },
    copyCodeBlock(code, key) {
      const text = String(code ?? '');
      if (!text) return;
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      this.copiedCodeKey = key;
      if (this.copiedCodeTimer) clearTimeout(this.copiedCodeTimer);
      this.copiedCodeTimer = setTimeout(() => {
        this.copiedCodeKey = null;
        this.copiedCodeTimer = null;
      }, 900);
    },
    highlightSegs(text) {
      return splitHighlight(text, this.highlightQuery);
    },
    splitEmojiSegments,
    emojiImgUrl,
    onEmojiImgError,
  },
};
</script>
<style scoped>
/* Invisible hit target on the empty side of voice / media rows. */
.msg-gutter-hit {
  flex: 1 1 auto;
  align-self: stretch;
  min-width: 2.5rem;
  min-height: 2.75rem;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: default;
  -webkit-tap-highlight-color: transparent;
  appearance: none;
}

.msg-bubble-text-size {
  font-size: var(--msg-font-size, 15px);
}
.msg-bubble-mine {
  background: var(--tg-bubble-out, #eeffde);
  box-shadow: 0 1px 1px rgba(0, 0, 0, 0.04);
}
.dark .msg-bubble-mine {
  background: var(--tg-bubble-out-dark, #3e6b41);
  box-shadow: none;
}
.msg-bubble-other {
  background: var(--tg-bubble-in, #ffffff);
  box-shadow: 0 1px 1px rgba(0, 0, 0, 0.05);
}
.dark .msg-bubble-other {
  background: var(--tg-bubble-in-dark, #1e2c3a);
  box-shadow: none;
}

/* Tail anchored on the bubble's bottom outer corner. Logical sides so it
   mirrors automatically for RTL/LTR. */
.msg-tail-other {
  inset-inline-start: -14px;
  color: var(--tg-bubble-in, #ffffff);
}
.dark .msg-tail-other {
  color: var(--tg-bubble-in-dark, #1e2c3a);
}

.msg-tail-mine {
  inset-inline-end: -14px;
  color: var(--tg-bubble-out, #eeffde);
  transform: scaleX(-1);
}
.dark .msg-tail-mine {
  color: var(--tg-bubble-out-dark, #3e6b41);
}

/* Sit flush with the bubble's bottom edge — absolute so avatar height
   never contributes to the message row (keeps cluster gaps tight). */
.msg-avatar-col {
  pointer-events: none;
}
.msg-avatar-btn {
  position: absolute;
  bottom: 0;
  inset-inline-start: 0;
  line-height: 0;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  pointer-events: auto;
  border-radius: 999px;
  transform: translateY(2px);
}
.msg-avatar-btn:focus-visible {
  outline: 2px solid rgba(var(--tg-blue-rgb, 51, 144, 236), 0.7);
  outline-offset: 2px;
}
.msg-avatar-btn--static {
  cursor: default;
}

/* Cluster spacing only — avatar stays in a flex column beside the bubble. */
.msg-row--tight {
  margin-top: 2px;
}
.msg-row--loose {
  margin-top: 0.625rem;
}
/* Big emoji / stickers need room so glyphs don't paint into the bubble above. */
.msg-row--tight.msg-row--big-emoji,
.msg-row--tight.msg-row--sticker {
  margin-top: 0.55rem;
}
.msg-row--loose.msg-row--big-emoji,
.msg-row--loose.msg-row--sticker {
  margin-top: 0.75rem;
}

/*
  Body + meta layout:
  - channel (stack): body, then badge below (hug content)
  - chat/group (float): meta sits on the last text line; wraps under if no room
*/
.msg-body-stack {
  display: flex;
  flex-direction: column;
}

.msg-body-float {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  column-gap: 6px;
  row-gap: 0;
}

.msg-body-float .msg-body-text {
  flex: 1 1 auto;
  min-width: 0;
}


/*
  Inner media frame: uniform 12px (≈ bubble rounded-2xl minus p-0.5).
*/
.msg-media-clip {
  isolation: isolate;
  border-radius: 12px;
  overflow: hidden;
}

.msg-media-stage {
  position: relative;
}

.msg-media-frame.has-caption .msg-media-clip {
  /* Media is its own rounded card; caption lives outside the clip. */
  border-radius: 12px;
}

.msg-media-caption {
  width: 100%;
  box-sizing: border-box;
  margin-top: 6px;
  padding-inline: 8px;
  font-size: 15px;
  line-height: 1.35;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  word-break: break-word;
}


.msg-media-frame {
  min-width: 0;
  width: max-content;
  max-width: 100%;
}
.msg-media-frame.has-caption {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  width: 100%;
  max-width: 100%;
}
.msg-media-frame.has-caption .msg-media-clip {
  width: 100%;
  max-width: 100%;
}

.msg-sticker-bubble {
  background: transparent !important;
  box-shadow: none !important;
}

.msg-sticker-frame {
  width: fit-content;
  max-width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}


.msg-body-link {
  color: var(--tg-blue, #3390ec);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
  text-decoration-skip-ink: auto;
  font-family: var(--msg-font-message, inherit);
  word-break: break-word;
  overflow-wrap: anywhere;
}
.msg-body-link:not(.msg-mention) {
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  direction: ltr;
  unicode-bidi: embed;
}

.dark .msg-body-link {
  color: var(--tg-blue-dark, #6ab2f2);
}

.msg-search-hit {
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.32);
  color: inherit;
  border-radius: 2px;
  padding: 0 1px;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}

.dark .msg-search-hit {
  background: rgba(var(--tg-blue-rgb, 106, 178, 242), 0.38);
}

.msg-call-card {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 215px;
  max-width: 100%;
  padding: 2px 0;
  cursor: pointer;
}
.msg-call-badge {
  width: 40px;
  height: 40px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.msg-call-badge.is-other {
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.14);
  color: var(--tg-blue, #3390ec);
}
.msg-call-badge.is-mine {
  background: rgba(16, 185, 129, 0.18);
  color: var(--tg-blue-out-fg, #3c9b49);
}
.dark .msg-call-badge.is-mine {
  background: rgba(255, 255, 255, 0.16);
  color: #a7f3d0;
}
.msg-call-badge.is-danger {
  background: rgba(244, 63, 94, 0.15);
  color: #f43f5e;
}
.msg-call-info {
  flex: 1 1 auto;
  min-width: 0;
}
.msg-call-title {
  font-size: 12.75px;
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.msg-call-sub {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11.25px;
  font-weight: 400;
  opacity: 0.74;
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.msg-call-arrow {
  font-weight: 500;
  font-size: 11.5px;
  line-height: 1;
}

.msg-search-current .msg-search-hit {
  background: rgba(250, 204, 21, 0.55);
}

.dark .msg-search-current .msg-search-hit {
  background: rgba(250, 204, 21, 0.45);
}

.msg-fmt-bold {
  font-weight: 700;
}

.msg-fmt-italic {
  font-style: italic;
}

.msg-fmt-underline {
  text-decoration: underline;
  text-underline-offset: 2px;
}

.msg-fmt-superscript {
  font-size: 0.72em;
  vertical-align: super;
  line-height: 0;
}

.msg-fmt-subscript {
  font-size: 0.72em;
  vertical-align: sub;
  line-height: 0;
}

/* Frosted-glass editor-style code block + inline code */
.msg-codeblock {
  position: relative;
  display: block;
  width: 100%;
  min-width: 96px;
  max-width: 100%;
  margin: 4px 0;
  border-radius: 10px;
  overflow: hidden;
  cursor: pointer;
  background: rgba(0, 0, 0, 0.08);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  text-align: left;
  direction: ltr;
  white-space: normal;
  transition: background-color 0.22s ease;
}
.msg-codeblock::before {
  content: '';
  position: absolute;
  left: 0;
  top: 7px;
  bottom: 7px;
  width: 3px;
  border-radius: 99px;
  background: var(--tg-blue, #3390ec);
  pointer-events: none;
}
.msg-codeblock.is-mine {
  background: rgba(0, 0, 0, 0.12);
}
.msg-codeblock.is-mine::before {
  background: var(--tg-blue-out-fg, var(--tg-blue, #3390ec));
}
.dark .msg-codeblock {
  background: rgba(0, 0, 0, 0.22);
}
.dark .msg-codeblock.is-mine {
  background: rgba(0, 0, 0, 0.24);
}
.msg-codeblock.is-copied {
  animation: codeCopiedFlash 0.85s ease-out;
}
@keyframes codeCopiedFlash {
  0% {
    background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.26);
  }
  100% {
    background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.08);
  }
}
.msg-codeblock-pre {
  margin: 0;
  padding: 8px 12px 8px 13px;
  max-height: 240px;
  max-width: 100%;
  overflow: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
  font-size: 0.88em;
  line-height: 1.5;
  white-space: pre;
  tab-size: 2;
  scrollbar-width: none !important;
  -ms-overflow-style: none;
}
.msg-codeblock-pre::-webkit-scrollbar,
:global(.msg-codeblock-pre::-webkit-scrollbar) {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
}
.msg-code-bar-h {
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 2px;
  height: 2px;
  pointer-events: auto;
  cursor: grab;
  opacity: 0;
  transition: opacity 0.2s ease, height 0.14s ease;
}
.msg-code-bar-h::before {
  content: '';
  position: absolute;
  inset: -6px 0 -4px;
}
.msg-code-bar-h:hover,
.msg-code-bar-h:active {
  height: 3.5px;
}
.msg-code-bar-v {
  position: absolute;
  top: 6px;
  bottom: 6px;
  right: 2px;
  width: 2px;
  pointer-events: auto;
  cursor: grab;
  opacity: 0;
  transition: opacity 0.2s ease, width 0.14s ease;
}
.msg-code-bar-v::before {
  content: '';
  position: absolute;
  inset: 0 -4px 0 -6px;
}
.msg-code-bar-v:hover,
.msg-code-bar-v:active {
  width: 3.5px;
}
.msg-codeblock:hover .msg-code-bar-h,
.msg-codeblock:hover .msg-code-bar-v,
.msg-codeblock.is-scrolling .msg-code-bar-h,
.msg-codeblock.is-scrolling .msg-code-bar-v {
  opacity: 1;
}
.msg-code-bar-thumb {
  position: absolute;
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 9999px;
  background: rgba(148, 163, 184, 0.45);
  transition: background-color 0.15s ease;
}
.msg-code-bar-h:hover .msg-code-bar-thumb,
.msg-code-bar-v:hover .msg-code-bar-thumb,
.msg-codeblock.is-scrolling .msg-code-bar-thumb {
  background: rgba(148, 163, 184, 0.78);
}
/* Lightweight syntax highlight tokens (light & dark) */
.tok-comment {
  color: #6b7280;
  font-style: italic;
}
.tok-string {
  color: #059669;
}
.tok-keyword {
  color: #7c3aed;
  font-weight: 500;
}
.tok-tag {
  color: #db2777;
  font-weight: 500;
}
.tok-attr {
  color: #0284c7;
}
.tok-number {
  color: #d97706;
}
.tok-punct {
  opacity: 0.72;
}
.dark .tok-comment {
  color: #9ca3af;
}
.dark .tok-string {
  color: #6ee7b7;
}
.dark .tok-keyword {
  color: #c4b5fd;
}
.dark .tok-tag {
  color: #f472b6;
}
.dark .tok-attr {
  color: #7dd3fc;
}
.dark .tok-number {
  color: #fcd34d;
}
.msg-inline-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
  font-size: 0.84em;
  padding: 1px 6px;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.08);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  word-break: break-word;
}
.msg-inline-code.is-mine {
  background: rgba(0, 0, 0, 0.12);
}
.dark .msg-inline-code {
  background: rgba(0, 0, 0, 0.22);
}
.dark .msg-inline-code.is-mine {
  background: rgba(0, 0, 0, 0.24);
}

/* Keep link color when also formatted */
.msg-body-link.msg-fmt-underline {
  text-decoration: underline;
}

.msg-mention {
  text-decoration: none;
}
.msg-mention:hover {
  text-decoration: underline;
}

/* Telegram-style Quote block */
.msg-quoteblock {
  position: relative;
  display: block;
  width: 100%;
  min-width: 96px;
  max-width: 100%;
  margin: 4px 0;
  padding: 6px 26px 6px 12px;
  border-radius: 10px;
  font-size: 0.88em;
  line-height: 1.45;
  background: rgba(var(--quote-rgb, 139, 92, 246), 0.12);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  white-space: pre-wrap;
  word-break: break-word;
}
.msg-quoteblock::before {
  content: '';
  position: absolute;
  left: 0;
  top: 6px;
  bottom: 6px;
  width: 3px;
  border-radius: 99px;
  background: var(--quote-accent, #8b5cf6);
  pointer-events: none;
}
.msg-quoteblock.is-mine {
  background: rgba(var(--quote-rgb, 139, 92, 246), 0.14);
}
.dark .msg-quoteblock {
  background: rgba(var(--quote-rgb, 139, 92, 246), 0.18);
}
.msg-quoteblock-icon {
  position: absolute;
  top: 6px;
  right: 7px;
  width: 13px;
  height: 13px;
  color: var(--quote-accent, #8b5cf6);
  transform: rotate(180deg);
  opacity: 0.92;
  pointer-events: none;
}

/* Single-emoji message — glyph keeps its own aspect; size scales, capped (Telegram). */
.msg-body--big-emoji {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  width: fit-content;
  max-width: min(42vw, 7.25rem);
  min-width: 0;
  /* Reserve vertical room so emoji font overhang + entrance scale don't clip into the prior row. */
  padding-block: 0.35rem 0.1rem;
  overflow: visible;
  perspective: 420px;
}
.msg-body--big-emoji.is-mine-emoji {
  align-items: flex-end;
}
.msg-body-text--big-emoji {
  /* Natural glyph metrics; viewport-aware with a hard max — not a fixed box. */
  font-size: clamp(2.6rem, 18vw, 4.35rem);
  line-height: 1.2;
  letter-spacing: 0;
  text-align: center;
  width: fit-content;
  height: fit-content;
  max-width: 100%;
  font-family: "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif;
  font-variant-emoji: emoji;
  animation: msg-big-emoji-in 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;
  overflow: visible;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transform-origin: center center;
  will-change: transform;
  padding: 0;
  margin: 0;
  display: inline-block;
}
.msg-body-text--big-emoji.is-spinning {
  animation: msg-emoji-coin 0.7s cubic-bezier(0.33, 1, 0.68, 1) both;
}

@keyframes msg-big-emoji-in {
  0% {
    opacity: 0;
    transform: scale(0.55);
  }
  70% {
    opacity: 1;
    transform: scale(1.04);
  }
  100% {
    opacity: 1;
    transform: scale(1);
  }
}
@keyframes msg-emoji-coin {
  0% {
    transform: rotateY(0deg) scale(1);
  }
  35% {
    transform: rotateY(180deg) scale(1.1);
  }
  70% {
    transform: rotateY(300deg) scale(1.04);
  }
  100% {
    transform: rotateY(360deg) scale(1);
  }
}

/* Selection: overlay only — transform, never layout metrics */
.msg-select-tint {
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.12);
  z-index: 0;
  opacity: 1;
  transition: opacity var(--tg-dur-fast, 140ms) var(--tg-ease-out, cubic-bezier(0.22, 1, 0.36, 1));
}
.msg-select-tint-enter-active,
.msg-select-tint-leave-active {
  transition: opacity var(--tg-dur-fast, 140ms) ease;
}
.dark .msg-select-tint {
  background: rgba(var(--tg-blue-rgb, 106, 178, 242), 0.16);
}
.msg-select-circle {
  position: absolute;
  /* Physical right — selection rail is always on the right in this RTL-first chat */
  right: 6px;
  left: auto;
  top: 50%;
  z-index: 6;
  width: 22px;
  height: 22px;
  margin-top: -11px;
  border-radius: 999px;
  border: 2px solid rgba(160, 170, 180, 0.85);
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  opacity: 0;
  transform: scale(0.55);
  pointer-events: none;
  -webkit-tap-highlight-color: transparent;
  transition:
    opacity var(--tg-dur-normal, 200ms) var(--tg-ease-out, cubic-bezier(0.22, 1, 0.36, 1)),
    transform var(--tg-dur-med, 240ms) var(--tg-ease-spring, cubic-bezier(0.34, 1.3, 0.64, 1)),
    background var(--tg-dur-fast, 140ms) ease,
    border-color var(--tg-dur-fast, 140ms) ease,
    box-shadow var(--tg-dur-fast, 140ms) ease;
}
.msg-select-circle.is-on {
  opacity: 1;
  transform: scale(1);
  pointer-events: auto;
}
.msg-select-circle.is-selected {
  background: #31b545;
  border-color: #fff;
  box-shadow: 0 0 0 2px rgba(49, 181, 69, 0.22);
  animation: msg-select-pop var(--tg-dur-med, 240ms) var(--tg-ease-spring, cubic-bezier(0.34, 1.3, 0.64, 1)) both;
}
.dark .msg-select-circle.is-selected {
  border-color: #0e1621;
  box-shadow: 0 0 0 2px rgba(49, 181, 69, 0.28);
}
.msg-select-check {
  width: 12px;
  height: 12px;
  color: #fff;
  animation: msg-check-in 0.22s var(--tg-ease-spring, cubic-bezier(0.34, 1.3, 0.64, 1)) both;
}
@keyframes msg-select-pop {
  0% { transform: scale(0.72); }
  55% { transform: scale(1.12); }
  100% { transform: scale(1); }
}
@keyframes msg-check-in {
  0% { opacity: 0; transform: scale(0.4); }
  100% { opacity: 1; transform: scale(1); }
}
.msg-row-body {
  transition: transform var(--tg-dur-med, 240ms) var(--tg-ease-out, cubic-bezier(0.22, 1, 0.36, 1));
  will-change: transform;
}
/*
  Circle sits on the physical RIGHT. Only right-aligned bubbles nudge left
  (inward) so the rail fits — no layout metrics change.
  RTL: peers (justify-start) are on the right.
  LTR: mine (justify-end) are on the right.
*/
[dir="rtl"] .msg-row-body.is-selecting:not(.is-mine),
[dir="ltr"] .msg-row-body.is-selecting.is-mine {
  transform: translateX(-38px);
}
[dir="rtl"] .msg-row-body.is-selecting.is-mine,
[dir="ltr"] .msg-row-body.is-selecting:not(.is-mine) {
  transform: none;
}

/* Telegram-style swipe-to-reply FAB + progress ring */
.msg-reply-fab {
  position: absolute;
  top: 50%;
  z-index: 12;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  will-change: transform, opacity;
}
.msg-reply-ring {
  position: absolute;
  inset: 0;
  width: 40px;
  height: 40px;
  transform: rotate(-90deg);
}
.msg-reply-ring-track {
  fill: none;
  stroke: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.18);
  stroke-width: 2.5;
}
.msg-reply-ring-prog {
  fill: none;
  stroke: var(--tg-blue, #3390ec);
  stroke-width: 2.75;
  stroke-linecap: round;
  stroke-dasharray: 100.53; /* 2π·16 */
  transition: stroke-dashoffset 0.04s linear;
}
.dark .msg-reply-ring-track {
  stroke: rgba(var(--tg-blue-rgb, 106, 178, 242), 0.22);
}
.dark .msg-reply-ring-prog {
  stroke: var(--tg-blue-dark, #6ab2f2);
}
.msg-reply-orb {
  position: relative;
  z-index: 1;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--tg-blue, #3390ec);
  color: var(--tg-on-accent, #fff);
  box-shadow: 0 2px 10px rgba(var(--tg-blue-rgb, 51, 144, 236), 0.4);
  transition: transform 0.12s cubic-bezier(0.22, 1, 0.36, 1), background 0.12s ease;
}
.dark .msg-reply-orb {
  background: var(--tg-blue-hover, #3d9aef);
}
.msg-reply-ico {
  width: 15px;
  height: 15px;
  display: block;
}
.msg-reply-fab.is-armed .msg-reply-orb {
  transform: scale(1.08);
  box-shadow: 0 4px 16px rgba(var(--tg-blue-rgb, 51, 144, 236), 0.55);
}
.msg-reply-fab.is-pulse {
  animation: msg-reply-pulse 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.msg-reply-fab.is-pulse .msg-reply-orb {
  animation: msg-reply-orb-pulse 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes msg-reply-pulse {
  0% { opacity: 1; }
  100% { opacity: 0; }
}
@keyframes msg-reply-orb-pulse {
  0% { transform: scale(1.05); }
  40% { transform: scale(1.55); }
  100% { transform: scale(0.6); opacity: 0; }
}
.msg-row-body.is-selecting,
.msg-row-body.is-selecting :deep(*) {
  pointer-events: none !important;
}
</style>


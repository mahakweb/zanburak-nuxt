<template>
  <!-- Voice / audio / file: sleek glassmorphic bottom sheet -->
  <BottomSheetDrawer
    :model-value="Boolean(open && isSheetType)"
    no-back-overlay
    :draggable="true"
    :fit-content="true"
    :initial-height="0.32"
    :min-height="0.22"
    :max-height="0.65"
    :auto-close-on-min="true"
    :close-on-backdrop="true"
    :lock-scroll="true"
    backdrop-z-class="z-[2000000030]"
    panel-z-class="z-[2000000040]"
    :panel-class="sheetPanelClass"
    content-class="px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-1 overflow-auto custom-scrollbar"
    :backdrop-class="sheetBackdropClass"
    @update:modelValue="(v) => { if (!v) onClose(); }"
    @close="onClose"
  >
    <!-- Multi file list -->
    <div v-if="isFileSheetMulti" class="mb-3.5 space-y-2 max-h-44 overflow-y-auto custom-scrollbar">
      <div
        v-for="(it, idx) in draftItems"
        :key="it.id"
        class="flex items-center gap-2.5 px-2.5 py-2 rounded-2xl border border-black/[0.05] dark:border-white/[0.07] transition"
        :class="it.selected ? 'bg-black/[0.03] dark:bg-white/[0.06]' : 'opacity-45 bg-transparent'"
      >
        <span class="w-10 h-10 rounded-xl flex items-center justify-center text-white text-[10px] font-extrabold flex-shrink-0 shadow-sm" :style="{ background: fileTileColor(it) }">
          {{ fileTileExt(it) }}
        </span>
        <div class="min-w-0 flex-1">
          <div class="text-[13px] font-semibold truncate text-gray-900 dark:text-gray-100">{{ it.fileName }}</div>
          <div class="text-[11px] text-gray-500 dark:text-gray-400 truncate">{{ formatBytes(it.size || 0) }}</div>
        </div>
        <button type="button" class="w-8 h-8 rounded-full flex items-center justify-center text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)]" @click="toggleSelected(idx)">
          <span class="w-5 h-5 rounded-full border-2 flex items-center justify-center transition" :class="it.selected ? 'bg-[var(--tg-blue)] border-[var(--tg-blue)]' : 'border-gray-300 dark:border-white/30'">
            <SolarIcon v-if="it.selected" name="check" class="w-3 h-3 text-white" />
          </span>
        </button>
      </div>
    </div>

    <!-- Telegram-style Audio / Voice player card -->
    <div
      v-else-if="type === 'audio' || type === 'voice'"
      class="mb-3.5 rounded-2xl bg-black/[0.035] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] p-3"
    >
      <div class="flex items-center gap-3">
        <button
          type="button"
          class="relative w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 bg-[var(--tg-blue)] hover:bg-[var(--tg-blue-hover)] text-[var(--tg-on-accent,#fff)] shadow-md shadow-[rgba(var(--tg-blue-rgb),0.25)] active:scale-95 transition overflow-hidden"
          :aria-label="sheetAudioPlaying ? 'Pause' : 'Play'"
          @click="toggleSheetAudio"
        >
          <img v-if="type === 'audio' && coverUrl" :src="coverUrl" alt="" class="absolute inset-0 w-full h-full object-cover opacity-35" />
          <SolarIcon :name="sheetAudioPlaying ? 'pause' : 'play'" class="relative z-10 w-5 h-5" :class="!sheetAudioPlaying ? 'ms-0.5' : ''" />
        </button>

        <div class="min-w-0 flex-1">
          <div class="flex items-center justify-between gap-2">
            <div class="text-[13px] font-semibold truncate text-gray-900 dark:text-gray-100">
              {{ fileName || title }}
            </div>
            <button
              v-if="previewUrl"
              type="button"
              class="flex-shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums bg-black/[0.06] dark:bg-white/[0.1] text-gray-700 dark:text-gray-200 hover:bg-[var(--tg-blue)] hover:text-[var(--tg-on-accent,#fff)] transition"
              @click="cycleSheetAudioSpeed"
            >
              {{ sheetAudioSpeed }}x
            </button>
          </div>

          <!-- Interactive scrub bar -->
          <div
            v-if="previewUrl"
            class="mc-audio-scrub mt-2"
            dir="ltr"
            @pointerdown="onSheetAudioPointerDown"
          >
            <div class="mc-audio-track" />
            <div class="mc-audio-fill" :style="{ width: `${sheetAudioPct}%` }" />
            <div class="mc-audio-knob" :style="{ left: `${sheetAudioPct}%` }" />
          </div>

          <div class="flex items-center justify-between gap-2 mt-1 text-[11px] text-gray-500 dark:text-gray-400 tabular-nums">
            <span>{{ formatDuration(sheetAudioCurrent) }} / {{ formatDuration(sheetAudioTotal) }}</span>
            <span v-if="size" class="truncate">{{ formatBytes(size) }}</span>
          </div>
        </div>
      </div>

      <audio
        v-if="previewUrl"
        ref="sheetAudioEl"
        :src="previewUrl"
        preload="metadata"
        class="hidden"
        @loadedmetadata="onSheetAudioMeta"
        @timeupdate="onSheetAudioTime"
        @ended="onSheetAudioEnded"
        @play="sheetAudioPlaying = true"
        @pause="sheetAudioPlaying = false"
      />
    </div>

    <!-- Single File card -->
    <div
      v-else
      class="flex items-center gap-3 mb-3.5 rounded-2xl bg-black/[0.035] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] p-3"
    >
      <div
        class="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 text-white text-[10px] font-extrabold shadow-sm"
        :style="{ background: fileTileColor(activeItem || { fileName, type: 'file' }) }"
      >
        {{ fileTileExt(activeItem || { fileName }) }}
      </div>
      <div class="min-w-0 flex-1">
        <div class="text-[13px] font-semibold truncate text-gray-900 dark:text-gray-100">{{ fileName || title }}</div>
        <div v-if="fileMetaLine" class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 truncate">{{ fileMetaLine }}</div>
      </div>
      <SolarIcon name="file" class="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
    </div>

    <!-- Comfortable Caption + Emoji + Solar Send button -->
    <div class="mc-sheet-caption-bar flex items-end gap-2 transition-all duration-200">
      <div class="flex-1 min-w-0 flex items-end gap-1.5 rounded-2xl px-3 py-1.5 bg-black/[0.05] dark:bg-white/[0.08]">
        <button
          type="button"
          class="flex-shrink-0 w-7 h-7 mb-0.5 rounded-full flex items-center justify-center text-gray-500 dark:text-gray-300 hover:bg-black/[0.06] dark:hover:bg-white/10 transition"
          :class="{ 'text-[var(--tg-blue)] dark:text-[var(--tg-blue-dark)]': captionEmojiOpen }"
          :aria-label="$t('messenger.emoji') || 'ایموجی'"
          @pointerdown.prevent
          @click="toggleCaptionEmoji('sheet')"
        >
          <SolarIcon :name="captionEmojiOpen ? 'keyboard' : 'emoji'" class="w-5 h-5" />
        </button>
        <textarea
          ref="captionInput"
          v-model="caption"
          v-no-autofill="'strong'"
          name="messenger-caption"
          rows="1"
          :dir="captionDir"
          :placeholder="$t('messenger.captionPlaceholder')"
          class="mc-sheet-caption custom-scrollbar flex-1 min-w-0 min-h-[30px] max-h-[88px] resize-none bg-transparent border-0 py-1 text-[14px] leading-[1.35] focus:outline-none text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500"
          enterkeyhint="send"
          @focus="onCaptionFocus"
          @blur="onCaptionBlur"
          @input="autoGrowCaption"
        />
      </div>
      <button
        type="button"
        class="flex-shrink-0 w-10 h-10 mb-0.5 flex items-center justify-center rounded-full bg-[var(--tg-blue)] hover:bg-[var(--tg-blue-hover)] text-[var(--tg-on-accent,#fff)] active:scale-95 transition shadow-md shadow-[rgba(var(--tg-blue-rgb),0.25)]"
        :title="$t('messenger.send')"
        :aria-label="$t('messenger.send')"
        @click="onSendSimple"
      >
        <SolarIcon name="sendBold" class="w-[18px] h-[18px] rtl:-scale-x-100" />
      </button>
    </div>
    <MessengerEmojiPicker
      v-if="captionEmojiOpen && isSheetType"
      mobile
      emoji-only
      class="mc-caption-emoji-dock mc-caption-emoji-dock--sheet mt-2 rounded-2xl overflow-hidden"
      :style="{ height: `${emojiPanelHeightPx}px` }"
      @select="insertCaptionEmoji"
      @backspace="backspaceCaption"
    />
  </BottomSheetDrawer>

  <!-- Photo / video: fullscreen on mobile, Telegram-style rounded glass sheet on desktop -->
  <teleport to="body">
    <transition name="mc-fade">
      <div
        v-if="open && isFullscreenType"
        class="mc-backdrop fixed inset-0 z-[2000000050] flex flex-col md:flex-row md:items-end md:justify-center md:px-4 md:pb-5 md:bg-black/45 md:backdrop-blur-md"
        role="dialog"
        aria-modal="true"
        @click.self="onClose"
      >
        <div
          class="mc-fs relative flex flex-col w-full h-full md:max-w-[680px] md:rounded-3xl md:px-2 md:pt-1.5 md:pb-2 md:border md:border-black/10 dark:md:border-white/10 md:shadow-2xl md:backdrop-blur-2xl overflow-hidden"
          :class="{ 'is-kb': keyboardOpen }"
          :style="fsViewportStyle"
        >
        <div class="hidden md:block w-9 h-[3px] rounded-full bg-black/15 dark:bg-white/20 mx-auto mb-1 flex-shrink-0" aria-hidden="true" />
        <div class="relative flex-1 min-h-0 w-full md:rounded-2xl overflow-hidden bg-black flex flex-col">
        <header
          class="mc-header absolute top-0 inset-x-0 z-30 flex items-center gap-1.5 px-3 pt-[max(0.65rem,env(safe-area-inset-top))] pb-2 md:pt-3 md:px-3.5 flex-shrink-0 transition-opacity duration-200"
          :class="{ 'opacity-0 pointer-events-none': !paintMode && !keyboardOpen && chromeHidden }"
        >
          <button
            type="button"
            class="mc-icon-btn flex-shrink-0"
            :disabled="busy"
            :aria-label="$t('messenger.cancel')"
            :title="$t('messenger.cancel')"
            @click="handleComposerBack"
          >
            <SolarIcon name="back" class="w-[18px] h-[18px] rtl:rotate-180" />
          </button>

          <!-- Unified header title & gallery count / checkmark controls -->
          <div class="min-w-0 flex-1 px-1 text-start">
            <div class="text-[15px] font-semibold text-white truncate drop-shadow-sm leading-tight">
              {{ coverPickerOpen ? ($t('messenger.selectFrame') || 'انتخاب فریم') : (recipientName || title || '') }}
            </div>
            <div
              v-if="activeType === 'video' && !inPhotoSubMode && !coverPickerOpen"
              class="text-[11px] text-white/75 font-medium truncate leading-tight mt-0.5 drop-shadow-sm"
            >
              <span class="mc-latin-num inline-block" dir="ltr">{{ mobileVideoMetaLine }}</span>
            </div>
          </div>
          <template v-if="isMulti && !inPhotoSubMode && !coverPickerOpen">
            <button
              type="button"
              class="w-8 h-8 rounded-full border-2 border-white/85 bg-black/30 backdrop-blur-md flex items-center justify-center text-[13px] font-bold text-white tabular-nums transition active:scale-95 flex-shrink-0"
              :aria-label="$t('messenger.selectedCount', { count: mobileSelectedCount })"
              @click.stop="mobileStripOpen = !mobileStripOpen"
            >
              <SolarIcon v-if="mobileStripOpen" name="close" class="w-4 h-4" />
              <span v-else>{{ mobileSelectedCount }}</span>
            </button>
            <button
              type="button"
              class="w-8 h-8 rounded-full flex items-center justify-center transition active:scale-95 flex-shrink-0"
              :class="activeItem?.selected ? 'bg-[var(--tg-blue,#3390ec)] text-[var(--tg-on-accent,#fff)] shadow-md' : 'border-2 border-white/85 bg-black/30 backdrop-blur-md text-transparent'"
              :aria-label="$t('messenger.select')"
              @click.stop="toggleSelected(activeIndex)"
            >
              <SolarIcon v-if="activeItem?.selected" name="checkBold" class="w-4 h-4" />
            </button>
          </template>

          <div v-if="showComposeMenu && !inPhotoSubMode && !coverPickerOpen" class="relative flex-shrink-0">
            <button
              type="button"
              class="mc-icon-btn"
              :disabled="busy"
              :aria-label="$t('messenger.more')"
              :title="$t('messenger.more')"
              @click="menuOpen = !menuOpen"
            >
              <SolarIcon name="moreDotsVertical" class="w-[18px] h-[18px]" />
            </button>
            <transition name="mc-menu">
              <div v-if="menuOpen" class="mc-menu" role="menu">
                <button
                  v-if="canAlbum"
                  type="button"
                  class="mc-menu-item"
                  :class="groupMode === 'album' ? 'is-selected' : ''"
                  role="menuitem"
                  @click="setGroupMode('album')"
                >
                  <SolarIcon name="photo" class="w-4 h-4 shrink-0" :class="groupMode === 'album' ? 'text-[var(--tg-blue-dark,#6ab2f2)]' : 'text-white/75'" />
                  <span class="flex-1 text-start">{{ $t('messenger.mediaSendAsAlbum') }}</span>
                  <SolarIcon v-if="groupMode === 'album'" name="checkBold" class="w-3.5 h-3.5 text-[var(--tg-blue-dark,#6ab2f2)] shrink-0" />
                </button>
                <button
                  v-if="canAlbum"
                  type="button"
                  class="mc-menu-item"
                  :class="groupMode === 'separate' ? 'is-selected' : ''"
                  role="menuitem"
                  @click="setGroupMode('separate')"
                >
                  <SolarIcon name="copy" class="w-4 h-4 shrink-0" :class="groupMode === 'separate' ? 'text-[var(--tg-blue-dark,#6ab2f2)]' : 'text-white/75'" />
                  <span class="flex-1 text-start">{{ $t('messenger.mediaSendSeparately') }}</span>
                  <SolarIcon v-if="groupMode === 'separate'" name="checkBold" class="w-3.5 h-3.5 text-[var(--tg-blue-dark,#6ab2f2)] shrink-0" />
                </button>
                <div v-if="canAlbum && (activeType === 'photo' || activeType === 'video')" class="my-1 h-px bg-white/10" />
                <button
                  v-if="activeType === 'photo' || activeType === 'video'"
                  type="button"
                  class="mc-menu-item"
                  role="menuitem"
                  @click="sendActiveAsFile"
                >
                  <SolarIcon name="file" class="w-4 h-4 text-white/75 shrink-0" />
                  <span class="flex-1 text-start">{{ $t('messenger.sendAsFile') }}</span>
                </button>
              </div>
            </transition>
          </div>

        </header>

        <!-- Floating gallery popover (Telegram-style, mobile & desktop) -->
        <transition name="mc-menu">
          <div
            v-if="isMulti && mobileStripOpen && !inPhotoSubMode && !coverPickerOpen"
            class="absolute top-[calc(max(0.65rem,env(safe-area-inset-top))+44px)] inset-x-3 z-30 flex justify-end pointer-events-auto"
            @click.stop
          >
            <div class="flex items-center gap-1.5 max-w-full overflow-x-auto custom-scrollbar rounded-2xl bg-[rgba(22,26,34,0.68)] backdrop-blur-2xl p-1.5 shadow-2xl" dir="ltr">
              <button
                v-for="(it, idx) in draftItems"
                :key="`pop-${it.id}`"
                type="button"
                class="relative w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 transition border-2"
                :class="idx === activeIndex ? 'border-[var(--tg-blue,#3390ec)]' : (it.selected ? 'border-transparent' : 'border-transparent opacity-50')"
                @click="onSelectItem(idx); mobileStripOpen = false"
              >
                <img v-if="it.type === 'photo'" :src="it.croppedPreviewUrl || it.bakedPaintUrl || it.previewUrl" alt="" class="w-full h-full object-cover" />
                <img v-else-if="it.type === 'video' && it.posterUrl" :src="it.posterUrl" alt="" class="w-full h-full object-cover" />
                <video v-else-if="it.type === 'video'" :src="`${it.previewUrl}#t=0.1`" muted playsinline preload="metadata" class="w-full h-full object-cover" />
                <span
                  class="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center border border-white/80 transition"
                  :class="it.selected ? 'bg-[var(--tg-blue,#3390ec)] text-[var(--tg-on-accent,#fff)]' : 'bg-black/40 text-transparent'"
                  @click.stop="toggleSelected(idx)"
                >
                  <SolarIcon v-if="it.selected" name="checkBold" class="w-3 h-3" />
                </span>
              </button>
            </div>
          </div>
        </transition>

        <div
          class="mc-stage-wrap absolute inset-0 min-h-0 flex items-center justify-center bg-black overflow-hidden"
          :class="{ 'mc-stage-wrap--mobile-crop': cropMode }"
          :style="stageKeyboardStyle"
          @pointerdown="onStageSwipeDown"
          @pointermove="onStageSwipeMove"
          @pointerup="onStageSwipeUp"
          @pointercancel="onStageSwipeCancel"
          @click="onStageClick"
        >
          <div v-if="activeType === 'file'" class="mc-file-stage flex flex-col items-center justify-center gap-3 px-6 text-center">
            <span class="w-20 h-20 rounded-2xl flex items-center justify-center text-white text-lg font-extrabold shadow-lg" :style="{ background: fileTileColor(activeItem || { fileName: activeFileName }) }">
              {{ fileTileExt(activeItem || { fileName: activeFileName }) }}
            </span>
            <div class="min-w-0 max-w-sm">
              <div class="text-[15px] font-semibold text-white truncate">{{ activeFileName }}</div>
              <div class="text-[12px] text-white/55 mt-1">{{ formatBytes(activeSize || 0) }}</div>
            </div>
          </div>
          <div
            v-else-if="activeType === 'photo' && activePreviewUrl"
            class="mc-stage w-full h-full relative overflow-hidden"
            :class="{ 'mc-stage--crop': cropMode }"
          >
            <vue-cropper
              v-if="!paintMode && !filterMode && cropMode"
              ref="cropper"
              :key="`photo-${activeItemId}-${cropperKey}`"
              :src="activeCropperSrc"
              :aspect-ratio="aspectRatioValue"
              :view-mode="0"
              :drag-mode="'move'"
              :auto-crop-area="1"
              :background="false"
              :responsive="true"
              :guides="true"
              :center="true"
              :highlight="false"
              :crop-box-movable="true"
              :crop-box-resizable="true"
              :toggle-drag-mode-on-dblclick="false"
              :zoomable="true"
              :zoom-on-touch="true"
              :zoom-on-wheel="true"
              :check-orientation="false"
              :ready="onCropperReady"
              :container-style="{ width: '100%', height: '100%', touchAction: 'none' }"
              :img-style="{ display: 'block', maxWidth: '100%' }"
            />
            <!-- Clean fullscreen photo preview (cropper only mounts when Crop is tapped) -->
            <div
              v-if="!cropMode && !paintMode && !filterMode"
              class="absolute inset-0 flex items-center justify-center bg-black"
            >
              <img
                :src="mobilePhotoDisplayUrl"
                alt=""
                class="w-full h-full object-contain select-none"
                :style="{ filter: activeFilterCss }"
                draggable="false"
              />
            </div>
            <!-- Filter preview (full image, no crop chrome) -->
            <div
              v-if="filterMode"
              class="mc-filter-stage absolute inset-0 flex items-center justify-center bg-black"
            >
              <img
                :src="mobilePhotoDisplayUrl"
                alt=""
                class="mc-filter-preview"
                :style="{ filter: activeFilterCss }"
                draggable="false"
              />
            </div>
            <!-- Paint stage: image + overlay share the exact contain-fit box -->
            <div
              v-if="paintMode"
              ref="paintStage"
              class="mc-paint-stage absolute inset-0 bg-black"
            >
              <div class="mc-paint-fit" :style="paintFitStyle">
                <img
                  ref="paintBase"
                  :src="activeEditedBaseUrl"
                  alt=""
                  class="mc-paint-base"
                  :style="{ filter: activeFilterCss }"
                  draggable="false"
                  @load="onPaintBaseLoad"
                />
                <MediaPaintOverlay
                  ref="paintOverlay"
                  v-model="paintState"
                  :tool="paintTool"
                  :color="paintColor"
                  :thickness="paintThickness"
                  :emoji="paintEmoji"
                  :enabled="true"
                  @drawing-change="onPaintChange"
                />
              </div>
            </div>
          </div>

          <div v-else-if="activeType === 'video' && activePreviewUrl" class="mc-stage w-full h-full flex flex-col">
            <!-- Telegram-style Select Frame full-screen cover preview -->
            <div v-if="coverPickerOpen" class="flex-1 min-h-0 flex items-center justify-center relative bg-black p-2">
              <img
                v-if="coverDraftUrl || activeItem?.posterUrl"
                :src="coverDraftUrl || activeItem?.posterUrl"
                alt=""
                class="w-full h-full object-contain select-none"
                draggable="false"
              />
            </div>
            <div v-else class="flex-1 min-h-0 flex items-center justify-center relative">
              <video
                ref="videoEl"
                :key="`video-${activeItemId}`"
                :src="activePreviewUrl"
                class="max-w-full max-h-full object-contain"
                :muted="muteAudio"
                playsinline
                :loop="muteAudio"
                @loadedmetadata="onVideoMeta"
                @timeupdate="onVideoTime"
              />
              <button
                type="button"
                class="absolute inset-0 flex items-center justify-center"
                :aria-label="videoPlaying ? 'pause' : 'play'"
                @click="toggleVideoPlay"
              >
                <span v-if="!videoPlaying" class="mc-play-fab">
                  <SolarIcon name="play" class="w-6 h-6 ms-0.5 text-white" />
                </span>
              </button>
              <span v-if="muteAudio" class="mc-gif-tag pointer-events-none">GIF</span>
              <span v-if="playbackSpeed !== 1" class="mc-speed-tag pointer-events-none">{{ playbackSpeed }}x</span>
            </div>
          </div>

          <div v-if="busy" class="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/50 backdrop-blur-[3px]">
            <div class="mc-busy-ring" :style="{ '--p': `${Math.max(8, exportPct || 12)}%` }" />
            <span v-if="busyLabel" class="text-[11px] text-white/55 tracking-wide">{{ busyLabel }}</span>
          </div>
        </div>

        <div
          class="mc-dock mc-dock--mobile absolute inset-x-0 bottom-0 z-20 flex-shrink-0 px-3 pt-4 md:px-4 transition-opacity duration-200"
          :class="{ 'opacity-0 pointer-events-none': !paintMode && !keyboardOpen && chromeHidden }"
          :style="dockPaddingStyle"
        >
          <template v-if="activeType === 'photo'">
            <!-- Paint tools -->
            <div v-if="paintMode" class="mb-3 space-y-2.5">
              <div class="flex items-center justify-center gap-1.5 flex-wrap">
                <button type="button" class="mc-tool" :class="{ active: paintTool === 'pen' }" :title="$t('messenger.mediaPaintPen')" @click="paintTool = 'pen'">
                  <SolarIcon name="pen" class="w-[18px] h-[18px]" />
                </button>
                <button type="button" class="mc-tool" :class="{ active: paintTool === 'eraser' }" :title="$t('messenger.mediaPaintEraser')" @click="paintTool = 'eraser'">
                  <SolarIcon name="eraser" class="w-[18px] h-[18px]" />
                </button>
                <button type="button" class="mc-tool" :class="{ active: paintTool === 'text' }" :title="$t('messenger.mediaPaintText')" @click="paintTool = 'text'">
                  <span class="text-[13px] font-extrabold leading-none">T</span>
                </button>
                <button type="button" class="mc-tool" :class="{ active: paintTool === 'emoji' }" :title="$t('messenger.mediaPaintEmoji')" @click="paintTool = 'emoji'">
                  <SolarIcon name="emoji" class="w-[18px] h-[18px]" />
                </button>
                <span class="mc-tool-sep" aria-hidden="true" />
                <button type="button" class="mc-tool" :disabled="!canUndoPaint" :title="$t('messenger.mediaPaintUndo')" @click="onPaintUndo">
                  <SolarIcon name="undo" class="w-[18px] h-[18px]" />
                </button>
                <button type="button" class="mc-tool" :disabled="!canRedoPaint" :title="$t('messenger.mediaPaintRedo')" @click="onPaintRedo">
                  <SolarIcon name="redo" class="w-[18px] h-[18px]" />
                </button>
                <button type="button" class="mc-tool active" :title="$t('messenger.mediaPaintDone')" @click="exitPaintMode">
                  <SolarIcon name="check" class="w-[18px] h-[18px]" />
                </button>
              </div>
              <div v-if="paintTool === 'pen' || paintTool === 'text'" class="flex items-center justify-center gap-2">
                <button
                  v-for="c in paintColors"
                  :key="c"
                  type="button"
                  class="mc-color"
                  :class="{ on: paintColor === c }"
                  :style="{ background: c }"
                  @click="paintColor = c"
                />
              </div>
              <div v-if="paintTool === 'pen' || paintTool === 'eraser'" class="flex items-center justify-center gap-2" dir="ltr">
                <button
                  v-for="t in paintThicknesses"
                  :key="t"
                  type="button"
                  class="mc-thick"
                  :class="{ on: paintThickness === t }"
                  @click="paintThickness = t"
                >
                  <span class="mc-thick-dot" :style="{ width: `${6 + t}px`, height: `${6 + t}px` }" />
                </button>
              </div>
              <div v-if="paintTool === 'emoji'" class="mc-emoji-row" dir="ltr">
                <button
                  v-for="em in quickEmojis"
                  :key="em"
                  type="button"
                  class="mc-emoji"
                  :class="{ on: paintEmoji === em }"
                  @click="paintEmoji = em"
                ><img :src="emojiImgUrl(em)" :alt="em" class="w-5 h-5 mx-auto object-contain" loading="lazy" @error="onEmojiImgError($event, em)" /></button>
              </div>
            </div>

            <!-- Filter tools (under its own button, like paint) -->
            <div v-else-if="filterMode" class="mb-3 space-y-2">
              <div class="flex items-center justify-center gap-1.5 mb-1">
                <button type="button" class="mc-tool" :title="$t('messenger.mediaFilters')" aria-hidden="true">
                  <SolarIcon name="tuning" class="w-[18px] h-[18px]" />
                </button>
                <span class="mc-tool-sep" aria-hidden="true" />
                <button type="button" class="mc-tool active" :title="$t('messenger.mediaPaintDone')" @click="exitFilterMode">
                  <SolarIcon name="check" class="w-[18px] h-[18px]" />
                </button>
              </div>
              <div class="mc-filters" dir="ltr">
                <button
                  v-for="f in filters"
                  :key="f.id"
                  type="button"
                  class="mc-filter"
                  :class="{ active: filterId === f.id }"
                  :title="$t(f.labelKey)"
                  :aria-label="$t(f.labelKey)"
                  @click="setFilter(f.id)"
                >
                  <span
                    class="mc-filter-thumb"
                    :style="{ filter: f.css === 'none' ? 'none' : f.css, backgroundImage: activeEditedBaseUrl ? `url(${activeEditedBaseUrl})` : 'none' }"
                  />
                  <span class="mc-filter-label">{{ $t(f.labelKey) }}</span>
                </button>
              </div>
            </div>

            <!-- Telegram-style Crop & Straighten bar (custom free crop + rotation wheel) -->
            <div v-else-if="cropMode" class="mb-1 pt-1" dir="ltr">
              <div
                class="text-center text-[13px] font-semibold mc-latin-num leading-none mb-2 transition-colors"
                :class="Math.abs(fineAngle) >= 0.05 ? 'text-[var(--tg-blue-dark,#6ab2f2)]' : 'text-white/95'"
              >
                {{ fineAngleDisplay }}
              </div>
              <div class="flex items-center gap-2.5 px-1">
                <button
                  type="button"
                  class="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 transition active:scale-95"
                  :class="flipX ? 'text-[var(--tg-blue-dark,#6ab2f2)] bg-[rgba(var(--tg-blue-rgb,51,144,236),0.18)]' : 'text-white/90 hover:bg-white/10'"
                  :title="$t('messenger.flipHorizontal') || 'قرینه افقی'"
                  :aria-label="$t('messenger.flipHorizontal') || 'قرینه افقی'"
                  @click="toggleFlipX"
                >
                  <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 3v18" stroke-dasharray="2 2.5" />
                    <path d="M8 6H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3V6z" />
                    <path d="M16 6h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-3V6z" fill="currentColor" fill-opacity="0.25" />
                  </svg>
                </button>

                <div
                  ref="rotateWheelEl"
                  class="mc-rotate-wheel relative flex-1 h-9 overflow-hidden cursor-ew-resize select-none touch-none flex items-center justify-center"
                  @pointerdown="onRotateWheelDown"
                >
                  <div
                    class="flex items-center gap-[9px] pointer-events-none will-change-transform"
                    :style="{ transform: `translateX(${-fineAngle * 4.4}px)` }"
                  >
                    <span
                      v-for="tick in 37"
                      :key="`tk-${tick}`"
                      class="w-[1.5px] rounded-full flex-shrink-0 transition-colors"
                      :class="(tick - 19) % 6 === 0 ? 'h-4 bg-white/80' : 'h-2.5 bg-white/40'"
                    />
                  </div>
                  <div class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[2.5px] h-5 rounded-full bg-[var(--tg-blue,#3390ec)] shadow-[0_0_8px_rgba(var(--tg-blue-rgb,51,144,236),0.75)] pointer-events-none" />
                </div>

                <button
                  type="button"
                  class="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-white/90 hover:bg-white/10 transition active:scale-95"
                  :title="$t('messenger.mediaRotate')"
                  :aria-label="$t('messenger.mediaRotate')"
                  @click="rotate90"
                >
                  <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M10 8.5L15.5 14L10 19.5L4.5 14Z" />
                    <path d="M13.5 5.2A6.8 6.8 0 0 1 19.8 11.5" />
                    <path d="M17.3 9.7L19.8 12L21.8 9.2" />
                  </svg>
                </button>
              </div>

              <div class="flex items-center justify-between px-2 pt-3">
                <button
                  type="button"
                  class="px-3 py-1.5 rounded-xl text-[13px] font-semibold text-white/90 hover:bg-white/10 active:scale-95 transition uppercase tracking-wide"
                  @click="exitCropMode(false)"
                >
                  {{ $t('messenger.cancel') }}
                </button>
                <button
                  type="button"
                  class="px-3 py-1.5 rounded-xl text-[13px] font-semibold transition uppercase tracking-wide"
                  :class="hasCropChanges ? 'text-white/90 hover:bg-white/10 active:scale-95' : 'text-white/35 cursor-default'"
                  :disabled="!hasCropChanges"
                  @click="resetCropMode"
                >
                  {{ $t('messenger.reset') || 'بازنشانی' }}
                </button>
                <button
                  type="button"
                  class="px-3 py-1.5 rounded-xl text-[13px] font-bold text-[var(--tg-blue-dark,#6ab2f2)] hover:bg-[rgba(var(--tg-blue-rgb,51,144,236),0.15)] active:scale-95 transition uppercase tracking-wide"
                  @click="exitCropMode(true)"
                >
                  {{ $t('messenger.crop') || 'برش' }}
                </button>
              </div>
            </div>
          </template>

          <template v-else-if="activeType === 'video'">
            <!-- Telegram-style Select Frame filmstrip + Save Cover bar -->
            <div v-if="coverPickerOpen" class="max-w-[420px] mx-auto w-full space-y-3 pb-1" dir="ltr">
              <div class="flex justify-center">
                <button
                  type="button"
                  class="px-3.5 py-1.5 rounded-full bg-[rgba(28,32,38,0.68)] backdrop-blur-xl text-[12px] font-semibold text-white/95 hover:bg-black/75 transition flex items-center gap-1.5 shadow-lg"
                  @click="$refs.coverGalleryInput?.click()"
                >
                  <span>{{ $t('messenger.chooseFromGallery') || 'انتخاب از گالری' }}</span>
                  <svg class="w-3.5 h-3.5 opacity-80" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>
                <input
                  ref="coverGalleryInput"
                  type="file"
                  accept="image/*"
                  class="hidden"
                  @change="onCoverGalleryPicked"
                />
              </div>

              <div
                ref="coverFilmstrip"
                class="mc-cover-strip relative h-12 rounded-xl overflow-hidden bg-black/50 touch-none select-none cursor-ew-resize"
                @pointerdown="onCoverStripDown"
              >
                <div class="absolute inset-0 flex pointer-events-none">
                  <template v-if="videoFrames.length">
                    <img v-for="(fr, fi) in videoFrames" :key="`cov-${fi}`" :src="fr" alt="" class="flex-1 min-w-0 h-full object-cover" draggable="false" />
                  </template>
                  <div v-else class="mc-trim-frames-skel" />
                </div>
                <div
                  class="mc-cover-selector"
                  :style="{ left: `${coverThumbPct}%` }"
                />
              </div>

              <button
                type="button"
                class="w-full h-12 rounded-full bg-[var(--tg-blue,#3390ec)] hover:bg-[var(--tg-blue-hover,#2a82da)] text-[var(--tg-on-accent,#fff)] text-[14px] font-bold shadow-lg active:scale-[0.99] transition"
                @click="saveVideoCover"
              >
                {{ $t('messenger.saveCover') || 'ذخیره کاور' }}
              </button>
            </div>

            <template v-else>
            <div v-if="!keyboardOpen" class="mc-trim-wrap max-w-[400px] mx-auto w-full mb-2.5" dir="ltr">
              <div v-if="videoDuration > 0" class="flex items-center justify-center mb-1.5">
                <button
                  type="button"
                  class="px-3 py-1 rounded-full bg-black/45 backdrop-blur-md text-[11.5px] font-semibold text-white/90 hover:bg-black/60 transition flex items-center gap-1"
                  @click="openCoverPicker"
                >
                  <SolarIcon name="photo" class="w-3.5 h-3.5 text-white/80" />
                  <span>{{ $t('messenger.editCover') || 'تغییر کاور' }}</span>
                </button>
              </div>
              <div class="mc-trim-meta">
                <span>{{ formatDuration(trimStart) }}</span>
                <span class="mc-trim-len">{{ formatDuration(videoCurrent) }} / {{ formatDuration(Math.max(0, trimEnd - trimStart)) }}</span>
                <span>{{ formatDuration(trimEnd) }}</span>
              </div>
              <div class="mc-trim mc-trim--filmstrip" @pointerdown="onTrimPointerDown">
                <div class="mc-trim-frames" aria-hidden="true">
                  <template v-if="videoFrames.length">
                    <img v-for="(fr, fi) in videoFrames" :key="fi" :src="fr" alt="" class="mc-trim-frame" draggable="false" />
                  </template>
                  <div v-else class="mc-trim-frames-skel" />
                </div>
                <div class="mc-trim-range" :style="trimRangeStyle" />
                <div class="mc-trim-handle start" :style="{ left: `${trimStartPct}%` }" data-handle="start" />
                <div class="mc-trim-handle end" :style="{ left: `${trimEndPct}%` }" data-handle="end" />
                <div class="mc-trim-playhead" :style="{ left: `${playheadPct}%` }" />
              </div>
            </div>
            <div v-if="speedMenuOpen && !keyboardOpen" class="mc-speed-bar mb-2.5" dir="ltr">
              <button
                v-for="spd in speedOptions"
                :key="spd"
                type="button"
                class="mc-speed-chip"
                :class="{ active: playbackSpeed === spd }"
                @click="setPlaybackSpeed(spd)"
              >
                {{ spd }}x
              </button>
            </div>
            </template>
          </template>

          <template v-if="!inPhotoSubMode && !coverPickerOpen && qualityOpen">
            <div class="mc-quality-bar px-1.5 pt-1.5 pb-1">
              <div class="flex items-center justify-between text-[12px] font-medium text-white/85 mb-2" dir="ltr">
                <span>{{ $t('messenger.smallerSize') || 'حجم کمتر' }}</span>
                <span>{{ $t('messenger.higherQuality') || 'کیفیت بالاتر' }}</span>
              </div>
              <div
                ref="qualityTrackEl"
                class="relative h-8 flex items-center cursor-pointer select-none touch-none mx-2"
                dir="ltr"
                @pointerdown="onQualityTrackPointerDown"
              >
                <div class="relative w-full h-[3px] rounded-full bg-white/25">
                  <div
                    class="absolute left-0 top-0 bottom-0 rounded-full bg-[var(--tg-blue,#3390ec)] transition-[width] duration-100"
                    :style="{ width: qualityTrackPct + '%' }"
                  />
                  <button
                    v-for="(preset, idx) in activeQualityPresets"
                    :key="preset.id"
                    type="button"
                    class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-150 focus:outline-none"
                    :class="idx === activeQualityIndex
                      ? 'w-4 h-4 bg-[var(--tg-blue,#3390ec)] shadow-[0_0_0_4px_rgba(var(--tg-blue-rgb,51,144,236),0.28)] z-10'
                      : idx < activeQualityIndex
                        ? 'w-2.5 h-2.5 bg-[var(--tg-blue,#3390ec)]'
                        : 'w-2.5 h-2.5 bg-white/45'"
                    :style="{ left: (activeQualityPresets.length > 1 ? (idx / (activeQualityPresets.length - 1)) * 100 : 0) + '%' }"
                    :aria-label="preset.label"
                    @click.stop="selectQualityPresetAt(idx)"
                  />
                </div>
              </div>
              <div class="relative h-4 mx-2 mt-0.5 select-none pointer-events-none" dir="ltr">
                <span
                  v-for="(preset, idx) in activeQualityPresets"
                  :key="'lbl-' + preset.id"
                  class="mc-latin-num absolute top-0 -translate-x-1/2 text-[10.5px] font-semibold leading-none transition-colors"
                  :class="idx === activeQualityIndex ? 'text-[var(--tg-blue-dark,#6ab2f2)]' : 'text-white/55'"
                  :style="{ left: (activeQualityPresets.length > 1 ? (idx / (activeQualityPresets.length - 1)) * 100 : 0) + '%' }"
                >
                  {{ preset.label }}
                </span>
              </div>
              <div class="flex items-center justify-between mt-3 pt-0.5" dir="ltr">
                <button
                  type="button"
                  class="mc-icon-btn"
                  :title="$t('messenger.cancel')"
                  :aria-label="$t('messenger.cancel')"
                  @click="cancelQualityPicker"
                >
                  <SolarIcon name="close" class="w-4 h-4" />
                </button>
                <div class="px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-[12px] font-semibold text-white/90 mc-latin-num">
                  {{ qualityChipLabel }}<span v-if="estimatedOutput?.size"> · ~{{ formatBytes(estimatedOutput.size) }}</span>
                </div>
                <button
                  type="button"
                  class="w-9 h-9 rounded-full bg-[var(--tg-blue,#3390ec)] hover:bg-[var(--tg-blue-hover,#2a82da)] text-[var(--tg-on-accent,#fff)] flex items-center justify-center shadow-[0_4px_14px_rgba(var(--tg-blue-rgb,51,144,236),0.35)] active:scale-95 transition flex-shrink-0"
                  :title="$t('messenger.done') || 'تایید'"
                  :aria-label="$t('messenger.done') || 'تایید'"
                  @click="confirmQualityPicker"
                >
                  <SolarIcon name="checkBold" class="w-4 h-4" />
                </button>
              </div>
            </div>
          </template>

          <template v-if="!inPhotoSubMode && !coverPickerOpen && !qualityOpen">
            <div class="flex items-end gap-2">
              <div
                class="mc-caption mc-caption--mobile-glass flex-1 min-w-0 flex items-end gap-1.5 !py-1.5 !px-3"
                :class="{ 'is-focused-mobile': captionFocused }"
              >
                <button
                  type="button"
                  class="flex-shrink-0 w-7 h-7 mb-0.5 rounded-full flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 transition"
                  :class="{ 'text-[var(--tg-blue-dark,#6ab2f2)]': captionEmojiOpen }"
                  :aria-label="$t('messenger.emoji') || 'ایموجی'"
                  @pointerdown.prevent
                  @click="toggleCaptionEmoji('fs')"
                >
                  <SolarIcon :name="captionEmojiOpen ? 'keyboard' : 'emoji'" class="w-5 h-5" />
                </button>
                <textarea
                  ref="captionInputFs"
                  v-model="caption"
                  v-no-autofill="'strong'"
                  name="messenger-caption"
                  rows="1"
                  :dir="captionDir"
                  :placeholder="$t('messenger.captionPlaceholder')"
                  class="custom-scrollbar flex-1 min-w-0 resize-none bg-transparent border-0 py-1 text-[14px] leading-[1.35] text-white placeholder:text-white/65 focus:outline-none max-h-[88px]"
                  :enterkeyhint="isMobileViewport ? 'done' : 'send'"
                  @keydown.enter.exact="isMobileViewport ? ($event.preventDefault(), confirmCaptionEdit()) : ($event.preventDefault(), onSendBtnClick())"
                  @focus="onCaptionFocus"
                  @blur="onCaptionBlur"
                  @input="autoGrowCaption"
                />
              </div>
              <button
                v-if="(keyboardOpen || captionEmojiOpen) && isMobileViewport"
                type="button"
                class="w-10 h-10 rounded-full bg-[var(--tg-blue,#3390ec)] text-[var(--tg-on-accent,#fff)] flex items-center justify-center shadow-lg active:scale-95 transition flex-shrink-0"
                :aria-label="$t('messenger.done') || 'تایید'"
                @pointerdown.prevent
                @click="confirmCaptionEdit"
              >
                <SolarIcon name="checkBold" class="w-[18px] h-[18px]" />
              </button>
            </div>

            <!-- Unified Telegram-style bottom action bar: dark glass edit pill + blue send button -->
            <div v-if="(!keyboardOpen && !captionEmojiOpen) || !isMobileViewport" class="flex items-center justify-between gap-2.5 mt-2.5">
              <div v-if="activeType === 'photo'" class="mc-mobile-pill flex items-center gap-1 flex-1 max-w-[270px] justify-around px-2 py-1">
                <button
                  type="button"
                  class="mc-mobile-pill-btn"
                  :class="{ 'text-[var(--tg-blue-dark,#6ab2f2)]': Boolean(activeItem?.draft?.cropData || rotation || Math.abs(fineAngle) >= 0.05 || flipX) }"
                  :title="$t('messenger.crop') || 'برش'"
                  @click="enterCropMode"
                >
                  <SolarIcon name="crop" class="w-5 h-5" />
                </button>
                <button
                  type="button"
                  class="mc-mobile-pill-btn"
                  :class="{ 'text-[var(--tg-blue-dark,#6ab2f2)]': paintHasEdits(paintState) }"
                  :title="$t('messenger.mediaPaint')"
                  @click="enterPaintMode"
                >
                  <SolarIcon name="pen" class="w-5 h-5" />
                </button>
                <button
                  type="button"
                  class="mc-mobile-pill-btn"
                  :title="$t('messenger.mediaQualityTitle')"
                  @click="openQualitySlider"
                >
                  <span class="mc-latin-badge h-7 min-w-[36px] px-2 rounded-lg bg-white/12 text-[11.5px] font-bold text-white/95">{{ qualityChipLabel }}</span>
                </button>
                <button
                  type="button"
                  class="mc-mobile-pill-btn"
                  :class="{ 'text-[var(--tg-blue-dark,#6ab2f2)]': filterId !== 'original' }"
                  :title="$t('messenger.mediaFilters')"
                  @click="enterFilterMode"
                >
                  <SolarIcon name="tuning" class="w-5 h-5" />
                </button>
              </div>
              <div v-else-if="activeType === 'video'" class="mc-mobile-pill flex items-center gap-1 flex-1 max-w-[290px] justify-around px-2 py-1">
                <button type="button" class="mc-mobile-pill-btn" :title="videoPlaying ? 'Pause' : 'Play'" @click="toggleVideoPlay">
                  <SolarIcon :name="videoPlaying ? 'pause' : 'play'" class="w-5 h-5" />
                </button>
                <button type="button" class="mc-mobile-pill-btn" :title="muteAudio ? $t('messenger.mediaAsGif') : $t('messenger.mediaWithSound')" @click="muteAudio = !muteAudio">
                  <span v-if="muteAudio" class="mc-latin-badge h-7 min-w-[36px] px-2 rounded-lg bg-[rgba(var(--tg-blue-rgb,51,144,236),0.24)] text-[var(--tg-blue-dark,#6ab2f2)] text-[11.5px] font-bold tracking-wide">GIF</span>
                  <SolarIcon v-else name="volumeLoud" class="w-5 h-5" />
                </button>
                <button type="button" class="mc-mobile-pill-btn" :title="$t('messenger.mediaQualityTitle')" @click="openQualitySlider">
                  <span class="mc-latin-badge h-7 min-w-[36px] px-2 rounded-lg bg-white/12 text-[11.5px] font-bold text-white/95">{{ qualityChipLabel }}</span>
                </button>
                <button type="button" class="mc-mobile-pill-btn" :class="{ 'text-[var(--tg-blue-dark,#6ab2f2)]': speedMenuOpen || playbackSpeed !== 1 }" @click="speedMenuOpen = !speedMenuOpen">
                  <span class="mc-latin-num h-7 min-w-[36px] px-2 rounded-lg inline-flex items-center justify-center text-[11.5px] font-bold tabular-nums leading-none" :class="speedMenuOpen || playbackSpeed !== 1 ? 'bg-[rgba(var(--tg-blue-rgb,51,144,236),0.24)] text-[var(--tg-blue-dark,#6ab2f2)]' : 'bg-white/12 text-white/95'">{{ playbackSpeed }}x</span>
                </button>
                <button type="button" class="mc-mobile-pill-btn" :title="$t('messenger.mediaSendFromHere')" @click="setSendFromHere">
                  <SolarIcon name="scissors" class="w-5 h-5" />
                </button>
              </div>
              <div v-else class="flex-1" />

              <button
                type="button"
                class="w-11 h-11 rounded-full bg-[var(--tg-blue,#3390ec)] hover:bg-[var(--tg-blue-hover,#2a82da)] text-[var(--tg-on-accent,#fff)] flex items-center justify-center shadow-[0_6px_18px_rgba(var(--tg-blue-rgb,51,144,236),0.38)] active:scale-95 transition flex-shrink-0"
                :disabled="busy || !canSend"
                :aria-label="$t('messenger.send')"
                @pointerdown="onSendBtnPointerDown"
                @pointerup="onSendBtnPointerUp"
                @pointercancel="onSendBtnPointerUp"
                @pointerleave="onSendBtnPointerUp"
                @click="onSendBtnClick"
              >
                <span v-if="busy" class="text-[10px] font-semibold tabular-nums tracking-tight">{{ exportPct > 0 ? `${exportPct}%` : '…' }}</span>
                <SolarIcon v-else name="sendBold" class="w-[19px] h-[19px] rtl:-scale-x-100" />
              </button>
            </div>
            <MessengerEmojiPicker
              v-if="captionEmojiOpen && isFullscreenType"
              mobile
              emoji-only
              class="mc-caption-emoji-dock mc-caption-emoji-dock--fs mt-2.5 rounded-2xl overflow-hidden shadow-2xl"
              :style="{ height: `${emojiPanelHeightPx}px` }"
              @select="insertCaptionEmoji"
              @backspace="backspaceCaption"
            />
          </template>
        </div>
        </div>
        </div>
      </div>
    </transition>

    <!-- Ask album vs individual when sending multiple -->
    <transition name="mc-fade">
      <div
        v-if="askGroupOpen"
        class="fixed inset-0 z-[2000000060] flex items-end sm:items-center justify-center bg-black/55 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
        @click.self="onAskGroupClose"
      >
        <div class="w-full max-w-sm rounded-3xl tg-confirm-panel !w-full !max-w-sm text-[var(--tg-text)] shadow-2xl p-5 border-0">
          <h3 class="text-[16px] font-bold text-center">{{ $t('messenger.mediaSendModeTitle') }}</h3>
          <p class="mt-1.5 text-[13px] text-[var(--tg-text-secondary)] text-center leading-relaxed">
            {{ $t('messenger.mediaSendModeHint', { count: selectedCount }) }}
          </p>
          <div class="mt-4 space-y-1.5">
            <button
              type="button"
              class="w-full h-11 rounded-xl text-[14px] font-semibold bg-transparent hover:bg-[rgba(var(--tg-blue-rgb,51,144,236),0.1)] text-[var(--tg-blue)] transition"
              @click="onGroupModePicked('album')"
            >
              {{ $t('messenger.mediaSendAsAlbum') }}
            </button>
            <button
              type="button"
              class="w-full h-11 rounded-xl text-[14px] font-semibold bg-transparent hover:bg-[rgba(var(--tg-blue-rgb,51,144,236),0.1)] text-[var(--tg-blue)] transition"
              @click="onGroupModePicked('separate')"
            >
              {{ $t('messenger.mediaSendSeparately') }}
            </button>
            <button
              type="button"
              class="w-full h-10 rounded-xl text-[13px] font-medium bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.07] text-[var(--tg-text-secondary)] transition"
              @click="onAskGroupClose"
            >
              {{ $t('messenger.cancel') }}
            </button>
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<script>
import { defineAsyncComponent } from 'vue';
// vue-cropperjs touches window at import — load only on the client.
const VueCropper = import.meta.client
  ? defineAsyncComponent(async () => {
      await import('cropperjs/dist/cropper.css')
      return (await import('vue-cropperjs')).default
    })
  : { name: 'VueCropperStub', render() { return null } }
import BottomSheetDrawer from '@/views/components/common/BottomSheetDrawer.vue';
import { fileExtColor, fileExtension, formatBytes, formatDuration, mediaTypeLabelKey } from './mediaHelpers';
import { MESSENGER_SHEET_PANEL, MESSENGER_SHEET_BACKDROP } from './sheetStyles';
import {
  PHOTO_FILTERS,
  PHOTO_QUALITY_COMPRESSED,
  PHOTO_QUALITY_ORIGINAL,
  VIDEO_COMPRESS,
  VIDEO_ORIGINAL,
  getVideoQualityPresets,
  exportFilteredImage,
  estimateMediaOutput,
  getPhotoFilter,
  remuxVideoSegment,
  videoNeedsProcessing,
} from './mediaEdit';
import MediaPaintOverlay from './MediaPaintOverlay.vue';
import MessengerEmojiPicker from './MessengerEmojiPicker.vue';
import SolarIcon from './SolarIcon.vue';
import { registerOverlay, OVERLAY_PRIORITY } from './interactionManagers';
import { emojiImgUrl, onEmojiImgError } from './emojiRender';
import {
  PAINT_COLORS,
  PAINT_THICKNESSES,
  QUICK_EMOJIS,
  emptyPaintState,
  clonePaintState,
  paintHasEdits,
  canUndoPaint,
  canRedoPaint,
  undoPaint,
  redoPaint,
  applyPaintToCanvas,
} from './mediaPaint';

function emptyDraft() {
  return {
    filterId: 'original',
    aspectMode: 'free',
    rotation: 0,
    fineAngle: 0,
    flipX: false,
    trimStart: 0,
    trimEnd: 0,
    muteAudio: false,
    playbackSpeed: 1,
    trimSet: false,
    cropData: null,
    canvasData: null,
    cropBoxData: null,
    paint: emptyPaintState(),
  };
}

export default {
  name: 'MediaComposerSheet',
  components: { BottomSheetDrawer, VueCropper, MediaPaintOverlay, MessengerEmojiPicker, SolarIcon },
  props: {
    open: { type: Boolean, default: false },
    type: { type: String, default: 'photo' },
    recipientName: { type: String, default: '' },
    file: { type: [File, Blob], default: null },
    fileName: { type: String, default: '' },
    previewUrl: { type: String, default: '' },
    coverUrl: { type: String, default: '' },
    size: { type: Number, default: 0 },
    duration: { type: Number, default: null },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
    /** Multi gallery items: { id, type, file, fileName, previewUrl, size, duration, width, height } */
    items: { type: Array, default: () => [] },
    initialCaption: { type: String, default: '' },
    preserveOriginal: { type: Boolean, default: false },
  },
  emits: ['close', 'send', 'send-batch'],
  data() {
    return {
      caption: '',
      captionEmojiOpen: false,
      filterId: 'original',
      aspectMode: 'free',
      rotation: 0,
      fineAngle: 0,
      flipX: false,
      cropperKey: 0,
      busy: false,
      exportPct: 0,
      busyLabel: '',
      videoDuration: 0,
      trimStart: 0,
      trimEnd: 0,
      videoCurrent: 0,
      videoPlaying: false,
      videoFrames: [],
      coverPickerOpen: false,
      coverTimeSec: 0,
      coverDraftUrl: '',
      muteAudio: false,
      sheetAudioPlaying: false,
      sheetAudioCurrent: 0,
      sheetAudioDuration: 0,
      sheetAudioSpeed: 1,
      playbackSpeed: 1,
      speedMenuOpen: false,
      speedOptions: [0.5, 1, 1.5, 2],
      trimming: null,
      draftItems: [],
      activeIndex: 0,
      compress: false,
      videoQualityId: 'original',
      photoQualityId: 'compressed',
      qualityBackup: null,
      groupMode: null, // null | 'album' | 'separate'
      menuOpen: false,
      qualityOpen: false,
      askGroupOpen: false,
      pendingSend: false,
      // Paint / draw (non-destructive until send)
      cropMode: false,
      mobileStripOpen: false,
      chromeHidden: false,
      winWidth: typeof window !== 'undefined' ? window.innerWidth : 1024,
      paintMode: false,
      filterMode: false,
      paintState: emptyPaintState(),
      paintTool: 'pen',
      paintColor: PAINT_COLORS[0],
      paintThickness: 4,
      paintEmoji: QUICK_EMOJIS[0],
      paintColors: PAINT_COLORS,
      paintThicknesses: PAINT_THICKNESSES,
      quickEmojis: QUICK_EMOJIS,
      paintFitStyle: { width: '100%', height: '100%', left: '0', top: '0' },
      paintNatural: { w: 0, h: 0 },
      dragIndex: null,
      dragOverIndex: null,
      bodyLock: null,
      // Visual Viewport — keep composer above the soft keyboard (Telegram-like).
      vvHeight: null,
      vvOffsetTop: 0,
      keyboardInset: 0,
      lastKeyboardHeight: 260,
      captionFocused: false,
    };
  },
  computed: {
    sheetPanelClass() {
      return `${MESSENGER_SHEET_PANEL} !bg-white/85 dark:!bg-[#0a0a0c]/85 backdrop-blur-2xl border-t border-black/[0.08] dark:border-white/[0.1] text-gray-900 dark:text-white`;
    },
    sheetBackdropClass() { return MESSENGER_SHEET_BACKDROP; },
    sheetAudioTotal() {
      return this.sheetAudioDuration || Number(this.duration) || 0;
    },
    sheetAudioPct() {
      const total = this.sheetAudioTotal;
      if (!total || total <= 0) return 0;
      return Math.max(0, Math.min(100, (this.sheetAudioCurrent / total) * 100));
    },
    keyboardOpen() {
      if (this.isMobileViewport) return !!this.captionFocused;
      return this.keyboardInset > 80 || this.captionFocused;
    },
    fsViewportStyle() {
      if (this.isMobileViewport) return {};
      if (typeof window !== 'undefined' && window.innerWidth >= 1024) return {};
      if (this.vvHeight == null) return {};
      return {
        height: `${this.vvHeight}px`,
        top: `${this.vvOffsetTop}px`,
        bottom: 'auto',
        maxHeight: `${this.vvHeight}px`,
      };
    },
    stageKeyboardStyle() {
      if (this.isMobileViewport) {
        return { transform: 'scale(1)' };
      }
      const kb = this.captionEmojiOpen && this.isMobileViewport ? this.emojiPanelHeightPx : this.keyboardInset;
      if (kb < 80) {
        return {
          transform: 'scale(1)',
          transition: 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
        };
      }
      // Telegram: shrink the preview as the caption keyboard claims the bottom.
      const scale = Math.max(0.62, Math.min(1, 1 - (kb - 80) / 1400));
      return {
        transform: `scale(${scale})`,
        transformOrigin: 'center center',
        transition: 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
      };
    },
    isMobileViewport() {
      return this.winWidth < 768;
    },
    emojiPanelHeightPx() {
      if (!this.isMobileViewport) return 240;
      return Math.max(200, Math.min(360, Number(this.lastKeyboardHeight) || 260));
    },
    inPhotoSubMode() {
      return this.cropMode || this.paintMode || this.filterMode;
    },
    mobileSelectedCount() {
      return this.draftItems.filter((i) => i.selected).length;
    },
    mobilePhotoDisplayUrl() {
      return this.activeItem?.bakedPaintUrl || this.activeItem?.croppedPreviewUrl || this.activePreviewUrl;
    },
    activeEditedBaseUrl() {
      return this.activeItem?.croppedPreviewUrl || this.activePreviewUrl;
    },
    coverThumbPct() {
      const dur = this.videoDuration || 1;
      return Math.max(4, Math.min(96, (this.coverTimeSec / dur) * 100));
    },
    mobileVideoMetaLine() {
      const w = this.activeWidth || 0;
      const h = this.activeHeight || 0;
      const dur = this.formatDuration(Math.max(0, (this.trimEnd || this.videoDuration || 0) - (this.trimStart || 0)));
      const sizeStr = this.formatBytes(this.estimatedOutput?.size || this.activeSize || 0);
      const dims = (w > 0 && h > 0) ? `${w}×${h}, ` : '';
      return `${dims}${dur}, ~${sizeStr}`;
    },
    dockPaddingStyle() {
      const base = 'max(0.85rem, env(safe-area-inset-bottom))';
      if (this.isMobileViewport && this.keyboardInset > 0) {
        return {
          bottom: `${this.keyboardInset}px`,
          paddingBottom: '0.65rem',
        };
      }
      return { paddingBottom: base };
    },
    canUndoPaint() { return canUndoPaint(this.paintState); },
    canRedoPaint() { return canRedoPaint(this.paintState); },
    isMulti() {
      return Array.isArray(this.draftItems) && this.draftItems.length > 1;
    },
    isFullscreenType() {
      if (this.draftItems.length) {
        return this.draftItems.some((i) => i.type === 'photo' || i.type === 'video');
      }
      return this.type === 'photo' || this.type === 'video';
    },
    isSheetType() {
      if (this.isFullscreenType) return false;
      if (this.draftItems.length) {
        return this.draftItems.every((i) => i.type === 'file' || i.type === 'audio' || i.type === 'voice');
      }
      return this.type === 'voice' || this.type === 'audio' || this.type === 'file';
    },
    captionDir() {
      const t = String(this.caption || '');
      for (let i = 0; i < t.length; i += 1) {
        const code = t.codePointAt(i);
        if (code > 0xffff) i += 1;
        if (
          (code >= 0x0590 && code <= 0x05FF)
          || (code >= 0x0600 && code <= 0x06FF)
          || (code >= 0x0750 && code <= 0x077F)
          || (code >= 0x08A0 && code <= 0x08FF)
          || (code >= 0xFB50 && code <= 0xFDFF)
          || (code >= 0xFE70 && code <= 0xFEFF)
        ) return 'rtl';
        if (
          (code >= 0x0041 && code <= 0x005A)
          || (code >= 0x0061 && code <= 0x007A)
          || (code >= 0x00C0 && code <= 0x024F)
          || (code >= 0x0400 && code <= 0x04FF)
        ) return 'ltr';
      }
      const loc = String(this.$i18n?.locale || 'fa').toLowerCase();
      if (loc.startsWith('fa') || loc.startsWith('ar') || loc.startsWith('he') || loc.startsWith('ur')) {
        return 'rtl';
      }
      return 'ltr';
    },
    isFileSheetMulti() {
      return this.isSheetType && this.draftItems.length > 1;
    },
    visualSelectedCount() {
      return this.draftItems.filter((i) => i.selected && (i.type === 'photo' || i.type === 'video')).length;
    },
    canAlbum() {
      return this.isMulti && this.visualSelectedCount > 1;
    },
    showComposeMenu() {
      if (this.busy) return false;
      return this.canAlbum || this.activeType === 'photo' || this.activeType === 'video';
    },
    activeItem() {
      return this.draftItems[this.activeIndex] || null;
    },
    activeItemId() {
      return this.activeItem?.id || 'single';
    },
    activeType() {
      return this.activeItem?.type || this.type;
    },
    activePreviewUrl() {
      return this.activeItem?.previewUrl || this.previewUrl;
    },
    activeCropperSrc() {
      return this.activeItem?.paintedUncroppedUrl || this.activePreviewUrl;
    },
    activeFile() {
      return this.activeItem?.file || this.file;
    },
    activeFileName() {
      return this.activeItem?.fileName || this.fileName;
    },
    activeSize() {
      return this.activeItem?.size ?? this.size;
    },
    activeDuration() {
      return this.activeItem?.duration ?? this.duration;
    },
    activeWidth() {
      return this.activeItem?.width ?? this.width;
    },
    activeHeight() {
      return this.activeItem?.height ?? this.height;
    },
    selectedCount() {
      return this.draftItems.filter((i) => i.selected).length;
    },
    canSend() {
      if (this.isMulti) return this.selectedCount > 0;
      if (this.activeType === 'file') return !!this.activeFile;
      return !!this.activePreviewUrl || !!this.activeFile;
    },
    title() {
      return this.$t(mediaTypeLabelKey(this.type));
    },
    fileMetaLine() {
      const parts = [];
      if (this.activeSize) parts.push(formatBytes(this.activeSize));
      if (this.activeDuration != null) parts.push(formatDuration(this.activeDuration));
      if (this.activeWidth && this.activeHeight) parts.push(`${this.activeWidth}×${this.activeHeight}`);
      const ext = (this.activeFileName || '').split('.').pop();
      if (ext && ext !== this.activeFileName) parts.push(String(ext).toUpperCase());
      return parts.join(' · ');
    },
    activeQualityPresets() {
      if (this.activeType === 'video') {
        return getVideoQualityPresets(this.activeWidth, this.activeHeight);
      }
      return [
        { id: 'low', label: '720', quality: 0.62, maxEdge: 960, compress: true },
        { id: 'compressed', label: 'HD', quality: PHOTO_QUALITY_COMPRESSED.quality, maxEdge: PHOTO_QUALITY_COMPRESSED.maxEdge, compress: true },
        { id: 'original', label: 'Original', quality: PHOTO_QUALITY_ORIGINAL.quality, maxEdge: PHOTO_QUALITY_ORIGINAL.maxEdge, compress: false },
      ];
    },
    activeQualityIndex() {
      const list = this.activeQualityPresets;
      if (!list.length) return 0;
      const targetId = this.activeType === 'video' ? this.videoQualityId : this.photoQualityId;
      let idx = list.findIndex((p) => p.id === targetId);
      if (idx === -1) {
        idx = this.compress ? Math.max(0, list.length - 2) : list.length - 1;
      }
      return Math.max(0, Math.min(list.length - 1, idx));
    },
    activeQualityPreset() {
      return this.activeQualityPresets[this.activeQualityIndex] || null;
    },
    qualityTrackPct() {
      const len = this.activeQualityPresets.length;
      if (len <= 1) return 100;
      return Math.round((this.activeQualityIndex / (len - 1)) * 1000) / 10;
    },
    estimatedOutput() {
      return this.estimateFor(this.compress);
    },
    qualityChipLabel() {
      const out = this.estimatedOutput;
      if (this.activeType === 'video') {
        return this.activeQualityPreset?.label || out.label || (this.compress ? '720' : 'HD');
      }
      return this.compress ? (out.label || 'HD') : this.$t('messenger.mediaQualityOriginal');
    },
    sizeDeltaLabel() {
      const before = Number(this.activeSize) || 0;
      const after = Number(this.estimatedOutput?.size) || 0;
      if (!before || !after || after >= before * 0.98) return '';
      const pct = Math.round((1 - after / before) * 100);
      if (pct < 1) return '';
      return `−${pct}%`;
    },
    filters() {
      return PHOTO_FILTERS;
    },
    activeFilterCss() {
      return getPhotoFilter(this.filterId).css;
    },
    aspectOptions() {
      return [
        { id: 'free', label: this.$t('messenger.mediaAspectFree') },
        { id: '1:1', label: '1:1' },
        { id: '4:5', label: '4:5' },
        { id: '16:9', label: '16:9' },
      ];
    },
    aspectRatioValue() {
      return NaN;
    },
    fineAngleDisplay() {
      const a = Math.abs(this.fineAngle) < 0.05 ? 0 : this.fineAngle;
      return `${a.toFixed(1)}°`;
    },
    hasCropChanges() {
      return Boolean(
        this.rotation ||
        Math.abs(this.fineAngle) >= 0.05 ||
        this.flipX ||
        this.activeItem?.draft?.cropData
      );
    },
    trimStartPct() {
      const d = this.videoDuration || 1;
      return Math.max(0, Math.min(100, (this.trimStart / d) * 100));
    },
    trimEndPct() {
      const d = this.videoDuration || 1;
      return Math.max(0, Math.min(100, (this.trimEnd / d) * 100));
    },
    playheadPct() {
      const d = this.videoDuration || 1;
      return Math.max(0, Math.min(100, (this.videoCurrent / d) * 100));
    },
    trimRangeStyle() {
      return {
        left: `${this.trimStartPct}%`,
        width: `${Math.max(0, this.trimEndPct - this.trimStartPct)}%`,
      };
    },
  },
  watch: {
    open(v) {
      if (v) {
        this.resetEditor();
        this.lockBodyScroll();
        // Do NOT auto-focus the caption — keep the soft keyboard closed until
        // the user explicitly taps the field (Telegram mobile behavior).
        this.bindVisualViewport();
        this.captionFocused = false;
        this.captionEmojiOpen = false;
        this.blurCaptionInputs();
        this.$nextTick(() => {
          this.captionFocused = false;
          this.blurCaptionInputs();
        });
        this.cropMode = false;
        this.mobileStripOpen = false;
        this.chromeHidden = false;
        if (this._unregisterOverlay) {
          this._unregisterOverlay();
          this._unregisterOverlay = null;
        }
        this._unregisterOverlay = registerOverlay({
          kind: 'sheet',
          priority: OVERLAY_PRIORITY.sheet + 10,
          close: () => this.handleComposerBack(true),
        });
      } else {
        this.pauseVideo();
        this.unlockBodyScroll();
        this.unbindVisualViewport();
        this.captionFocused = false;
        this.menuOpen = false;
        this.qualityOpen = false;
        this.askGroupOpen = false;
        this.cropMode = false;
        this.mobileStripOpen = false;
        this.chromeHidden = false;
        this.paintMode = false;
        this.filterMode = false;
        if (this._unregisterOverlay) {
          this._unregisterOverlay();
          this._unregisterOverlay = null;
        }
      }
    },
    filterId() {
      this.$nextTick(() => this.applyCropperFilter());
    },
    paintMode(v) {
      if (v) {
        this.$nextTick(() => {
          this.onPaintBaseLoad();
          if (typeof ResizeObserver !== 'undefined' && this.$refs.paintStage && !this._paintRo) {
            this._paintRo = new ResizeObserver(() => this.updatePaintFit());
            this._paintRo.observe(this.$refs.paintStage);
          }
        });
      } else if (this._paintRo) {
        try { this._paintRo.disconnect(); } catch (e) { /* noop */ }
        this._paintRo = null;
      }
    },
    muteAudio(v) {
      const el = this.$refs.videoEl;
      if (el) {
        el.muted = !!v;
        el.loop = !!v;
      }
      if (this.activeItem?.type === 'video') this.syncVideoDraft();
    },
    playbackSpeed(v) {
      const el = this.$refs.videoEl;
      if (el) {
        el.playbackRate = Number(v) || 1;
      }
      if (this.activeItem?.type === 'video') this.syncVideoDraft();
    },
  },
  mounted() {
    if (this.open) {
      if (this._unregisterOverlay) {
        this._unregisterOverlay();
        this._unregisterOverlay = null;
      }
      this._unregisterOverlay = registerOverlay({
        kind: 'sheet',
        priority: OVERLAY_PRIORITY.sheet + 10,
        close: () => this.handleComposerBack(true),
      });
    }
  },
  beforeUnmount() {
    if (this._unregisterOverlay) {
      this._unregisterOverlay();
      this._unregisterOverlay = null;
    }
    this.unbindTrim();
    this.pauseVideo();
    this.pauseSheetAudio();
    this.unlockBodyScroll();
    this.unbindVisualViewport();
    if (this._paintRo) {
      try { this._paintRo.disconnect(); } catch (e) { /* noop */ }
      this._paintRo = null;
    }
  },
  methods: {
    bindVisualViewport() {
      if (typeof window === 'undefined') return;
      this.unbindVisualViewport();
      this._onVv = () => this.syncVisualViewport();
      const vv = window.visualViewport;
      if (vv) {
        vv.addEventListener('resize', this._onVv);
        vv.addEventListener('scroll', this._onVv);
      }
      window.addEventListener('resize', this._onVv);
      this.syncVisualViewport();
    },
    unbindVisualViewport() {
      if (typeof window === 'undefined') return;
      if (this._onVv) {
        const vv = window.visualViewport;
        if (vv) {
          vv.removeEventListener('resize', this._onVv);
          vv.removeEventListener('scroll', this._onVv);
        }
        window.removeEventListener('resize', this._onVv);
        this._onVv = null;
      }
      this.vvHeight = null;
      this.vvOffsetTop = 0;
      this.keyboardInset = 0;
    },
    syncVisualViewport() {
      if (typeof window === 'undefined') return;
      this.winWidth = window.innerWidth;
      const vv = window.visualViewport;
      if (!vv) {
        this.vvHeight = Math.round(window.innerHeight);
        this.vvOffsetTop = 0;
        this.keyboardInset = 0;
        return;
      }
      this.vvHeight = Math.max(1, Math.round(vv.height));
      this.vvOffsetTop = Math.max(0, Math.round(vv.offsetTop || 0));
      // Layout viewport minus visible band ≈ soft keyboard + browser chrome.
      this.keyboardInset = Math.max(
        0,
        Math.round(window.innerHeight - vv.height - (vv.offsetTop || 0)),
      );
      if (this.keyboardInset > 100) {
        this.lastKeyboardHeight = this.keyboardInset;
      }
    },
    confirmCaptionEdit() {
      this.saveActiveDraft();
      this.captionEmojiOpen = false;
      this.captionFocused = false;
      this.blurCaptionInputs();
    },
    onCaptionFocus() {
      this.captionFocused = true;
      this.captionEmojiOpen = false;
      this.$nextTick(() => {
        this.syncVisualViewport();
        this.syncCaptionHeight();
      });
    },
    toggleCaptionEmoji(kind = 'fs') {
      const next = !this.captionEmojiOpen;
      this.captionEmojiOpen = next;
      const el = kind === 'sheet' ? this.$refs.captionInput : this.$refs.captionInputFs;
      if (next) {
        if (el && typeof el.blur === 'function') el.blur();
      } else {
        this.$nextTick(() => {
          el?.focus?.({ preventScroll: true });
        });
      }
    },
    insertCaptionEmoji(emoji) {
      if (!emoji) return;
      const el = this.isSheetType ? this.$refs.captionInput : this.$refs.captionInputFs;
      const text = String(this.caption || '');
      const start = Number.isFinite(el?.selectionStart) ? el.selectionStart : text.length;
      const end = Number.isFinite(el?.selectionEnd) ? el.selectionEnd : start;
      this.caption = text.slice(0, start) + emoji + text.slice(end);
      this.$nextTick(() => {
        this.resizeCaptionEl(el);
        const pos = start + emoji.length;
        try { el?.setSelectionRange?.(pos, pos); } catch (e) { /* noop */ }
      });
    },
    backspaceCaption() {
      const el = this.isSheetType ? this.$refs.captionInput : this.$refs.captionInputFs;
      const text = String(this.caption || '');
      if (!text) return;
      const start = Number.isFinite(el?.selectionStart) ? el.selectionStart : text.length;
      const end = Number.isFinite(el?.selectionEnd) ? el.selectionEnd : start;
      if (end > start) {
        this.caption = text.slice(0, start) + text.slice(end);
      } else if (start > 0) {
        const arr = Array.from(text.slice(0, start));
        arr.pop();
        const prefix = arr.join('');
        this.caption = prefix + text.slice(end);
      }
      this.$nextTick(() => this.resizeCaptionEl(el));
    },
    onCaptionBlur() {
      this.captionFocused = false;
      this.$nextTick(() => {
        this.syncVisualViewport();
        this.syncCaptionHeight();
      });
    },
    formatDuration,
    formatBytes,
    paintHasEdits,
    fileTileExt(it) {
      const ext = (it?.ext || fileExtension(it?.fileName || '') || 'FILE').toUpperCase();
      return ext.length > 4 ? ext.slice(0, 4) : ext;
    },
    fileTileColor(it) {
      return fileExtColor(it?.ext || fileExtension(it?.fileName || ''));
    },
    sendActiveAsFile() {
      this.menuOpen = false;
      if (!this.activeFile) return;
      const caption = this.caption.trim();
      this.$emit('send', {
        type: 'file',
        file: this.activeFile,
        fileName: this.activeFileName,
        size: this.activeSize,
        duration: null,
        width: null,
        height: null,
        previewUrl: '',
        caption,
        silent: false,
        animation: false,
      });
    },
    estimateFor(compress) {
      const dur = this.activeType === 'video'
        ? (this.videoDuration || this.activeDuration || 0)
        : null;
      const preset = this.activeType === 'video' ? this.activeQualityPreset : null;
      return estimateMediaOutput({
        type: this.activeType || this.type,
        originalSize: this.activeSize || 0,
        width: this.activeWidth,
        height: this.activeHeight,
        duration: dur,
        trimStart: this.activeType === 'video' ? this.trimStart : 0,
        trimEnd: this.activeType === 'video' ? this.trimEnd : null,
        compress: !!compress,
        qualityPreset: preset,
      });
    },
    qualityOptionLine(compress) {
      const out = this.estimateFor(compress);
      const parts = [];
      if (out.width && out.height) parts.push(`${out.width}×${out.height}`);
      else if (out.label) parts.push(out.label);
      if (out.duration != null && this.activeType === 'video') {
        parts.push(formatDuration(out.duration));
      }
      return parts.join(' · ');
    },
    pickQuality(compress) {
      this.compress = !!compress;
      this.qualityOpen = false;
    },
    openQualitySlider() {
      this.qualityBackup = {
        compress: this.compress,
        videoQualityId: this.videoQualityId,
        photoQualityId: this.photoQualityId,
      };
      this.speedMenuOpen = false;
      this.qualityOpen = true;
    },
    cancelQualityPicker() {
      if (this.qualityBackup) {
        this.compress = this.qualityBackup.compress;
        this.videoQualityId = this.qualityBackup.videoQualityId;
        this.photoQualityId = this.qualityBackup.photoQualityId;
      }
      this.qualityBackup = null;
      this.qualityOpen = false;
    },
    confirmQualityPicker() {
      this.qualityBackup = null;
      this.qualityOpen = false;
    },
    selectQualityPresetAt(idx) {
      const list = this.activeQualityPresets;
      const clamped = Math.max(0, Math.min(list.length - 1, idx));
      const preset = list[clamped];
      if (!preset) return;
      if (this.activeType === 'video') {
        this.videoQualityId = preset.id;
      } else {
        this.photoQualityId = preset.id;
      }
      this.compress = preset.compress !== false;
    },
    onQualityTrackPointerDown(e) {
      const el = this.$refs.qualityTrackEl;
      if (!el) return;
      const updateFromEvent = (ev) => {
        const rect = el.getBoundingClientRect();
        if (!rect.width) return;
        const ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
        const len = this.activeQualityPresets.length;
        if (len <= 1) return;
        const idx = Math.round(ratio * (len - 1));
        this.selectQualityPresetAt(idx);
      };
      updateFromEvent(e);
      const onMove = (ev) => updateFromEvent(ev);
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    resetEditor() {
      this.caption = this.initialCaption || '';
      this.captionEmojiOpen = false;
      this.busy = false;
      this.exportPct = 0;
      this.busyLabel = '';
      this.menuOpen = false;
      this.qualityOpen = false;
      this.askGroupOpen = false;
      this.pendingSend = false;
      this.compress = this.preserveOriginal ? false : (this.type === 'photo');
      this.videoQualityId = 'original';
      this.photoQualityId = this.preserveOriginal ? 'original' : 'compressed';
      this.qualityBackup = null;
      this.groupMode = null;
      this.paintMode = false;
      this.filterMode = false;
      this.paintState = emptyPaintState();
      this.paintTool = 'pen';
      this.dragIndex = null;
      this.paintNatural = { w: 0, h: 0 };
      this.draftItems = this.buildDraftItems();
      this.activeIndex = 0;
      this.loadActiveDraft();
      this.$nextTick(() => this.syncCaptionHeight());
    },
    buildDraftItems() {
      if (Array.isArray(this.items) && this.items.length) {
        return this.items.map((it) => ({
          id: it.id,
          type: it.type,
          file: it.file,
          fileName: it.fileName || it.file?.name || 'media',
          previewUrl: it.previewUrl || '',
          bakedPaintUrl: '',
          size: it.size || it.file?.size || 0,
          duration: it.duration ?? null,
          width: it.width ?? null,
          height: it.height ?? null,
          selected: it.selected !== false,
          ext: it.ext || fileExtension(it.fileName || it.file?.name || ''),
          draft: {
            ...emptyDraft(),
            trimEnd: Number(it.duration) || 0,
          },
        }));
      }
      if (this.type === 'photo' || this.type === 'video' || this.type === 'file') {
        return [{
          id: 'single',
          type: this.type,
          file: this.file,
          fileName: this.fileName || this.file?.name || (this.type === 'file' ? 'file' : 'media'),
          previewUrl: this.previewUrl || '',
          size: this.size || this.file?.size || 0,
          duration: this.duration,
          width: this.width,
          height: this.height,
          selected: true,
          ext: fileExtension(this.fileName || this.file?.name || ''),
          draft: {
            ...emptyDraft(),
            trimEnd: Number(this.duration) || 0,
          },
        }];
      }
      return [];
    },
    saveActiveDraft() {
      const item = this.draftItems[this.activeIndex];
      if (!item) return;
      const prev = item.draft || emptyDraft();
      const draft = {
        ...prev,
        filterId: this.filterId,
        aspectMode: 'free',
        rotation: this.rotation,
        fineAngle: this.fineAngle,
        flipX: this.flipX,
        muteAudio: this.muteAudio,
        playbackSpeed: this.playbackSpeed,
        paint: clonePaintState(this.paintState),
      };

      if (item.type === 'photo') {
        // Keep prior crop data if cropper isn't mounted (e.g. mid-switch).
        draft.cropData = prev.cropData || null;
        draft.canvasData = prev.canvasData || null;
        draft.cropBoxData = prev.cropBoxData || null;
        const c = this.getCropper();
        if (c) {
          try {
            draft.cropData = c.getData(true);
            draft.canvasData = c.getCanvasData();
            draft.cropBoxData = c.getCropBoxData();
            // Snapshot for exporting this item later while another item is active.
            const snap = c.getCroppedCanvas({
              maxWidth: 2560,
              maxHeight: 2560,
              imageSmoothingEnabled: true,
              imageSmoothingQuality: 'high',
            });
            if (snap) {
              item.croppedCanvas = snap;
              try { item.croppedPreviewUrl = snap.toDataURL('image/jpeg', 0.92); } catch (e) { /* noop */ }
              if (paintHasEdits(this.paintState)) {
                if (item.bakedPaintUrl) {
                  try { if (item.bakedPaintUrl.startsWith('blob:')) URL.revokeObjectURL(item.bakedPaintUrl); } catch (e) { /* noop */ }
                  item.bakedPaintUrl = '';
                }
                this.paintState = emptyPaintState();
                draft.paint = emptyPaintState();
              }
            }
          } catch (e) { /* noop */ }
        }
        // Photo drafts shouldn't clobber video trim fields with zeros.
        draft.trimStart = prev.trimStart || 0;
        draft.trimEnd = prev.trimEnd || 0;
        draft.trimSet = !!prev.trimSet;
      } else if (item.type === 'video') {
        draft.trimStart = this.trimStart;
        draft.trimEnd = this.trimEnd;
        draft.videoDuration = this.videoDuration || prev.videoDuration || Number(item.duration) || 0;
        // Once the user has opened this video, keep trim across switches.
        draft.trimSet = true;
        draft.cropData = null;
        draft.canvasData = null;
        draft.cropBoxData = null;
      }

      item.draft = draft;
    },
    loadActiveDraft() {
      const item = this.draftItems[this.activeIndex];
      const d = { ...emptyDraft(), ...(item?.draft || {}) };
      this.filterId = d.filterId || 'original';
      this.aspectMode = 'free';
      this.rotation = Number(d.rotation) || 0;
      this.fineAngle = Number(d.fineAngle) || 0;
      this.flipX = !!d.flipX;
      this.muteAudio = !!d.muteAudio;
      this.playbackSpeed = Number(d.playbackSpeed) || 1;
      this.speedMenuOpen = false;
      this.paintState = clonePaintState(d.paint);
      this.paintMode = false;
      this.filterMode = false;
      this.videoPlaying = false;
      this.videoCurrent = 0;
      this.videoFrames = [];
      this.coverPickerOpen = false;
      this.coverTimeSec = 0;
      this.coverDraftUrl = '';

      if (item?.type === 'video') {
        const dur = Number(d.videoDuration) || Number(item.duration) || 0;
        this.videoDuration = dur;
        if (d.trimSet) {
          this.trimStart = Math.max(0, Number(d.trimStart) || 0);
          this.trimEnd = Math.max(this.trimStart + 0.1, Number(d.trimEnd) || dur || 0);
        } else {
          this.trimStart = 0;
          this.trimEnd = dur;
        }
      } else {
        // Don't carry video trim UI state onto photos.
        this.videoDuration = 0;
        this.trimStart = 0;
        this.trimEnd = 0;
      }

      this.cropperKey += 1;
      this.$nextTick(() => {
        const el = this.$refs.videoEl;
        if (el) {
          el.muted = this.muteAudio;
          el.loop = this.muteAudio;
          el.playbackRate = this.playbackSpeed || 1;
          if (item?.type === 'video' && this.trimStart > 0.05) {
            try { el.currentTime = this.trimStart; } catch (e) { /* noop */ }
          }
        }
      });
    },
    onSelectItem(idx) {
      if (idx === this.activeIndex || this.busy) return;
      this.saveActiveDraft();
      this.pauseVideo();
      this.activeIndex = idx;
      this.loadActiveDraft();
      this.menuOpen = false;
    },
    onThumbDragStart(idx, e) {
      if (this.busy || this.paintMode) {
        e.preventDefault();
        return;
      }
      this.dragIndex = idx;
      try {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(idx));
      } catch (err) { /* noop */ }
    },
    onThumbDragOver(idx) {
      if (this.dragIndex == null || this.dragIndex === idx) return;
      this.dragOverIndex = idx;
      const from = this.dragIndex;
      if (from === idx) return;
      const items = this.draftItems.slice();
      const [moved] = items.splice(from, 1);
      items.splice(idx, 0, moved);
      this.draftItems = items;
      if (this.activeIndex === from) this.activeIndex = idx;
      else if (from < this.activeIndex && idx >= this.activeIndex) this.activeIndex -= 1;
      else if (from > this.activeIndex && idx <= this.activeIndex) this.activeIndex += 1;
      this.dragIndex = idx;
    },
    onThumbDrop(idx) {
      this.onThumbDragOver(idx);
      this.onThumbDragEnd();
    },
    onThumbDragEnd() {
      this.dragIndex = null;
      this.dragOverIndex = null;
    },
    enterPaintMode() {
      if (this.activeType !== 'photo') return;
      this.saveActiveDraft();
      this.chromeHidden = false;
      this.filterMode = false;
      this.paintMode = true;
      this.paintTool = 'pen';
      this.menuOpen = false;
      this.qualityOpen = false;
      this.$nextTick(() => this.onPaintBaseLoad());
    },
    onPaintBaseLoad() {
      const img = this.$refs.paintBase;
      if (img && (img.naturalWidth || img.width)) {
        this.paintNatural = {
          w: img.naturalWidth || img.width,
          h: img.naturalHeight || img.height,
        };
      }
      this.updatePaintFit();
    },
    updatePaintFit() {
      const stage = this.$refs.paintStage;
      const nw = this.paintNatural.w || this.activeWidth || 1;
      const nh = this.paintNatural.h || this.activeHeight || 1;
      if (!stage) {
        this.paintFitStyle = { width: '100%', height: '100%', left: '0', top: '0' };
        return;
      }
      const rect = stage.getBoundingClientRect();
      const cw = Math.max(1, rect.width);
      const ch = Math.max(1, rect.height);
      const scale = Math.min(cw / nw, ch / nh);
      const w = Math.max(1, nw * scale);
      const h = Math.max(1, nh * scale);
      this.paintFitStyle = {
        position: 'absolute',
        width: `${w}px`,
        height: `${h}px`,
        left: `${(cw - w) / 2}px`,
        top: `${(ch - h) / 2}px`,
      };
    },
    async exitPaintMode() {
      this.$refs.paintOverlay?.commitActiveTransform?.();
      await this.$nextTick();
      if (this.activeItem?.draft) {
        this.activeItem.draft.paint = clonePaintState(this.paintState);
      }
      await this.rebuildBakedPaintPreview();
      this.paintMode = false;
      this.cropperKey += 1;
      this.$nextTick(() => this.applyCropperFilter());
    },
    async rebuildBakedPaintPreview() {
      const item = this.activeItem;
      if (!item || item.type !== 'photo') return;
      const prevBaked = item.bakedPaintUrl || '';
      const prevUncropped = item.paintedUncroppedUrl || '';
      const paintSourceUrl = item.croppedPreviewUrl || item.previewUrl;
      if (!paintHasEdits(this.paintState) || !paintSourceUrl) {
        if (prevBaked) {
          try { if (prevBaked.startsWith('blob:')) URL.revokeObjectURL(prevBaked); } catch (e) { /* noop */ }
        }
        item.bakedPaintUrl = '';
        return;
      }
      const bakeOnto = async (src) => {
        const img = await new Promise((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = src;
        });
        const natW = img.naturalWidth || img.width || 1;
        const natH = img.naturalHeight || img.height || 1;
        const maxPreviewEdge = 1440;
        const scale = Math.max(natW, natH) > maxPreviewEdge ? (maxPreviewEdge / Math.max(natW, natH)) : 1;
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(natW * scale));
        c.height = Math.max(1, Math.round(natH * scale));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const out = applyPaintToCanvas(c, this.paintState) || c;
        const blob = await new Promise((resolve) => out.toBlob((b) => resolve(b), 'image/jpeg', 0.90));
        return blob ? URL.createObjectURL(blob) : '';
      };
      try {
        const baked = await bakeOnto(paintSourceUrl);
        if (baked) {
          item.bakedPaintUrl = baked;
          if (prevBaked && prevBaked !== prevUncropped && prevBaked.startsWith('blob:')) {
            try { URL.revokeObjectURL(prevBaked); } catch (e) { /* noop */ }
          }
        }
        const uncroppedBase = prevUncropped || item.previewUrl;
        if (uncroppedBase && uncroppedBase !== paintSourceUrl) {
          const uncropped = await bakeOnto(uncroppedBase);
          if (uncropped) {
            item.paintedUncroppedUrl = uncropped;
            if (prevUncropped && prevUncropped.startsWith('blob:')) {
              try { URL.revokeObjectURL(prevUncropped); } catch (e) { /* noop */ }
            }
          }
        } else if (baked) {
          item.paintedUncroppedUrl = baked;
        }
      } catch (e) { /* keep unbaked fallback */ }
    },
    emojiImgUrl,
    onEmojiImgError,
    lockBodyScroll() {
      if (typeof document === 'undefined' || this.bodyLock) return;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      this.bodyLock = {
        scrollY,
        htmlOverflow: document.documentElement.style.overflow,
        bodyOverflow: document.body.style.overflow,
        bodyPosition: document.body.style.position,
        bodyTop: document.body.style.top,
        bodyWidth: document.body.style.width,
        bodyTouch: document.body.style.touchAction,
      };
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.body.style.touchAction = 'none';
    },
    unlockBodyScroll() {
      if (typeof document === 'undefined' || !this.bodyLock) return;
      const lock = this.bodyLock;
      this.bodyLock = null;
      document.documentElement.style.overflow = lock.htmlOverflow || '';
      document.body.style.overflow = lock.bodyOverflow || '';
      document.body.style.position = lock.bodyPosition || '';
      document.body.style.top = lock.bodyTop || '';
      document.body.style.width = lock.bodyWidth || '';
      document.body.style.touchAction = lock.bodyTouch || '';
      window.scrollTo(0, lock.scrollY || 0);
    },
    onPaintChange(next) {
      this.paintState = next;
      if (this.activeItem?.draft) {
        this.activeItem.draft.paint = clonePaintState(next);
      }
    },
    onPaintUndo() {
      this.paintState = undoPaint(this.paintState);
      this.onPaintChange(this.paintState);
    },
    onPaintRedo() {
      this.paintState = redoPaint(this.paintState);
      this.onPaintChange(this.paintState);
    },
    toggleSelected(idx) {
      const item = this.draftItems[idx];
      if (!item) return;
      const next = !item.selected;
      if (!next && this.selectedCount <= 1) return;
      item.selected = next;
    },
    setCompress(v) {
      this.compress = !!v;
      this.menuOpen = false;
      this.qualityOpen = false;
    },
    setGroupMode(mode) {
      this.groupMode = mode;
      this.menuOpen = false;
    },
    blurCaptionInputs() {
      for (const key of ['captionInputFs', 'captionInput']) {
        const el = this.$refs?.[key];
        if (el && typeof el.blur === 'function') {
          try { el.blur(); } catch (e) { /* noop */ }
        }
      }
      const active = typeof document !== 'undefined' ? document.activeElement : null;
      if (active && typeof active.blur === 'function' && (active.tagName === 'TEXTAREA' || active.tagName === 'INPUT')) {
        try { active.blur(); } catch (e) { /* noop */ }
      }
    },
    handleComposerBack(fromOverlay = false) {
      const subResult = fromOverlay === true ? 'keep' : true;
      if (this.captionEmojiOpen) { this.captionEmojiOpen = false; return subResult; }
      if (this.askGroupOpen) { this.onAskGroupClose(); return subResult; }
      if (this.qualityOpen) { this.cancelQualityPicker(); return subResult; }
      if (this.menuOpen) { this.menuOpen = false; return subResult; }
      if (this.speedMenuOpen) { this.speedMenuOpen = false; return subResult; }
      if (this.mobileStripOpen) { this.mobileStripOpen = false; return subResult; }
      if (this.coverPickerOpen) { this.coverPickerOpen = false; this.coverDraftUrl = ''; return subResult; }
      if (this.cropMode) { this.exitCropMode(false); return subResult; }
      if (this.paintMode) { this.exitPaintMode(); return subResult; }
      if (this.filterMode) { this.exitFilterMode(); return subResult; }
      if (this.captionFocused || this.keyboardOpen) {
        this.blurCaptionInputs();
        this.captionFocused = false;
        return subResult;
      }
      this.onClose();
      return true;
    },
    enterCropMode() {
      if (this.activeType !== 'photo') return;
      this.mobileStripOpen = false;
      this.chromeHidden = false;
      this.paintMode = false;
      this.filterMode = false;
      this.cropMode = true;
      this.cropperKey += 1;
    },
    async exitCropMode(apply = true) {
      if (apply) {
        this.saveActiveDraft();
        const item = this.activeItem;
        const vue = this.$refs.cropper;
        const inst = this.getCropper();
        const getCanvas = vue?.getCroppedCanvas?.bind(vue) || inst?.getCroppedCanvas?.bind(inst);
        if (item && getCanvas) {
          try {
            const snap = getCanvas({
              maxWidth: 1440,
              maxHeight: 1440,
              imageSmoothingEnabled: true,
              imageSmoothingQuality: 'high',
            });
            if (snap) {
              item.croppedCanvas = snap;
              const prevCroppedUrl = item.croppedPreviewUrl;
              const blob = await new Promise((resolve) => {
                try { snap.toBlob((b) => resolve(b), 'image/jpeg', 0.90); } catch (e) { resolve(null); }
              });
              if (blob) {
                item.croppedPreviewUrl = URL.createObjectURL(blob);
                if (prevCroppedUrl && prevCroppedUrl.startsWith('blob:')) {
                  try { URL.revokeObjectURL(prevCroppedUrl); } catch (e) { /* noop */ }
                }
              } else {
                try { item.croppedPreviewUrl = snap.toDataURL('image/jpeg', 0.90); } catch (e) { /* noop */ }
              }
              if (paintHasEdits(this.paintState)) {
                if (item.bakedPaintUrl) {
                  try { if (item.bakedPaintUrl.startsWith('blob:')) URL.revokeObjectURL(item.bakedPaintUrl); } catch (e) { /* noop */ }
                  item.bakedPaintUrl = '';
                }
                this.paintState = emptyPaintState();
                if (item.draft) item.draft.paint = emptyPaintState();
              }
            }
          } catch (e) { /* noop */ }
        }
      }
      this.chromeHidden = false;
      this.cropMode = false;
    },
    onStageSwipeDown(e) {
      if (!this.isMulti || this.inPhotoSubMode || this.coverPickerOpen) return;
      if (e.button != null && e.button !== 0) return;
      this._stageSwipe = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
    },
    onStageSwipeMove(e) {
      if (!this._stageSwipe || e.pointerId !== this._stageSwipe.pointerId) return;
      if (Math.abs(e.clientY - this._stageSwipe.y) > 44) {
        this._stageSwipe = null;
      }
    },
    onStageSwipeUp(e) {
      const sw = this._stageSwipe;
      this._stageSwipe = null;
      if (!sw || (e.pointerId != null && e.pointerId !== sw.pointerId)) return;
      const dx = (e.clientX || 0) - sw.x;
      if (Math.abs(dx) < 48) return;
      const delta = dx < 0 ? 1 : -1;
      const next = Math.max(0, Math.min(this.draftItems.length - 1, this.activeIndex + delta));
      if (next !== this.activeIndex) {
        this.onSelectItem(next);
      }
    },
    onStageClick() {
      if (this.menuOpen || this.qualityOpen || this.mobileStripOpen) {
        this.menuOpen = false;
        this.qualityOpen = false;
        this.mobileStripOpen = false;
        return;
      }
      if (!this.paintMode && !this.keyboardOpen) {
        this.chromeHidden = !this.chromeHidden;
      }
    },
    onStageSwipeCancel() {
      this._stageSwipe = null;
    },
    onClose() {
      if (this.busy) return;
      this.pauseVideo();
      this.$emit('close');
    },
    onSendSimple() {
      if (this.draftItems.length > 1) {
        const selected = this.draftItems.filter((i) => i.selected);
        if (!selected.length) return;
        const caption = this.caption.trim();
        this.$emit('send-batch', {
          items: selected.map((it) => ({
            caption,
            type: it.type,
            file: it.file,
            fileName: it.fileName,
            size: it.size,
            duration: it.duration,
            width: it.width,
            height: it.height,
            previewUrl: it.previewUrl || '',
            silent: false,
            animation: false,
          })),
          asAlbum: false,
          caption,
        });
        return;
      }
      const item = this.draftItems[0];
      this.$emit('send', {
        caption: this.caption.trim(),
        type: item?.type || this.type,
        file: item?.file || this.file,
        fileName: item?.fileName || this.fileName,
        size: item?.size ?? this.size,
        duration: item?.duration ?? this.duration,
        width: item?.width ?? this.width,
        height: item?.height ?? this.height,
        previewUrl: item?.previewUrl || this.previewUrl || '',
      });
    },
    restoreCropperState(cropper) {
      const d = this.activeItem?.draft;
      if (!cropper || !d) return;
      const apply = () => {
        try {
          const totalRot = (Number(d.rotation) || 0) + (Number(d.fineAngle) || 0);
          if (totalRot) cropper.rotateTo(totalRot);
          if (d.flipX) cropper.scaleX(-1);
          if (d.canvasData) cropper.setCanvasData(d.canvasData);
          if (d.cropBoxData) cropper.setCropBoxData(d.cropBoxData);
          else if (d.cropData) cropper.setData(d.cropData);
        } catch (e) { /* noop */ }
      };
      // Cropper layout isn't always final on the first ready tick.
      requestAnimationFrame(() => {
        apply();
        requestAnimationFrame(apply);
      });
    },
    getCropper() {
      const vue = this.$refs.cropper;
      return vue?.cropper || null;
    },
    onCropperReady() {
      const c = this.getCropper();
      if (!c) return;
      const d = this.activeItem?.draft;
      if (d?.cropData || d?.cropBoxData || d?.canvasData) {
        this.restoreCropperState(c);
        this.$nextTick(() => this.applyCropperFilter());
        return;
      }
      const totalRot = (Number(this.rotation) || 0) + (Number(this.fineAngle) || 0);
      if (totalRot) {
        try { c.rotateTo(totalRot); } catch (e) { /* noop */ }
      }
      if (this.flipX) {
        try { c.scaleX(-1); } catch (e) { /* noop */ }
      }
      // Initial crop must cover the full image (not the default inset box).
      const applyFull = () => {
        try {
          const canvas = c.getCanvasData();
          if (!canvas || !canvas.width || !canvas.height) return;
          c.setCropBoxData({
            left: canvas.left,
            top: canvas.top,
            width: canvas.width,
            height: canvas.height,
          });
        } catch (e) { /* noop */ }
      };
      requestAnimationFrame(() => {
        applyFull();
        requestAnimationFrame(() => {
          applyFull();
          this.applyCropperFilter();
        });
      });
    },
    /** Cropperjs does not reactively update img-style — push filter onto live imgs. */
    applyCropperFilter() {
      const vue = this.$refs.cropper;
      const root = vue?.$el || vue;
      if (!root || typeof root.querySelectorAll !== 'function') return;
      const css = this.activeFilterCss && this.activeFilterCss !== 'none'
        ? this.activeFilterCss
        : 'none';
      root.querySelectorAll('.cropper-canvas img, .cropper-view-box img, img').forEach((img) => {
        img.style.filter = css;
      });
    },
    setFilter(id) {
      this.filterId = id || 'original';
      if (this.activeItem?.draft) this.activeItem.draft.filterId = this.filterId;
      this.$nextTick(() => this.applyCropperFilter());
    },
    enterFilterMode() {
      if (this.activeType !== 'photo') return;
      this.saveActiveDraft();
      this.chromeHidden = false;
      this.paintMode = false;
      this.filterMode = true;
      this.menuOpen = false;
      this.qualityOpen = false;
    },
    exitFilterMode() {
      this.filterMode = false;
      this.$nextTick(() => this.applyCropperFilter());
    },
    aspectIconName(id) {
      if (id === '1:1') return 'aspectSquare';
      if (id === '4:5') return 'aspectPortrait';
      if (id === '16:9') return 'aspectLandscape';
      return 'aspectFree';
    },
    setAspect(id) {
      // Aspect change invalidates previous crop box — clear saved crop for this item.
      this.saveActiveDraft();
      const item = this.activeItem;
      if (item?.draft) {
        item.draft.cropData = null;
        item.draft.canvasData = null;
        item.draft.cropBoxData = null;
        item.draft.aspectMode = id;
      }
      this.aspectMode = id;
      this.cropperKey += 1;
    },
    rotate90() {
      this.rotation = (this.rotation + 90) % 360;
      const c = this.getCropper();
      if (c) {
        try {
          c.clear();
          c.rotateTo(this.rotation + this.fineAngle);
        } catch (e) { /* noop */ }
        this.$nextTick(() => {
          requestAnimationFrame(() => {
            try {
              const cont = c.getContainerData();
              const img = c.getImageData();
              if (!cont?.width || !cont?.height || !img?.naturalWidth || !img?.naturalHeight) return;
              const swapped = Math.abs(this.rotation) % 180 === 90;
              const rw = swapped ? img.naturalHeight : img.naturalWidth;
              const rh = swapped ? img.naturalWidth : img.naturalHeight;
              const pad = 24;
              const maxW = Math.max(40, cont.width - pad);
              const maxH = Math.max(40, cont.height - pad);
              const scale = Math.min(maxW / rw, maxH / rh);
              const cw = rw * scale;
              const ch = rh * scale;
              c.setCanvasData({
                left: (cont.width - cw) / 2,
                top: (cont.height - ch) / 2,
                width: cw,
                height: ch,
              });
              c.crop();
              const cv = c.getCanvasData();
              c.setCropBoxData({
                left: cv.left,
                top: cv.top,
                width: cv.width,
                height: cv.height,
              });
            } catch (err) { /* noop */ }
          });
        });
      }
      if (this.activeItem?.draft) this.activeItem.draft.rotation = this.rotation;
    },
    toggleFlipX() {
      this.flipX = !this.flipX;
      const c = this.getCropper();
      if (c) {
        try { c.scaleX(this.flipX ? -1 : 1); } catch (e) { /* noop */ }
      }
      if (this.activeItem?.draft) this.activeItem.draft.flipX = this.flipX;
    },
    fitCropperRotatedToCenter(c, totalAngle, baseZoom = null, anchorCenter = null) {
      if (!c) return;
      try {
        const prevCanvas = c.getCanvasData();
        const prevCrop = c.getCropBoxData();
        const img = c.getImageData();
        if (!prevCanvas?.naturalWidth || !img?.naturalWidth || !img?.naturalHeight) return;

        const z0 = baseZoom || (img.width / img.naturalWidth) || 1;
        const cx = anchorCenter ? anchorCenter.x : (prevCrop.left + prevCrop.width / 2);
        const cy = anchorCenter ? anchorCenter.y : (prevCrop.top + prevCrop.height / 2);

        c.rotateTo(totalAngle);

        const nextCanvas = c.getCanvasData();
        const rad = (Number(totalAngle) * Math.PI) / 180;
        const absCos = Math.abs(Math.cos(rad));
        const absSin = Math.abs(Math.sin(rad));
        const rw = prevCrop.width || nextCanvas.width;
        const rh = prevCrop.height || nextCanvas.height;
        const minCoverZoom = Math.max(
          (rw * absCos + rh * absSin) / img.naturalWidth,
          (rw * absSin + rh * absCos) / img.naturalHeight,
        );
        const targetZoom = Math.max(z0, minCoverZoom);
        const nextW = nextCanvas.naturalWidth * targetZoom;
        const nextH = nextCanvas.naturalHeight * targetZoom;

        c.setCanvasData({
          left: cx - nextW / 2,
          top: cy - nextH / 2,
          width: nextW,
          height: nextH,
        });
      } catch (err) { /* noop */ }
    },
    onRotateWheelDown(e) {
      const startX = e.clientX || 0;
      const startAngle = Number(this.fineAngle) || 0;
      const c0 = this.getCropper();
      let baseZoom = null;
      let anchorCenter = null;
      if (c0) {
        try {
          const cv = c0.getCanvasData();
          const img = c0.getImageData();
          const cb = c0.getCropBoxData();
          if (cv?.naturalWidth && img?.naturalWidth) {
            const curZoom = img.width / img.naturalWidth;
            const prevRad = ((Number(this.rotation) + startAngle) * Math.PI) / 180;
            const absCos = Math.abs(Math.cos(prevRad));
            const absSin = Math.abs(Math.sin(prevRad));
            const coverZoom = Math.max(
              (cb.width * absCos + cb.height * absSin) / img.naturalWidth,
              (cb.width * absSin + cb.height * absCos) / img.naturalHeight,
            );
            // Preserve user's intentional zoom if zoomed in beyond coverZoom, otherwise fit cleanly
            baseZoom = curZoom > coverZoom * 1.03 ? curZoom : Math.min(curZoom, coverZoom);
            anchorCenter = {
              x: cb.left + cb.width / 2,
              y: cb.top + cb.height / 2,
            };
          }
        } catch (err) { /* noop */ }
      }
      const applyAngle = (ang) => {
        const clamped = Math.max(-45, Math.min(45, Math.round(ang * 10) / 10));
        this.fineAngle = Math.abs(clamped) < 0.35 ? 0 : clamped;
        const c = this.getCropper();
        if (c) {
          this.fitCropperRotatedToCenter(c, this.rotation + this.fineAngle, baseZoom, anchorCenter);
        }
        if (this.activeItem?.draft) this.activeItem.draft.fineAngle = this.fineAngle;
      };
      const onMove = (ev) => {
        const dx = (ev.clientX || 0) - startX;
        applyAngle(startAngle - dx / 4.4);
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
    resetCropMode() {
      this.rotation = 0;
      this.fineAngle = 0;
      this.flipX = false;
      const item = this.activeItem;
      if (item?.draft) {
        item.draft.rotation = 0;
        item.draft.fineAngle = 0;
        item.draft.flipX = false;
        item.draft.cropData = null;
        item.draft.canvasData = null;
        item.draft.cropBoxData = null;
      }
      this.cropperKey += 1;
    },
    openCoverPicker() {
      this.pauseVideo();
      this.chromeHidden = false;
      this.coverDraftUrl = this.activeItem?.posterUrl || this.videoFrames?.[0] || '';
      this.coverPickerOpen = true;
      this.captureCoverAtTime(this.coverTimeSec || 0.1);
    },
    saveVideoCover() {
      if (this.activeItem && this.coverDraftUrl) {
        this.activeItem.posterUrl = this.coverDraftUrl;
      }
      this.coverPickerOpen = false;
    },
    onCoverGalleryPicked(e) {
      const file = e?.target?.files?.[0];
      if (e?.target) e.target.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          this.coverDraftUrl = reader.result;
        }
      };
      reader.readAsDataURL(file);
    },
    onCoverStripDown(e) {
      const strip = this.$refs.coverFilmstrip;
      if (!strip || !this.videoDuration) return;
      const scrubAt = (clientX) => {
        const rect = strip.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
        const t = ratio * this.videoDuration;
        this.coverTimeSec = t;
        if (this.videoFrames.length) {
          const idx = Math.min(this.videoFrames.length - 1, Math.max(0, Math.floor(ratio * this.videoFrames.length)));
          this.coverDraftUrl = this.videoFrames[idx];
        }
        this.captureCoverAtTime(t);
      };
      scrubAt(e.clientX);
      const move = (ev) => scrubAt(ev.clientX);
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    },
    async captureCoverAtTime(t) {
      const item = this.activeItem;
      if (!item?.previewUrl || typeof document === 'undefined') return;
      if (this._coverProbeBusy) return;
      this._coverProbeBusy = true;
      try {
        if (!this._coverProbeEl) {
          const p = document.createElement('video');
          p.muted = true;
          p.playsInline = true;
          p.src = item.previewUrl;
          await new Promise((resolve) => {
            p.onloadeddata = resolve;
            p.onerror = resolve;
            setTimeout(resolve, 1000);
          });
          this._coverProbeEl = p;
        }
        const probe = this._coverProbeEl;
        if (probe.src !== item.previewUrl) {
          probe.src = item.previewUrl;
          await new Promise((resolve) => {
            probe.onloadeddata = resolve;
            probe.onerror = resolve;
            setTimeout(resolve, 1000);
          });
        }
        await new Promise((resolve) => {
          probe.onseeked = resolve;
          try { probe.currentTime = t; } catch { resolve(); }
          setTimeout(resolve, 300);
        });
        const vw = probe.videoWidth || 320;
        const vh = probe.videoHeight || 240;
        const scale = Math.min(1, 640 / Math.max(vw, vh));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(vw * scale));
        canvas.height = Math.max(1, Math.round(vh * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(probe, 0, 0, canvas.width, canvas.height);
          this.coverDraftUrl = canvas.toDataURL('image/jpeg', 0.84);
        }
      } catch { /* noop */ }
      this._coverProbeBusy = false;
    },
    async captureVideoFilmstrip(item, duration) {
      if (!item?.previewUrl || !duration || typeof document === 'undefined') return;
      const targetId = item.id;
      const count = 8;
      const frames = [];
      try {
        const probe = document.createElement('video');
        probe.muted = true;
        probe.playsInline = true;
        probe.preload = 'auto';
        probe.src = item.previewUrl;
        await new Promise((resolve) => {
          probe.onloadeddata = resolve;
          probe.onerror = resolve;
          setTimeout(resolve, 1500);
        });
        const vw = probe.videoWidth || 160;
        const vh = probe.videoHeight || 90;
        const th = 56;
        const tw = Math.max(32, Math.round((vw / vh) * th));
        const canvas = document.createElement('canvas');
        canvas.width = tw;
        canvas.height = th;
        const ctx = canvas.getContext('2d');
        for (let i = 0; i < count; i += 1) {
          if (this.activeItemId !== targetId) break;
          const t = Math.min(Math.max(0.05, (duration * (i + 0.5)) / count), Math.max(0.05, duration - 0.05));
          await new Promise((resolve) => {
            const done = () => {
              probe.onseeked = null;
              resolve();
            };
            probe.onseeked = done;
            try { probe.currentTime = t; } catch { done(); }
            setTimeout(done, 350);
          });
          if (ctx) {
            ctx.drawImage(probe, 0, 0, tw, th);
            try {
              const url = canvas.toDataURL('image/jpeg', 0.65);
              frames.push(url);
              if (i === 0 && !item.posterUrl) item.posterUrl = url;
            } catch { /* taint */ }
          }
        }
        if (this.activeItemId === targetId && frames.length) {
          this.videoFrames = frames;
        }
      } catch { /* fallback to plain trim track */ }
    },
    onVideoMeta() {
      const el = this.$refs.videoEl;
      if (!el) return;
      const d = Number(el.duration) || Number(this.activeDuration) || 0;
      if (!Number.isFinite(d) || d <= 0) return;
      this.videoDuration = d;
      const item = this.activeItem;
      if (item && el.videoWidth && !item.width) {
        item.width = el.videoWidth;
        item.height = el.videoHeight;
      }
      this.captureVideoFilmstrip(item, d);

      const draft = this.activeItem?.draft;
      if (draft?.trimSet) {
        const start = Math.max(0, Math.min(d - 0.2, Number(draft.trimStart) || 0));
        let end = Number(draft.trimEnd);
        if (!Number.isFinite(end) || end <= start) end = d;
        end = Math.min(d, Math.max(start + 0.2, end));
        this.trimStart = start;
        this.trimEnd = end;
        draft.videoDuration = d;
        draft.trimStart = start;
        draft.trimEnd = end;
      } else {
        this.trimStart = 0;
        this.trimEnd = d;
      }

      el.muted = this.muteAudio;
      el.loop = this.muteAudio;
      el.playbackRate = this.playbackSpeed || 1;
      if (this.trimStart > 0.05) {
        try { el.currentTime = this.trimStart; } catch (e) { /* noop */ }
      }
    },
    onVideoTime() {
      const el = this.$refs.videoEl;
      if (!el) return;
      this.videoCurrent = el.currentTime || 0;
      this.videoPlaying = !el.paused;
      if (!this.muteAudio && el.currentTime >= this.trimEnd - 0.05) {
        el.pause();
        el.currentTime = this.trimStart;
        this.videoPlaying = false;
      }
    },
    toggleVideoPlay() {
      const el = this.$refs.videoEl;
      if (!el) return;
      if (el.paused) {
        if (el.currentTime < this.trimStart || el.currentTime >= this.trimEnd - 0.05) {
          el.currentTime = this.trimStart;
        }
        el.play().catch(() => {});
        this.videoPlaying = true;
      } else {
        el.pause();
        this.videoPlaying = false;
      }
    },
    pauseVideo() {
      const el = this.$refs.videoEl;
      if (el) {
        try { el.pause(); } catch (e) { /* noop */ }
      }
      this.videoPlaying = false;
    },
    pauseSheetAudio() {
      const el = this.$refs.sheetAudioEl;
      if (el) {
        try { el.pause(); } catch (e) { /* noop */ }
      }
      this.sheetAudioPlaying = false;
    },
    toggleSheetAudio() {
      const el = this.$refs.sheetAudioEl;
      if (!el) return;
      if (el.paused) {
        el.playbackRate = this.sheetAudioSpeed || 1;
        el.play().catch(() => {});
      } else {
        el.pause();
      }
    },
    cycleSheetAudioSpeed() {
      const speeds = [1, 1.5, 2];
      const idx = speeds.indexOf(this.sheetAudioSpeed);
      this.sheetAudioSpeed = speeds[(idx + 1) % speeds.length];
      const el = this.$refs.sheetAudioEl;
      if (el) el.playbackRate = this.sheetAudioSpeed;
    },
    onSheetAudioMeta() {
      const el = this.$refs.sheetAudioEl;
      if (!el) return;
      const d = Number(el.duration);
      if (Number.isFinite(d) && d > 0) this.sheetAudioDuration = d;
      el.playbackRate = this.sheetAudioSpeed || 1;
    },
    onSheetAudioTime() {
      const el = this.$refs.sheetAudioEl;
      if (!el) return;
      this.sheetAudioCurrent = el.currentTime || 0;
    },
    onSheetAudioEnded() {
      this.sheetAudioPlaying = false;
      this.sheetAudioCurrent = 0;
    },
    onSheetAudioPointerDown(e) {
      const track = e.currentTarget;
      const el = this.$refs.sheetAudioEl;
      const total = this.sheetAudioTotal;
      if (!track || !el || !total) return;
      const rect = track.getBoundingClientRect();
      const seek = (clientX) => {
        const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const t = pct * total;
        el.currentTime = t;
        this.sheetAudioCurrent = t;
      };
      seek(e.clientX);
      const move = (ev) => seek(ev.clientX);
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    },
    setSendFromHere() {
      const el = this.$refs.videoEl;
      const t = el ? el.currentTime : this.videoCurrent;
      this.trimStart = Math.max(0, Math.min((this.trimEnd || this.videoDuration) - 0.2, t));
      this.syncVideoDraft();
    },
    setPlaybackSpeed(spd) {
      this.playbackSpeed = Number(spd) || 1;
      this.speedMenuOpen = false;
    },
    syncVideoDraft() {
      const item = this.activeItem;
      if (!item || item.type !== 'video') return;
      const draft = item.draft || emptyDraft();
      draft.trimStart = this.trimStart;
      draft.trimEnd = this.trimEnd;
      draft.videoDuration = this.videoDuration || Number(item.duration) || 0;
      draft.trimSet = true;
      draft.muteAudio = this.muteAudio;
      draft.playbackSpeed = this.playbackSpeed || 1;
      item.draft = draft;
    },
    onTrimPointerDown(e) {
      const handle = e.target?.dataset?.handle;
      const track = e.currentTarget;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const pctFromX = (clientX) => {
        const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
        return x / rect.width;
      };
      let mode = handle || 'playhead';
      if (!handle) {
        mode = 'playhead';
      }
      const move = (ev) => {
        const d = this.videoDuration || 1;
        const t = pctFromX(ev.clientX) * d;
        if (mode === 'start') {
          this.trimStart = Math.max(0, Math.min(this.trimEnd - 0.2, t));
        } else if (mode === 'end') {
          this.trimEnd = Math.min(d, Math.max(this.trimStart + 0.2, t));
        }
        const el = this.$refs.videoEl;
        if (el) {
          if (mode === 'playhead') {
            const clamped = Math.max(this.trimStart, Math.min(this.trimEnd || d, t));
            el.currentTime = clamped;
            this.videoCurrent = clamped;
          } else {
            el.currentTime = mode === 'start' ? this.trimStart : this.trimEnd;
          }
        }
        this.syncVideoDraft();
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        this.trimming = null;
        this.syncVideoDraft();
      };
      this.trimming = mode;
      move(e);
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    },
    unbindTrim() {
      this.trimming = null;
    },
    syncCaptionHeight() {
      [this.$refs.captionInput, this.$refs.captionInputFs].forEach((el) => {
        if (!el) return;
        this.resizeCaptionEl(el);
      });
    },
    resizeCaptionEl(el) {
      if (!el) return;
      const maxH = 88;
      el.style.height = 'auto';
      const sh = el.scrollHeight || 40;
      const nextH = Math.min(maxH, sh);
      el.style.height = `${nextH}px`;
      el.style.overflowY = sh > maxH ? 'auto' : 'hidden';
    },
    autoGrowCaption(e) {
      this.resizeCaptionEl(e?.target);
    },
    photoOpts() {
      const preset = this.activeType === 'photo' ? this.activeQualityPreset : null;
      if (preset) return { quality: preset.quality, maxEdge: preset.maxEdge };
      return this.compress ? PHOTO_QUALITY_COMPRESSED : PHOTO_QUALITY_ORIGINAL;
    },
    videoOpts() {
      const preset = this.activeType === 'video' ? this.activeQualityPreset : null;
      if (preset) return { videoBitsPerSecond: preset.videoBitsPerSecond, maxEdge: preset.maxEdge };
      return this.compress ? VIDEO_COMPRESS : VIDEO_ORIGINAL;
    },
    onSendBtnPointerDown() {
      if (this.busy || !this.canSend) return;
      if (this._sendHoldTimer) clearTimeout(this._sendHoldTimer);
      this._sendHoldFired = false;
      this._sendHoldTimer = setTimeout(() => {
        this._sendHoldTimer = null;
        this._sendHoldFired = true;
        this.menuOpen = true;
      }, 420);
    },
    onSendBtnPointerUp() {
      if (this._sendHoldTimer) {
        clearTimeout(this._sendHoldTimer);
        this._sendHoldTimer = null;
      }
    },
    onSendBtnClick() {
      if (this._sendHoldFired) {
        this._sendHoldFired = false;
        return;
      }
      this.onSendEdited();
    },
    async onSendEdited() {
      if (this.busy || !this.canSend) return;
      this.menuOpen = false;
      this.$refs.paintOverlay?.commitText?.();
      if (this.paintMode) await this.exitPaintMode();
      if (this.filterMode) this.exitFilterMode();
      this.saveActiveDraft();

      // Album prompt only when multiple photo/video are selected.
      if (this.canAlbum && !this.groupMode) {
        this.askGroupOpen = true;
        this.pendingSend = true;
        return;
      }
      await this.finishSend();
    },
    onGroupModePicked(value) {
      this.askGroupOpen = false;
      if (!value || (value !== 'album' && value !== 'separate')) {
        this.pendingSend = false;
        return;
      }
      this.groupMode = value;
      if (this.pendingSend) {
        this.pendingSend = false;
        this.finishSend();
      }
    },
    onAskGroupClose() {
      this.askGroupOpen = false;
      this.pendingSend = false;
    },
    async finishSend() {
      if (this.busy) return;
      this.busy = true;
      this.exportPct = 0;
      this.pauseVideo();
      try {
        const selected = this.draftItems.filter((i) => i.selected);
        const results = [];
        for (let i = 0; i < selected.length; i += 1) {
          const item = selected[i];
          this.busyLabel = selected.length > 1
            ? this.$t('messenger.mediaProcessingItem', { current: i + 1, total: selected.length })
            : this.$t('messenger.mediaProcessing');
          const isActive = item.id === this.activeItem?.id;
          // Ensure active editor state is on the active item
          if (isActive) this.saveActiveDraft();
          const exported = await this.exportItem(item, isActive);
          results.push(exported);
        }

        const caption = this.caption.trim();
        const visualCount = results.filter((r) => r.type === 'photo' || r.type === 'video').length;
        const asAlbum = visualCount > 1 && this.groupMode !== 'separate';

        if (results.length === 1 && !this.isMulti) {
          this.$emit('send', { ...results[0], caption });
        } else {
          let visualIdx = 0;
          this.$emit('send-batch', {
            items: results.map((r) => {
              const isVisual = r.type === 'photo' || r.type === 'video';
              const cap = isVisual && asAlbum
                ? (visualIdx === 0 ? caption : '')
                : caption;
              if (isVisual) visualIdx += 1;
              return { ...r, caption: cap };
            }),
            asAlbum,
            caption,
          });
        }
      } catch (e) {
        // Fallback: send originals for selected
        const selected = this.draftItems.filter((i) => i.selected);
        const caption = this.caption.trim();
        const visualCount = selected.filter((i) => i.type === 'photo' || i.type === 'video').length;
        const asAlbum = visualCount > 1 && this.groupMode !== 'separate';
        let visualIdx = 0;
        const items = selected.map((it) => {
          const isVisual = it.type === 'photo' || it.type === 'video';
          const cap = isVisual && asAlbum
            ? (visualIdx === 0 ? caption : '')
            : caption;
          if (isVisual) visualIdx += 1;
          return {
            caption: cap,
            type: it.type,
            file: it.file,
            fileName: it.fileName,
            size: it.size,
            duration: it.duration,
            width: it.width,
            height: it.height,
            previewUrl: it.previewUrl,
            silent: !!(it.draft?.muteAudio),
            animation: !!(it.draft?.muteAudio),
          };
        });
        if (items.length === 1 && !this.isMulti) {
          this.$emit('send', items[0]);
        } else {
          this.$emit('send-batch', { items, asAlbum, caption });
        }
      } finally {
        this.busy = false;
        this.exportPct = 0;
        this.busyLabel = '';
      }
    },
    async exportItem(item, isActive) {
      if (item.type === 'file' || item.type === 'audio' || item.type === 'voice') {
        return {
          type: item.type,
          file: item.file,
          fileName: item.fileName,
          size: item.size,
          duration: item.duration,
          width: item.width,
          height: item.height,
          previewUrl: item.previewUrl || '',
          silent: false,
          animation: false,
        };
      }
      const draft = item.draft || emptyDraft();
      if (item.type === 'photo') {
        return this.exportPhotoItem(item, draft, isActive);
      }
      return this.exportVideoItem(item, draft);
    },
    async exportPhotoItem(item, draft, isActive) {
      const hasPhotoEdits =
        (draft.filterId && draft.filterId !== 'original') ||
        paintHasEdits(draft.paint) ||
        Boolean(draft.rotation) ||
        Boolean(draft.fineAngle) ||
        Boolean(draft.flipX) ||
        (draft.aspectMode && draft.aspectMode !== 'free') ||
        Boolean(draft.cropData);
      if (!this.compress && !hasPhotoEdits && item.file) {
        return {
          type: 'photo',
          file: item.file,
          fileName: item.fileName || item.file.name || 'photo.jpg',
          size: item.file.size || item.size,
          duration: null,
          width: item.width,
          height: item.height,
          previewUrl: item.previewUrl,
          mediaChanged: false,
        };
      }
      const opts = this.photoOpts();
      const cropperLive = isActive && !this.paintMode && this.cropMode;
      let canvas = null;
      if (cropperLive) {
        const vue = this.$refs.cropper;
        const inst = this.getCropper();
        const getCanvas = vue?.getCroppedCanvas?.bind(vue) || inst?.getCroppedCanvas?.bind(inst);
        if (getCanvas) {
          canvas = getCanvas({
            maxWidth: opts.maxEdge,
            maxHeight: opts.maxEdge,
            imageSmoothingEnabled: true,
            imageSmoothingQuality: 'high',
          });
        }
      } else if (item.croppedCanvas) {
        canvas = item.croppedCanvas;
      }
      let baseSource = canvas || item.previewUrl;
      const alreadyBaked = !!(canvas && cropperLive && item.paintedUncroppedUrl);
      if (paintHasEdits(draft.paint) && !alreadyBaked) {
        try {
          let paintBase = canvas;
          if (!paintBase && item.previewUrl) {
            const img = await new Promise((resolve, reject) => {
              const el = new Image();
              el.onload = () => resolve(el);
              el.onerror = reject;
              el.src = item.previewUrl;
            });
            const natW = img.naturalWidth || img.width || 1;
            const natH = img.naturalHeight || img.height || 1;
            const maxEdge = Number(opts?.maxEdge) > 0 ? Number(opts.maxEdge) : Math.max(natW, natH);
            const scale = Math.max(natW, natH) > maxEdge ? (maxEdge / Math.max(natW, natH)) : 1;
            paintBase = document.createElement('canvas');
            paintBase.width = Math.max(1, Math.round(natW * scale));
            paintBase.height = Math.max(1, Math.round(natH * scale));
            paintBase.getContext('2d').drawImage(img, 0, 0, paintBase.width, paintBase.height);
          }
          if (paintBase) {
            baseSource = applyPaintToCanvas(paintBase, draft.paint) || paintBase;
          }
        } catch (e) { /* keep baseSource */ }
      }
      const exported = await exportFilteredImage(baseSource, {
        filterId: draft.filterId || 'original',
        fileName: item.fileName || 'photo.jpg',
        quality: opts.quality,
        maxEdge: opts.maxEdge,
      });
      return {
        type: 'photo',
        file: exported.file,
        fileName: exported.file.name,
        size: exported.file.size,
        duration: null,
        width: exported.width,
        height: exported.height,
        previewUrl: exported.previewUrl,
        mediaChanged: true,
      };
    },
    async exportVideoItem(item, draft) {
      const silent = !!draft.muteAudio;
      const speed = Number(draft.playbackSpeed) || 1;
      const vOpts = this.videoOpts();
      const srcEdge = Math.max(Number(item.width) || 0, Number(item.height) || 0);
      const downscaleRequested = Boolean(vOpts.maxEdge && srcEdge > vOpts.maxEdge + 16);
      const needs = downscaleRequested || videoNeedsProcessing({
        start: draft.trimStart,
        end: draft.trimEnd,
        duration: item.duration || this.videoDuration,
        playbackRate: speed,
      });
      let outFile = item.file;
      let outPreview = item.previewUrl;
      let outDuration = Math.max(1, Math.round(((draft.trimEnd || item.duration || 1) - (draft.trimStart || 0)) / speed));
      let outW = item.width;
      let outH = item.height;

      if (needs && item.previewUrl) {
        try {
          const remuxed = await remuxVideoSegment(item.previewUrl, {
            start: draft.trimStart || 0,
            end: draft.trimEnd || item.duration,
            mute: silent,
            playbackRate: speed,
            fileName: item.fileName || 'video.webm',
            videoBitsPerSecond: vOpts.videoBitsPerSecond,
            maxEdge: vOpts.maxEdge,
            onProgress: (p) => { this.exportPct = p; },
          });
          outFile = remuxed.file;
          outPreview = remuxed.previewUrl;
          outDuration = remuxed.duration;
          outW = remuxed.width;
          outH = remuxed.height;
        } catch (e) {
          // Fall back to original file if browser remux fails or times out.
        }
      }

      let coverBlob = null;
      let posterDataUrl = item.posterUrl || null;
      if (!posterDataUrl && item.previewUrl && typeof document !== 'undefined') {
        try {
          const probe = document.createElement('video');
          probe.muted = true;
          probe.playsInline = true;
          probe.src = item.previewUrl;
          await new Promise((resolve) => {
            probe.onloadeddata = resolve;
            probe.onerror = resolve;
            setTimeout(resolve, 1000);
          });
          await new Promise((resolve) => {
            probe.onseeked = resolve;
            try { probe.currentTime = 0.1; } catch { resolve(); }
            setTimeout(resolve, 350);
          });
          const vw = probe.videoWidth || 320;
          const vh = probe.videoHeight || 240;
          const scale = Math.min(1, 640 / Math.max(vw, vh));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(vw * scale));
          canvas.height = Math.max(1, Math.round(vh * scale));
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(probe, 0, 0, canvas.width, canvas.height);
            posterDataUrl = canvas.toDataURL('image/jpeg', 0.84);
            item.posterUrl = posterDataUrl;
          }
        } catch { /* noop */ }
      }
      if (posterDataUrl && String(posterDataUrl).startsWith('data:')) {
        try {
          const resp = await fetch(posterDataUrl);
          coverBlob = await resp.blob();
        } catch { /* noop */ }
      }

      return {
        type: 'video',
        file: outFile,
        fileName: outFile?.name || item.fileName,
        size: outFile?.size || item.size,
        duration: outDuration,
        width: outW,
        height: outH,
        previewUrl: outPreview,
        coverBlob,
        coverUrl: posterDataUrl,
        silent,
        animation: silent,
        mediaChanged: needs,
      };
    },
  },
};
</script>

<style scoped>
.mc-audio-scrub {
  position: relative;
  height: 18px;
  cursor: pointer;
  touch-action: none;
  user-select: none;
}
.mc-audio-track {
  position: absolute;
  inset-inline: 0;
  top: 50%;
  height: 3.5px;
  margin-top: -1.75px;
  border-radius: 999px;
  background: rgba(120, 120, 128, 0.22);
}
.mc-audio-fill {
  position: absolute;
  inset-inline-start: 0;
  top: 50%;
  height: 3.5px;
  margin-top: -1.75px;
  border-radius: 999px;
  background: var(--tg-blue, #3390ec);
}
.mc-audio-knob {
  position: absolute;
  top: 50%;
  width: 11px;
  height: 11px;
  transform: translate(-50%, -50%);
  border-radius: 999px;
  background: var(--tg-blue, #3390ec);
  box-shadow: 0 1px 4px rgba(var(--tg-blue-rgb, 51, 144, 236), 0.45);
}
.mc-fs {
  height: 100%;
  height: 100dvh;
  max-height: 100dvh;
  background: #000;
  color: #fff;
  overflow: hidden;
  overscroll-behavior: none;
  /* Keep page from rubber-banding under the editor on mobile */
  touch-action: manipulation;
  transition: height 0.2s cubic-bezier(0.22, 1, 0.36, 1), top 0.2s cubic-bezier(0.22, 1, 0.36, 1), transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
}
.mc-stage-wrap {
  will-change: transform;
}
.mc-stage-wrap--mobile-crop {
  padding-top: calc(64px + env(safe-area-inset-top, 0px));
  padding-bottom: calc(126px + env(safe-area-inset-bottom, 0px));
  padding-inline: 10px;
}
.mc-fs > .mc-stage-wrap,
.mc-fs .mc-stage {
  overscroll-behavior: none;
  touch-action: none;
}
.mc-fade-enter-active,
.mc-fade-leave-active {
  transition: opacity 0.2s ease;
}
.mc-fade-enter-from,
.mc-fade-leave-to {
  opacity: 0;
}
.mc-header {
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.55) 0%, rgba(0, 0, 0, 0) 100%);
}
.mc-icon-btn {
  width: 34px;
  height: 34px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: #fff;
  transition: background 0.15s ease, transform 0.12s ease;
}
.mc-icon-btn:active {
  transform: scale(0.94);
  background: rgba(255, 255, 255, 0.14);
}
.mc-icon-btn:disabled {
  opacity: 0.4;
}
.mc-send-btn {
  width: 34px;
  height: 34px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--tg-blue, #3390ec);
  color: #fff;
  transition: background 0.15s ease, transform 0.12s ease, opacity 0.15s ease;
}
.mc-send-btn:hover {
  background: var(--tg-blue-hover, #4ea4f5);
}
.mc-send-btn:active {
  transform: scale(0.94);
}
.mc-send-btn:disabled {
  opacity: 0.4;
}
.mc-quality-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 11px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.01em;
  transition: background 0.15s ease, transform 0.12s ease;
}
.mc-quality-chip:active {
  transform: scale(0.97);
  background: rgba(255, 255, 255, 0.16);
}
.mc-quality-chip:disabled {
  opacity: 0.45;
}
.mc-quality-chip-main {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.mc-quality-chip-dot {
  width: 2.5px;
  height: 2.5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.35);
  flex-shrink: 0;
}
.mc-quality-chip-size {
  color: rgba(255, 255, 255, 0.5);
  font-variant-numeric: tabular-nums;
  font-weight: 500;
  white-space: nowrap;
}
.mc-play-fab {
  width: 52px;
  height: 52px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.42);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14);
  animation: mc-fab-in 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes mc-fab-in {
  from { opacity: 0; transform: scale(0.88); }
  to { opacity: 1; transform: none; }
}
.mc-gif-tag,
.mc-speed-tag {
  position: absolute;
  top: 14px;
  min-height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  background: rgba(0, 0, 0, 0.52);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14);
  color: rgba(255, 255, 255, 0.94);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
}
.mc-gif-tag {
  inset-inline-end: 14px;
}
.mc-speed-tag {
  inset-inline-start: 14px;
  font-variant-numeric: tabular-nums;
}
.mc-busy-ring {
  width: 36px;
  height: 36px;
  border-radius: 999px;
  background:
    conic-gradient(var(--tg-blue, #3390ec) var(--p), rgba(255, 255, 255, 0.12) 0);
  mask: radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2.5px));
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2.5px));
}
.mc-dock {
  background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.72) 28%, #000 100%);
  flex-shrink: 0;
  overflow: hidden;
}
.mc-dock--mobile {
  background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.56) 55%, rgba(0, 0, 0, 0.72) 100%);
  padding-top: 22px;
}
.mc-caption {
  border-radius: 18px;
  padding: 10px 14px;
  font-size: 14px;
  line-height: 1.35;
  font-variant-emoji: normal;
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  caret-color: var(--tg-blue-dark, #6ab2f2);
  transition: background-color 180ms ease, backdrop-filter 180ms ease, border-color 180ms ease;
}
.mc-caption::placeholder {
  color: rgba(255, 255, 255, 0.32);
}
.mc-caption.mc-caption--mobile-glass {
  border-radius: 22px;
  border: none;
  padding: 10px 16px;
  background: rgba(24, 28, 36, 0.56);
  color: #fff;
  -webkit-backdrop-filter: blur(22px) saturate(1.5);
  backdrop-filter: blur(22px) saturate(1.5);
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.24);
}
.mc-caption.mc-caption--mobile-glass::placeholder {
  color: rgba(255, 255, 255, 0.65);
}
.mc-mobile-pill {
  height: 44px;
  border-radius: 9999px;
  border: none;
  background: rgba(24, 28, 36, 0.6);
  -webkit-backdrop-filter: blur(22px) saturate(1.5);
  backdrop-filter: blur(22px) saturate(1.5);
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.24);
}
.mc-mobile-pill-btn {
  width: 38px;
  height: 36px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.92);
  transition: transform 0.12s ease, background-color 0.15s ease;
}
.mc-mobile-pill-btn:active {
  transform: scale(0.92);
  background: rgba(255, 255, 255, 0.12);
}
@media (max-width: 767px) {
  .mc-caption.is-focused-mobile {
    position: relative;
    z-index: 30;
    background: rgba(20, 26, 36, 0.62);
    border: none;
    -webkit-backdrop-filter: blur(22px) saturate(1.6);
    backdrop-filter: blur(22px) saturate(1.6);
    box-shadow: 0 8px 28px rgba(0, 0, 0, 0.32);
  }
  .mc-sheet-caption-bar.is-caption-focused {
    position: sticky;
    bottom: 0;
    z-index: 30;
  }
}
.mc-caption-emoji-dock {
  backdrop-filter: blur(32px) saturate(1.6);
  -webkit-backdrop-filter: blur(32px) saturate(1.6);
}
.mc-caption-emoji-dock--fs {
  background: rgba(14, 18, 26, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.45);
}
.mc-caption-emoji-dock--sheet {
  background: rgba(248, 250, 252, 0.84);
  box-shadow: 0 8px 26px rgba(0, 0, 0, 0.12);
}
.dark .mc-caption-emoji-dock--sheet {
  background: rgba(14, 18, 26, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
}
.mc-quality-sheet {
  border-radius: 22px;
  border: none;
  background: rgba(24, 28, 36, 0.66);
  backdrop-filter: blur(28px) saturate(1.6);
  -webkit-backdrop-filter: blur(28px) saturate(1.6);
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.42);
  animation: mc-sheet-up 0.24s cubic-bezier(0.22, 1, 0.36, 1);
  padding-bottom: 8px;
}
@keyframes mc-sheet-up {
  from { opacity: 0; transform: translateY(14px) scale(0.98); }
  to { opacity: 1; transform: none; }
}
.mc-quality-grab {
  width: 36px;
  height: 4px;
  margin: 10px auto 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.18);
}
.mc-quality-title {
  margin: 0 0 6px;
  padding: 0 16px 4px;
  text-align: center;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: rgba(255, 255, 255, 0.4);
}
.mc-quality-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: calc(100% - 16px);
  margin: 0 8px;
  padding: 12px 12px;
  border-radius: 14px;
  text-align: start;
  transition: background 0.14s ease;
}
.mc-quality-row:active,
.mc-quality-row.on {
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.12);
}
.mc-quality-radio {
  width: 18px;
  height: 18px;
  border-radius: 999px;
  border: 1.8px solid rgba(255, 255, 255, 0.28);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: border-color 0.14s ease, background 0.14s ease;
}
.mc-quality-radio.on {
  border-color: var(--tg-blue, #3390ec);
  background: var(--tg-blue, #3390ec);
  box-shadow: inset 0 0 0 3.5px rgba(28, 28, 30, 0.95);
}
.mc-quality-name {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.95);
}
.mc-quality-meta {
  display: block;
  margin-top: 2px;
  font-size: 11.5px;
  color: rgba(255, 255, 255, 0.4);
  font-variant-numeric: tabular-nums;
}
.mc-quality-size {
  font-size: 13px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.62);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}
.mc-quality-delta {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 4px 16px 8px;
  padding: 8px 10px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
  font-size: 11px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.4);
  font-variant-numeric: tabular-nums;
}
.mc-quality-delta-arrow {
  color: rgba(255, 255, 255, 0.28);
  font-size: 11px;
  line-height: 1;
  flex-shrink: 0;
}
.mc-quality-delta-after {
  color: var(--tg-blue-dark, #6ab2f2);
  font-weight: 600;
}
.mc-quality-delta-pct {
  margin-inline-start: 2px;
  padding: 2px 6px;
  border-radius: 999px;
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.16);
  color: var(--tg-blue-dark, #6ab2f2);
  font-size: 10px;
  font-weight: 700;
}
.mc-strip {
  display: flex;
  gap: 7px;
  overflow-x: auto;
  padding: 2px 4px;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}
.mc-strip::-webkit-scrollbar {
  display: none;
}
.mc-thumb {
  position: relative;
  flex: 0 0 auto;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14);
  transition: box-shadow 0.15s ease, opacity 0.15s ease, transform 0.12s ease;
}
.mc-thumb.active {
  box-shadow: inset 0 0 0 2px var(--tg-blue, #3390ec);
}
.mc-thumb.unchecked {
  opacity: 0.4;
}
.mc-thumb-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  background: #1a1a1a;
}
.mc-thumb-file {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.02em;
}
.mc-check {
  position: absolute;
  top: 3px;
  inset-inline-end: 3px;
  width: 14px;
  height: 14px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.4);
  border: 1.4px solid rgba(255, 255, 255, 0.8);
  color: #fff;
}
.mc-check.on {
  background: var(--tg-blue, #3390ec);
  border-color: var(--tg-blue, #3390ec);
}
.mc-thumb.dragging {
  opacity: 0.55;
  transform: scale(0.92);
}
.mc-thumb-dur {
  position: absolute;
  bottom: 2px;
  inset-inline-start: 2px;
  padding: 0 3px;
  min-height: 12px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  font-size: 8px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 12px;
  letter-spacing: 0.01em;
}
.mc-thumb-edit {
  position: absolute;
  bottom: 2px;
  inset-inline-end: 2px;
  width: 12px;
  height: 12px;
  border-radius: 3px;
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.9);
  color: #fff;
  font-size: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.mc-thumb-vid {
  position: absolute;
  bottom: 3px;
  inset-inline-start: 3px;
  width: 12px;
  height: 12px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}
.mc-paint-stage {
  overflow: hidden;
  overscroll-behavior: none;
  touch-action: none;
}
.mc-paint-fit {
  position: absolute;
  overflow: hidden;
}
.mc-paint-base {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: fill;
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
}
.mc-filter-stage {
  overflow: hidden;
  overscroll-behavior: none;
  touch-action: none;
}
.mc-filter-preview {
  display: block;
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
  user-select: none;
  -webkit-user-drag: none;
}
.mc-color {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  border: 2px solid transparent;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.25);
  transition: transform 0.12s ease, border-color 0.12s ease;
}
.mc-color.on {
  border-color: #fff;
  transform: scale(1.12);
}
.mc-thick {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}
.mc-thick.on {
  background: rgba(255, 255, 255, 0.14);
}
.mc-thick-dot {
  border-radius: 999px;
  background: currentColor;
  display: block;
}
.mc-emoji-row {
  display: flex;
  gap: 4px;
  overflow-x: auto;
  padding: 2px 4px;
  scrollbar-width: none;
  max-width: 100%;
}
.mc-emoji-row::-webkit-scrollbar { display: none; }
.mc-emoji {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  font-size: 18px;
  flex-shrink: 0;
  line-height: 1;
}
.mc-emoji.on {
  background: rgba(255, 255, 255, 0.14);
}
.mc-menu {
  position: absolute;
  top: calc(100% + 6px);
  inset-inline-end: 0;
  min-width: 13rem;
  padding: 5px;
  border-radius: 16px;
  border: none;
  background: rgba(24, 28, 36, 0.68);
  backdrop-filter: blur(26px) saturate(1.6);
  -webkit-backdrop-filter: blur(26px) saturate(1.6);
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.42);
  z-index: 30;
}
.mc-menu-enter-active,
.mc-menu-leave-active {
  transition: opacity 0.14s ease, transform 0.14s ease;
}
.mc-menu-enter-from,
.mc-menu-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}
.mc-menu-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 11px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.92);
  text-align: start;
  transition: background-color 0.14s ease, color 0.14s ease;
}
.mc-menu-item.is-selected {
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.16);
  color: var(--tg-blue-dark, #6ab2f2);
  font-weight: 600;
}
.mc-menu-item:hover,
.mc-menu-item:active {
  background: rgba(255, 255, 255, 0.08);
}
.mc-menu-check {
  width: 16px;
  height: 16px;
  border-radius: 999px;
  border: 1.4px solid rgba(255, 255, 255, 0.32);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.mc-menu-check.on {
  background: var(--tg-blue, #3390ec);
  border-color: var(--tg-blue, #3390ec);
  color: #fff;
}
.mc-stage.mc-stage--crop {
  padding: 20px 16px;
  box-sizing: border-box;
}
.mc-stage :deep(.cropper-container),
.mc-stage :deep(.cropper-wrap-box),
.mc-stage :deep(.cropper-canvas),
.mc-stage :deep(.cropper-drag-box) {
  background: #000 !important;
}
.mc-stage :deep(.cropper-wrap-box) {
  overflow: hidden !important;
}
.mc-stage :deep(.cropper-container),
.mc-stage :deep(.cropper-crop-box) {
  overflow: visible !important;
}
.mc-stage :deep(.cropper-view-box),
.mc-stage :deep(.cropper-face) {
  border-radius: 2px;
}
.mc-stage :deep(.cropper-view-box) {
  outline: 1.5px solid rgba(255, 255, 255, 0.94);
  outline-color: rgba(255, 255, 255, 0.94);
}
.mc-stage :deep(.cropper-line) {
  background-color: rgba(255, 255, 255, 0.6);
}
.mc-stage :deep(.cropper-point) {
  background-color: #ffffff;
  opacity: 0.98;
  width: 10px;
  height: 10px;
  border-radius: 999px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.55);
  z-index: 4;
}
.mc-stage :deep(.cropper-point::after) {
  content: '';
  position: absolute;
  inset: -14px;
}
.mc-stage :deep(.cropper-point.point-n),
.mc-stage :deep(.cropper-point.point-s) {
  width: 24px;
  height: 6px;
  margin-left: -12px;
}
.mc-stage :deep(.cropper-point.point-n) {
  top: -3px;
}
.mc-stage :deep(.cropper-point.point-s) {
  bottom: -3px;
}
.mc-stage :deep(.cropper-point.point-w),
.mc-stage :deep(.cropper-point.point-e) {
  width: 6px;
  height: 24px;
  margin-top: -12px;
}
.mc-stage :deep(.cropper-point.point-w) {
  left: -3px;
}
.mc-stage :deep(.cropper-point.point-e) {
  right: -3px;
}
.mc-stage :deep(.cropper-point.point-nw),
.mc-stage :deep(.cropper-point.point-ne),
.mc-stage :deep(.cropper-point.point-sw),
.mc-stage :deep(.cropper-point.point-se) {
  width: 16px;
  height: 16px;
  background-color: #ffffff;
  border-radius: 4px;
  box-shadow: 0 1px 6px rgba(0, 0, 0, 0.55);
}
.mc-stage :deep(.cropper-point.point-nw) { left: -6px; top: -6px; }
.mc-stage :deep(.cropper-point.point-ne) { right: -6px; top: -6px; }
.mc-stage :deep(.cropper-point.point-sw) { left: -6px; bottom: -6px; }
.mc-stage :deep(.cropper-point.point-se) { right: -6px; bottom: -6px; }
.mc-rotate-wheel {
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 18%, #000 82%, transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0%, #000 18%, #000 82%, transparent 100%);
}
.mc-tool {
  width: 38px;
  height: 38px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.85);
  transition: background 0.15s ease, color 0.15s ease, transform 0.12s ease, border-color 0.15s ease;
}
.mc-tool:active {
  transform: scale(0.94);
}
.mc-tool.active {
  background: var(--tg-blue, #3390ec);
  border-color: var(--tg-blue, #3390ec);
  color: #fff;
  box-shadow: 0 2px 10px rgba(var(--tg-blue-rgb, 51, 144, 236), 0.35);
}
.mc-tool-pill {
  width: auto;
  padding: 0 12px;
  gap: 5px;
}
.mc-speed-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.mc-latin-num,
.mc-latin-badge,
.mc-quality-chip-main,
.mc-speed-chip {
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif !important;
  direction: ltr;
}
.mc-latin-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}
.mc-speed-chip {
  height: 28px;
  min-width: 44px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, 0.72);
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.08);
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}
.mc-speed-chip.active {
  background: var(--tg-blue, #3390ec);
  border-color: var(--tg-blue, #3390ec);
  color: #fff;
}
.mc-tool-sep {
  width: 1px;
  height: 14px;
  margin: 0 4px;
  background: rgba(255, 255, 255, 0.12);
  border-radius: 999px;
}
.mc-aspect {
  display: block;
  border: 1.5px solid currentColor;
  border-radius: 2px;
  opacity: 0.95;
}
.mc-aspect[data-ratio='free'] {
  width: 13px;
  height: 13px;
  border-style: dashed;
}
.mc-aspect[data-ratio='1:1'] {
  width: 12px;
  height: 12px;
}
.mc-aspect[data-ratio='4:5'] {
  width: 10px;
  height: 13px;
}
.mc-aspect[data-ratio='16:9'] {
  width: 15px;
  height: 9px;
}
.mc-filters {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 1px 2px 2px;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}
.mc-filters::-webkit-scrollbar {
  display: none;
}
.mc-filter {
  flex: 0 0 auto;
  padding: 0;
  background: transparent;
}
.mc-filter-thumb {
  display: block;
  width: 40px;
  height: 40px;
  border-radius: 11px;
  background-size: cover;
  background-position: center;
  background-color: #1a1a1a;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.1);
  transition: box-shadow 0.15s ease, transform 0.15s ease;
}
.mc-filter:active .mc-filter-thumb {
  transform: scale(0.94);
}
.mc-filter.active .mc-filter-thumb {
  box-shadow: inset 0 0 0 2px var(--tg-blue, #3390ec);
}
.mc-filter-label {
  display: block;
  margin-top: 4px;
  max-width: 44px;
  text-align: center;
  font-size: 9px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.45);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mc-filter.active .mc-filter-label {
  color: #fff;
}
.mc-trim-wrap {
  padding: 0 2px;
}
.mc-trim-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.38);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
}
.mc-trim-len {
  color: rgba(255, 255, 255, 0.55);
  font-weight: 600;
}
.mc-trim {
  position: relative;
  height: 20px;
  touch-action: none;
  user-select: none;
  padding-inline: 6px;
}
.mc-trim--filmstrip {
  height: 38px;
  border-radius: 10px;
  overflow: visible;
  background: rgba(0, 0, 0, 0.45);
}
.mc-trim-frames {
  position: absolute;
  inset: 2px 6px;
  display: flex;
  border-radius: 8px;
  overflow: hidden;
  pointer-events: none;
}
.mc-trim-frame {
  flex: 1 1 0;
  min-width: 0;
  height: 100%;
  object-fit: cover;
  opacity: 0.92;
}
.mc-trim-frames-skel {
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.16) 50%, rgba(255, 255, 255, 0.08) 100%);
  background-size: 200% 100%;
  animation: mc-skel 1.2s ease-in-out infinite;
}
@keyframes mc-skel {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
.mc-trim--filmstrip .mc-trim-range {
  top: 0;
  height: 100%;
  margin-top: 0;
  margin-inline-start: 0;
  border-radius: 8px;
  background: transparent;
  border: 2.5px solid #ffffff;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.35);
}
.mc-trim-track {
  position: absolute;
  inset-inline: 6px;
  top: 50%;
  height: 3px;
  margin-top: -1.5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
}
.mc-trim-range {
  position: absolute;
  top: 50%;
  height: 3px;
  margin-top: -1.5px;
  margin-inline-start: 6px;
  border-radius: 999px;
  background: var(--tg-blue, #3390ec);
}
.mc-trim-handle {
  position: absolute;
  top: 50%;
  width: 5px;
  height: 15px;
  transform: translate(-50%, -50%);
  border-radius: 999px;
  background: #fff;
  border: 1.5px solid var(--tg-blue, #3390ec);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
  cursor: ew-resize;
  z-index: 3;
}
.mc-trim-handle::before {
  content: '';
  position: absolute;
  inset: -8px -10px;
}
.mc-trim-playhead {
  position: absolute;
  top: 50%;
  width: 2px;
  height: 11px;
  transform: translate(-50%, -50%);
  border-radius: 999px;
  background: #fbbf24;
  pointer-events: none;
  z-index: 2;
}
.mc-cover-selector {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 28px;
  transform: translateX(-50%);
  border-radius: 8px;
  border: 3px solid #ffffff;
  background: transparent;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.55);
  pointer-events: none;
}
.mc-trim--filmstrip .mc-trim-handle {
  top: 50%;
  height: 38px;
  width: 11px;
  border: none;
  border-radius: 6px;
  background: #ffffff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.45);
}
.mc-trim--filmstrip .mc-trim-handle::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 50%;
  width: 2px;
  height: 14px;
  transform: translate(-50%, -50%);
  border-radius: 99px;
  background: rgba(0, 0, 0, 0.42);
}
.mc-trim--filmstrip .mc-trim-playhead {
  height: 42px;
  width: 2px;
  background: #ffffff;
  box-shadow: 0 0 4px rgba(0, 0, 0, 0.65);
}
@media (min-width: 768px) {
  .mc-fade-enter-from .mc-fs,
  .mc-fade-leave-to .mc-fs {
    transform: translateY(36px);
  }
  .mc-fs {
    height: min(86vh, 760px);
    max-height: 90vh;
    background: rgba(255, 255, 255, 0.78);
    color: #111827;
  }
  .dark .mc-fs {
    background: rgba(24, 25, 30, 0.78);
    color: #ffffff;
  }
  .mc-header {
    background: linear-gradient(180deg, rgba(0, 0, 0, 0.55) 0%, rgba(0, 0, 0, 0) 100%);
  }
  .mc-dock {
    background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.56) 55%, rgba(0, 0, 0, 0.72) 100%);
  }
  .mc-icon-btn {
    background: rgba(255, 255, 255, 0.1);
    color: #ffffff;
  }
  .mc-icon-btn:active {
    background: rgba(255, 255, 255, 0.16);
  }
  .mc-latin-num,
  .mc-latin-badge,
  .mc-quality-chip-main,
  .mc-speed-chip {
    font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif !important;
    direction: ltr;
  }
  .mc-latin-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    line-height: 1;
  }
}
</style>

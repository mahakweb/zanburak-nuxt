<template>
  <div
    :data-msg-menu-hit="interactive ? '' : undefined"
    :class="[
      'msg-meta',
      variant === 'overlay' ? 'msg-meta--overlay' : 'msg-meta--bubble',
      positioned ? 'msg-meta--positioned' : '',
      inline ? 'msg-meta--inline' : '',
      stacked ? 'msg-meta--stacked' : '',
      mediaCaption ? 'msg-meta--caption' : '',
      isMine ? 'is-mine' : 'is-other',
      interactive ? 'msg-meta--menu-hit' : '',
    ]"
    dir="ltr"
    @click="onClick"
  >
    <span v-if="postAuthorLabel" class="msg-meta-text msg-meta-author" dir="auto">{{ postAuthorLabel }}</span>

    <span v-if="showViews" class="msg-meta-views">
      <SolarIcon name="eye" class="msg-meta-icon" />
      <span class="msg-meta-text">{{ viewsLabel }}</span>
    </span>

    <SolarIcon
      v-if="pinned"
      name="pin"
      class="msg-meta-icon msg-meta-pin"
      :title="$t('messenger.pinned')"
    />

    <span v-if="edited" class="msg-meta-text msg-meta-edited" dir="auto">{{ $t('messenger.edited') }}</span>
    <span v-if="formattedTime" class="msg-meta-text msg-meta-time" dir="auto">{{ formattedTime }}</span>

    <template v-if="isMine">
      <PendingClockIcon v-if="showPendingClock" />
      <template v-else-if="showSendTicks">
        <SolarIcon
          v-if="isRead"
          name="doubleCheck"
          class="msg-meta-icon msg-meta-check is-read"
        />
        <SolarIcon
          v-else-if="isDelivered"
          name="doubleCheck"
          class="msg-meta-icon msg-meta-check"
        />
        <SolarIcon
          v-else
          name="check"
          class="msg-meta-icon msg-meta-check"
        />
      </template>
    </template>
  </div>
</template>

<script>
import PendingClockIcon from './PendingClockIcon.vue';
import SolarIcon from './SolarIcon.vue';

export default {
  name: 'MessageMetaBadge',
  components: { PendingClockIcon, SolarIcon },
  props: {
    variant: { type: String, default: 'bubble' }, // 'bubble' | 'overlay'
    positioned: { type: Boolean, default: false },
    inline: { type: Boolean, default: false },
    stacked: { type: Boolean, default: false },
    mediaCaption: { type: Boolean, default: false },
    isMine: { type: Boolean, default: false },
    pinned: { type: Boolean, default: false },
    edited: { type: Boolean, default: false },
    showViews: { type: Boolean, default: false },
    viewsLabel: { type: String, default: '' },
    postAuthorLabel: { type: String, default: '' },
    formattedTime: { type: String, default: '' },
    showPendingClock: { type: Boolean, default: false },
    showSendTicks: { type: Boolean, default: false },
    isRead: { type: Boolean, default: false },
    isDelivered: { type: Boolean, default: false },
    interactive: { type: Boolean, default: false },
  },
  emits: ['menu-tap'],
  methods: {
    onClick(event) {
      if (!this.interactive) return;
      event.stopPropagation();
      this.$emit('menu-tap', event);
    },
  },
};
</script>

<template>
  <a
    v-if="hasContent"
    :href="preview.url || href"
    rel="noopener noreferrer"
    class="msg-link-preview"
    :class="{ 'is-mine': isMine }"
    dir="auto"
    @click.prevent.stop="$emit('open', $event)"
    @contextmenu.prevent.stop="$emit('context', $event)"
  >
    <span class="msg-link-preview__bar" aria-hidden="true" />
    <div class="msg-link-preview__body">
      <div class="msg-link-preview__site">
        <img
          v-if="preview.favicon && !faviconFailed"
          :src="preview.favicon"
          alt=""
          class="msg-link-preview__favicon"
          loading="lazy"
          decoding="async"
          referrerpolicy="no-referrer"
          @error="faviconFailed = true"
        />
        <span class="msg-link-preview__sitename">{{ preview.site_name || fallbackHost }}</span>
      </div>
      <div v-if="preview.title" class="msg-link-preview__title">{{ preview.title }}</div>
      <div v-if="preview.description" class="msg-link-preview__desc">{{ preview.description }}</div>
      <div v-if="preview.image && !imageFailed" class="msg-link-preview__media">
        <img
          :src="preview.image"
          :alt="preview.title || ''"
          class="msg-link-preview__img"
          loading="lazy"
          decoding="async"
          referrerpolicy="no-referrer"
          @error="imageFailed = true"
        />
      </div>
    </div>
  </a>
</template>

<script>
export default {
  name: 'LinkPreviewCard',
  props: {
    preview: { type: Object, default: null },
    href: { type: String, default: '' },
    isMine: { type: Boolean, default: false },
  },
  emits: ['open', 'context'],
  data() {
    return {
      faviconFailed: false,
      imageFailed: false,
    };
  },
  watch: {
    preview() {
      this.faviconFailed = false;
      this.imageFailed = false;
    },
  },
  computed: {
    hasContent() {
      const p = this.preview;
      return !!(p && (p.title || p.description || (p.image && !this.imageFailed)));
    },
    fallbackHost() {
      try {
        const u = new URL(this.preview?.url || this.href);
        return u.hostname.replace(/^www\./i, '');
      } catch (e) {
        return '';
      }
    },
  },
};
</script>

<style scoped>
.msg-link-preview {
  display: flex;
  align-items: stretch;
  gap: 8px;
  margin-top: 6px;
  margin-bottom: 2px;
  padding: 5px 8px;
  border-radius: 8px;
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.08);
  text-decoration: none;
  color: inherit;
  min-width: 0;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  transition: background-color 120ms ease;
}
.msg-link-preview:hover {
  background: rgba(var(--tg-blue-rgb, 51, 144, 236), 0.14);
}
.msg-link-preview.is-mine {
  background: rgba(16, 185, 129, 0.1);
}
.msg-link-preview.is-mine:hover {
  background: rgba(16, 185, 129, 0.16);
}
.dark .msg-link-preview.is-mine {
  background: rgba(255, 255, 255, 0.08);
}
.msg-link-preview__bar {
  width: 3px;
  border-radius: 9999px;
  flex-shrink: 0;
  background: var(--tg-blue, #3390ec);
}
.msg-link-preview.is-mine .msg-link-preview__bar {
  background: var(--tg-blue-out-fg, #3c9b49);
}
.dark .msg-link-preview.is-mine .msg-link-preview__bar {
  background: #6ee7b7;
}
.msg-link-preview__body {
  min-width: 0;
  flex: 1 1 auto;
}
.msg-link-preview__site {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.msg-link-preview__favicon {
  width: 14px;
  height: 14px;
  border-radius: 3px;
  object-fit: contain;
  flex-shrink: 0;
}
.msg-link-preview__sitename {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--tg-blue, #3390ec);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.msg-link-preview.is-mine .msg-link-preview__sitename {
  color: var(--tg-blue-out-fg, #3c9b49);
}
.dark .msg-link-preview.is-mine .msg-link-preview__sitename {
  color: #6ee7b7;
}
.msg-link-preview__title {
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.3;
  margin-top: 2px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.msg-link-preview__desc {
  font-size: 11.5px;
  line-height: 1.35;
  opacity: 0.78;
  margin-top: 2px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.msg-link-preview__media {
  margin-top: 6px;
  border-radius: 7px;
  overflow: hidden;
  max-height: 180px;
  background: rgba(0, 0, 0, 0.05);
}
.msg-link-preview__img {
  display: block;
  width: 100%;
  max-height: 180px;
  object-fit: cover;
}
</style>

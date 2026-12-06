<template>
  <div
    ref="root"
    class="mp-root"
    :class="{ 'is-drawing': tool === 'pen' || tool === 'eraser' }"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
  >
    <canvas ref="canvas" class="mp-canvas" />

    <!-- Interactive uncommitted Emoji / Text transform box (move, resize, rotate before confirming) -->
    <div
      v-if="activeTransform"
      class="mp-xform"
      :style="xformStyle"
      @pointerdown.stop="onXformDragStart"
    >
      <!-- Top rotate handle -->
      <button
        type="button"
        class="mp-xform-rotate"
        title="Rotate"
        @pointerdown.stop="onRotateStart"
      >↻</button>

      <!-- Confirm & Cancel pills -->
      <button
        type="button"
        class="mp-xform-ok"
        title="Confirm"
        @pointerdown.stop
        @click.stop="commitActiveTransform"
      >✓</button>
      <button
        type="button"
        class="mp-xform-del"
        title="Cancel"
        @pointerdown.stop
        @click.stop="cancelActiveTransform"
      >✕</button>

      <!-- Content -->
      <div v-if="activeTransform.kind === 'emoji'" class="mp-xform-emoji" :style="{ fontSize: `${Math.max(20, activeTransform.size * stageScale)}px` }">
        {{ activeTransform.emoji }}
      </div>
      <input
        v-else
        ref="textInput"
        v-model="activeTransform.text"
        class="mp-text-input"
        :style="{ color: activeTransform.color, fontSize: `${Math.max(14, activeTransform.size * stageScale)}px` }"
        maxlength="80"
        placeholder="متن..."
        @pointerdown.stop
        @keydown.enter.prevent="commitActiveTransform"
        @keydown.esc.prevent="cancelActiveTransform"
      />

      <!-- Bottom-right resize handle -->
      <div
        class="mp-xform-resize"
        title="Resize"
        @pointerdown.stop="onResizeStart"
      />
    </div>
  </div>
</template>

<script>
import {
  PAINT_COLORS,
  pushPaintLayer,
  rasterizePaintLayers,
} from './mediaPaint';

export default {
  name: 'MediaPaintOverlay',
  props: {
    modelValue: { type: Object, default: null },
    tool: { type: String, default: 'pen' },
    color: { type: String, default: PAINT_COLORS[0] },
    thickness: { type: Number, default: 4 },
    emoji: { type: String, default: '😀' },
    enabled: { type: Boolean, default: true },
  },
  emits: ['update:modelValue', 'drawing-change'],
  data() {
    return {
      drawing: false,
      currentStroke: null,
      activeTransform: null,
      stageScale: 1,
      cssW: 1,
      cssH: 1,
      dpr: 1,
      raf: 0,
      ro: null,
    };
  },
  computed: {
    xformStyle() {
      if (!this.activeTransform) return {};
      return {
        left: `${this.activeTransform.x * 100}%`,
        top: `${this.activeTransform.y * 100}%`,
        transform: `translate(-50%, -50%) rotate(${this.activeTransform.rotation || 0}deg)`,
      };
    },
  },
  watch: {
    modelValue: {
      deep: true,
      handler() {
        this.scheduleRedraw();
      },
    },
    tool(newTool) {
      if (this.activeTransform && newTool !== this.activeTransform.kind) {
        this.commitActiveTransform();
      }
    },
    color(c) {
      if (this.activeTransform && this.activeTransform.kind === 'text') {
        this.activeTransform.color = c;
      }
    },
    emoji(em) {
      if (this.activeTransform && this.activeTransform.kind === 'emoji') {
        this.activeTransform.emoji = em;
      }
    },
  },
  mounted() {
    this.resize();
    this.scheduleRedraw();
    window.addEventListener('resize', this.resize);
    if (typeof ResizeObserver !== 'undefined' && this.$refs.root) {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(this.$refs.root);
    }
  },
  beforeUnmount() {
    window.removeEventListener('resize', this.resize);
    if (this.ro) {
      try { this.ro.disconnect(); } catch (e) { /* noop */ }
      this.ro = null;
    }
    if (this.raf) cancelAnimationFrame(this.raf);
  },
  methods: {
    resize() {
      const root = this.$refs.root;
      const canvas = this.$refs.canvas;
      if (!root || !canvas) return;
      const rect = root.getBoundingClientRect();
      const cssW = Math.max(1, rect.width);
      const cssH = Math.max(1, rect.height);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      this.cssW = cssW;
      this.cssH = cssH;
      this.dpr = dpr;
      canvas.width = Math.max(1, Math.round(cssW * dpr));
      canvas.height = Math.max(1, Math.round(cssH * dpr));
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.stageScale = Math.min(cssW, cssH) / 360;
      this.scheduleRedraw();
    },
    scheduleRedraw() {
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = requestAnimationFrame(() => {
        this.raf = 0;
        this.redraw();
      });
    },
    redraw() {
      const canvas = this.$refs.canvas;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.cssW, this.cssH);
      const layers = this.modelValue?.layers || [];
      rasterizePaintLayers(ctx, layers, this.cssW, this.cssH);
      if (this.currentStroke) {
        rasterizePaintLayers(ctx, [this.currentStroke], this.cssW, this.cssH);
      }
    },
    normPoint(e) {
      const el = this.$refs.canvas || this.$refs.root;
      if (!el) return { x: 0, y: 0 };
      const rect = el.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      return {
        x: Math.max(0, Math.min(1, (e.clientX - rect.left) / w)),
        y: Math.max(0, Math.min(1, (e.clientY - rect.top) / h)),
      };
    },
    emitState(next) {
      this.$emit('update:modelValue', next);
      this.$emit('drawing-change', next);
    },
    onPointerDown(e) {
      if (!this.enabled) return;
      if (this.tool === 'pen' || this.tool === 'eraser') {
        if (this.activeTransform) this.commitActiveTransform();
        e.preventDefault();
        e.stopPropagation();
        const p = this.normPoint(e);
        this.drawing = true;
        this.currentStroke = {
          type: 'stroke',
          tool: this.tool,
          color: this.color,
          width: this.thickness,
          points: [p],
        };
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
        this.scheduleRedraw();
        return;
      }
      if (this.tool === 'text') {
        e.preventDefault();
        if (this.activeTransform) this.commitActiveTransform();
        const p = this.normPoint(e);
        this.activeTransform = {
          kind: 'text',
          x: p.x,
          y: p.y,
          size: 28,
          rotation: 0,
          text: '',
          color: this.color,
        };
        this.$nextTick(() => {
          this.$refs.textInput?.focus();
        });
        return;
      }
      if (this.tool === 'emoji') {
        e.preventDefault();
        if (this.activeTransform) this.commitActiveTransform();
        const p = this.normPoint(e);
        this.activeTransform = {
          kind: 'emoji',
          x: p.x,
          y: p.y,
          size: 56,
          rotation: 0,
          emoji: this.emoji || '😀',
        };
      }
    },
    onPointerMove(e) {
      if (!this.drawing || !this.currentStroke) return;
      e.preventDefault();
      this.currentStroke.points.push(this.normPoint(e));
      this.scheduleRedraw();
    },
    onPointerUp() {
      if (!this.drawing || !this.currentStroke) {
        this.drawing = false;
        return;
      }
      const stroke = this.currentStroke;
      this.currentStroke = null;
      this.drawing = false;
      if (stroke.points?.length) {
        const next = pushPaintLayer(this.modelValue, stroke);
        this.emitState(next);
      }
      this.scheduleRedraw();
    },
    onXformDragStart(e) {
      if (!this.activeTransform) return;
      e.preventDefault();
      const el = this.$refs.canvas || this.$refs.root;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const origX = this.activeTransform.x;
      const origY = this.activeTransform.y;
      const move = (ev) => {
        if (!this.activeTransform) return;
        const dx = (ev.clientX - startX) / Math.max(1, rect.width);
        const dy = (ev.clientY - startY) / Math.max(1, rect.height);
        this.activeTransform.x = Math.max(0.04, Math.min(0.96, origX + dx));
        this.activeTransform.y = Math.max(0.04, Math.min(0.96, origY + dy));
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    },
    onResizeStart(e) {
      if (!this.activeTransform) return;
      e.preventDefault();
      const startX = e.clientX;
      const startY = e.clientY;
      const origSize = this.activeTransform.size;
      const move = (ev) => {
        if (!this.activeTransform) return;
        const delta = ((ev.clientX - startX) + (ev.clientY - startY)) / Math.max(0.4, this.stageScale);
        this.activeTransform.size = Math.max(18, Math.min(180, Math.round(origSize + delta * 0.6)));
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    },
    onRotateStart(e) {
      if (!this.activeTransform) return;
      e.preventDefault();
      const el = this.$refs.canvas || this.$refs.root;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + this.activeTransform.x * rect.width;
      const cy = rect.top + this.activeTransform.y * rect.height;
      const move = (ev) => {
        if (!this.activeTransform) return;
        const angle = (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90;
        this.activeTransform.rotation = Math.round(angle);
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    },
    commitActiveTransform() {
      const t = this.activeTransform;
      if (!t) return;
      this.activeTransform = null;
      if (t.kind === 'text') {
        const value = String(t.text || '').trim();
        if (!value) return;
        const next = pushPaintLayer(this.modelValue, {
          type: 'text',
          text: value,
          x: t.x,
          y: t.y,
          color: t.color || this.color,
          size: t.size || 28,
          rotation: t.rotation || 0,
        });
        this.emitState(next);
        this.scheduleRedraw();
      } else if (t.kind === 'emoji') {
        const next = pushPaintLayer(this.modelValue, {
          type: 'emoji',
          emoji: t.emoji || '😀',
          x: t.x,
          y: t.y,
          size: t.size || 56,
          rotation: t.rotation || 0,
        });
        this.emitState(next);
        this.scheduleRedraw();
      }
    },
    cancelActiveTransform() {
      this.activeTransform = null;
    },
    commitText() {
      this.commitActiveTransform();
    },
    cancelText() {
      this.cancelActiveTransform();
    },
  },
};
</script>

<style scoped>
.mp-root {
  position: absolute;
  inset: 0;
  z-index: 5;
  touch-action: none;
  cursor: crosshair;
  overflow: hidden;
}
.mp-canvas {
  position: absolute;
  inset: 0;
  display: block;
  pointer-events: none;
}
.mp-xform {
  position: absolute;
  z-index: 8;
  min-width: 56px;
  min-height: 56px;
  padding: 10px 14px;
  border: 1.5px dashed rgba(255, 255, 255, 0.85);
  border-radius: 14px;
  background: rgba(0, 0, 0, 0.16);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
  cursor: grab;
  user-select: none;
  touch-action: none;
  display: flex;
  align-items: center;
  justify-content: center;
}
.mp-xform:active {
  cursor: grabbing;
}
.mp-xform-emoji {
  line-height: 1;
  pointer-events: none;
  filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.35));
}
.mp-xform-rotate {
  position: absolute;
  top: -28px;
  left: 50%;
  transform: translateX(-50%);
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: var(--tg-blue, #3390ec);
  color: var(--tg-on-accent, #fff);
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
  cursor: pointer;
}
.mp-xform-ok,
.mp-xform-del {
  position: absolute;
  top: -11px;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
  cursor: pointer;
}
.mp-xform-ok {
  right: -11px;
  background: #22c55e;
}
.mp-xform-del {
  left: -11px;
  background: #ef4444;
}
.mp-xform-resize {
  position: absolute;
  right: -8px;
  bottom: -8px;
  width: 18px;
  height: 18px;
  border-radius: 999px;
  background: #fff;
  border: 2.5px solid var(--tg-blue, #3390ec);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
  cursor: nwse-resize;
}
.mp-text-input {
  min-width: 7rem;
  max-width: 16rem;
  background: rgba(0, 0, 0, 0.28);
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 8px;
  padding: 4px 8px;
  color: #fff;
  font-weight: 700;
  text-align: center;
  outline: none;
}
</style>

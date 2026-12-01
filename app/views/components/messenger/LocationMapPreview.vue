<template>
  <div
    class="loc-map relative overflow-hidden rounded-none bg-[#cfdce8] dark:bg-[#15202b]"
    :style="{ height: height + 'px', minHeight: height + 'px' }"
  >
    <div ref="mapEl" class="absolute inset-0 z-0 pointer-events-none" aria-hidden="true" />

    <div class="absolute inset-0 flex items-center justify-center pointer-events-none z-[2]">
      <div class="loc-pin">
        <svg class="w-9 h-9" viewBox="0 0 24 24" fill="#e53935">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1112 6a2.5 2.5 0 010 5.5z" />
        </svg>
      </div>
    </div>
  </div>
</template>

<script>
import L from '@neshan-maps-platform/leaflet';
import '@neshan-maps-platform/leaflet/dist/leaflet.css';

export default {
  name: 'LocationMapPreview',
  props: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    height: { type: Number, default: 168 },
    zoom: { type: Number, default: 15 },
  },
  data() {
    return {
      map: null,
    };
  },
  watch: {
    lat() { this.updateView(); },
    lng() { this.updateView(); },
    zoom() { this.updateView(); },
  },
  mounted() {
    this.$nextTick(() => this.mountMap());
  },
  beforeUnmount() {
    this.destroyMap();
  },
  methods: {
    mountMap() {
      if (this.map || !this.$refs.mapEl) return;
      if (!Number.isFinite(this.lat) || !Number.isFinite(this.lng)) return;

      const neshanKey = this.$config?.public?.neshanMapKey || 'web.765fee12b16140f1b703ecc2111620b4';
      const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

      this.map = new L.Map(this.$refs.mapEl, {
        key: neshanKey,
        maptype: isDark ? 'standard-night' : 'dreamy',
        poi: true,
        traffic: false,
        center: [this.lat, this.lng],
        zoom: this.zoom,
        zoomControl: false,
        attributionControl: false,
        dragging: false,
        touchZoom: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false,
      });

      this.$nextTick(() => this.map?.invalidateSize());
    },
    updateView() {
      if (!Number.isFinite(this.lat) || !Number.isFinite(this.lng)) return;
      if (!this.map) {
        this.mountMap();
        return;
      }
      this.map.setView([this.lat, this.lng], this.zoom, { animate: false });
    },
    destroyMap() {
      if (this.map) {
        this.map.off();
        this.map.remove();
        this.map = null;
      }
    },
  },
};
</script>

<style scoped>
:deep(.leaflet-container) {
  width: 100%;
  height: 100%;
  background: transparent;
  pointer-events: none;
}
.loc-pin {
  transform: translateY(-12px);
  filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.4));
}
</style>

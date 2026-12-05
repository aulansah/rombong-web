<script setup lang="ts">
import L from 'leaflet'
import { onMounted, onUnmounted, ref, watch } from 'vue'

/**
 * OpenStreetMap via Leaflet: free, no API key. In picker mode the pin
 * follows clicks and drags and emits the new position.
 */
const props = withDefaults(
  defineProps<{ lat: number; lng: number; picker?: boolean; store?: { lat: number; lng: number } | null; height?: number }>(),
  { picker: false, store: null, height: 280 },
)
const emit = defineEmits<{ move: [lat: number, lng: number] }>()
const el = ref<HTMLDivElement>()
let map: L.Map | undefined
let pin: L.Marker | undefined

const pinIcon = L.divIcon({
  className: 'rb-pin',
  html: '<svg width="34" height="44" viewBox="0 0 34 44"><path d="M17 43s15-14.6 15-26A15 15 0 0 0 2 17c0 11.4 15 26 15 26z" fill="#D9541E" stroke="#fff" stroke-width="2.5"/><circle cx="17" cy="17" r="5.5" fill="#fff"/></svg>',
  iconSize: [34, 44],
  iconAnchor: [17, 42],
})
const storeIcon = L.divIcon({
  className: 'rb-pin',
  html: '<div style="width:26px;height:26px;border-radius:8px;background:#1F1A17;color:#F2B33D;display:grid;place-items:center;font:800 12px Plus Jakarta Sans,sans-serif;border:2px solid #fff">R</div>',
  iconSize: [26, 26],
  iconAnchor: [13, 13],
})

onMounted(() => {
  if (!el.value) return
  map = L.map(el.value, { scrollWheelZoom: props.picker, zoomControl: true }).setView([props.lat, props.lng], 15)
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map)
  pin = L.marker([props.lat, props.lng], { icon: pinIcon, draggable: props.picker }).addTo(map)
  if (props.store) {
    L.marker([props.store.lat, props.store.lng], { icon: storeIcon, interactive: false }).addTo(map)
    if (!props.picker) {
      L.polyline([[props.store.lat, props.store.lng], [props.lat, props.lng]], { color: '#D9541E', weight: 3, dashArray: '6 8' }).addTo(map)
      map.fitBounds(L.latLngBounds([props.store.lat, props.store.lng], [props.lat, props.lng]), { padding: [36, 36] })
    }
  }
  if (props.picker) {
    pin.on('dragend', () => {
      const p = pin!.getLatLng()
      emit('move', p.lat, p.lng)
    })
    map.on('click', (e: L.LeafletMouseEvent) => {
      pin!.setLatLng(e.latlng)
      emit('move', e.latlng.lat, e.latlng.lng)
    })
  }
})

watch(
  () => [props.lat, props.lng] as const,
  ([lat, lng]) => {
    if (!map || !pin) return
    const cur = pin.getLatLng()
    if (Math.abs(cur.lat - lat) > 1e-7 || Math.abs(cur.lng - lng) > 1e-7) {
      pin.setLatLng([lat, lng])
      map.setView([lat, lng], Math.max(map.getZoom(), 15))
    }
  },
)

onUnmounted(() => map?.remove())
</script>

<template>
  <div ref="el" class="map" :style="{ height: `${height}px` }" />
</template>

<style scoped>
.map { width: 100%; border-radius: var(--r12); border: 1px solid var(--border); overflow: hidden; z-index: 0; }
:global(.rb-pin) { background: none; border: 0; }
</style>

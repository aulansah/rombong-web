<script setup lang="ts">
import { computed } from 'vue'
const props = withDefaults(defineProps<{ name: string; size?: number; out?: boolean }>(), { size: 56, out: false })
const initials = computed(() =>
  props.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join(''),
)
</script>

<template>
  <div class="thumb" :class="{ out }" :style="{ width: `${size}px`, height: `${size}px`, fontSize: `${Math.round(size / 3)}px` }" aria-hidden="true">
    {{ initials }}
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ size?: number; light?: boolean }>(), { size: 32, light: false })
</script>

<template>
  <span class="brand">
    <svg :width="size" :height="size" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#D9541E" />
      <path d="M14 22h36l-3 16H17z" fill="#FFF" />
      <path d="M12 18h6M14 22l-2-4" stroke="#FFF" stroke-width="3.5" stroke-linecap="round" />
      <rect x="19" y="14" width="26" height="6" rx="3" fill="#F2B33D" />
      <circle cx="22" cy="46" r="4.5" fill="#FFF" />
      <circle cx="42" cy="46" r="4.5" fill="#FFF" />
    </svg>
    <span class="word" :class="{ light }">Rombong</span>
  </span>
</template>

<style scoped>
.brand { display: inline-flex; align-items: center; gap: 10px; }
.word { font-weight: 800; font-size: 20px; letter-spacing: -0.4px; color: var(--text); }
.word.light { color: #fff; }
</style>

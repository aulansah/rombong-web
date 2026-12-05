<script setup lang="ts">
import { toasts } from '../utils/toast'
</script>

<template>
  <div class="toasts" role="status" aria-live="polite">
    <div v-for="t in toasts" :key="t.id" class="toast" :class="t.tone">{{ t.text }}</div>
  </div>
</template>

<style scoped>
.toasts { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); display: flex; flex-direction: column; gap: 8px; z-index: 2000; pointer-events: none; }
.toast { background: var(--text); color: #fff; padding: 12px 18px; border-radius: var(--r12); font-size: 14px; font-weight: 600; box-shadow: var(--shadow); }
.toast.error { background: var(--error); }
</style>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()
const onKey = (e: KeyboardEvent) => e.key === 'Escape' && emit('close')
onMounted(() => document.addEventListener('keydown', onKey))
onUnmounted(() => document.removeEventListener('keydown', onKey))
</script>

<template>
  <Teleport to="body">
    <div class="backdrop" @click.self="emit('close')">
      <div class="dialog" role="dialog" aria-modal="true" :aria-label="title">
        <h2>{{ title }}</h2>
        <slot />
        <div class="actions"><slot name="actions" /></div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.backdrop { position: fixed; inset: 0; background: rgba(31, 26, 23, .45); display: grid; place-items: center; padding: 16px; z-index: 1500; }
.dialog { background: var(--surface); border-radius: var(--r16); padding: 24px; width: min(480px, 100%); max-height: 90vh; overflow: auto; display: flex; flex-direction: column; gap: 16px; }
.actions { display: flex; justify-content: flex-end; gap: 8px; }
.actions:empty { display: none; }
</style>

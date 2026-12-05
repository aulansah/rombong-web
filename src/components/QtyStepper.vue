<script setup lang="ts">
const props = withDefaults(defineProps<{ modelValue: number; min?: number; max?: number; disabled?: boolean }>(), { min: 1, max: 99, disabled: false })
const emit = defineEmits<{ 'update:modelValue': [number] }>()
const set = (v: number) => emit('update:modelValue', Math.min(props.max, Math.max(props.min, v)))
</script>

<template>
  <div class="stepper">
    <button type="button" :disabled="disabled || modelValue <= min" aria-label="Kurangi" @click="set(modelValue - 1)">−</button>
    <span aria-live="polite">{{ modelValue }}</span>
    <button type="button" :disabled="disabled || modelValue >= max" aria-label="Tambah" @click="set(modelValue + 1)">+</button>
  </div>
</template>

<style scoped>
.stepper { display: inline-flex; align-items: center; border: 1px solid var(--border); border-radius: var(--r12); background: var(--surface); }
.stepper button { width: 36px; height: 36px; border: 0; background: none; font: inherit; font-size: 18px; font-weight: 700; color: var(--primary); cursor: pointer; }
.stepper button:disabled { color: var(--border); cursor: not-allowed; }
.stepper span { min-width: 28px; text-align: center; font-weight: 700; font-variant-numeric: tabular-nums; }
</style>

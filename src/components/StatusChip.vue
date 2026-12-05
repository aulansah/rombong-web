<script setup lang="ts">
import type { OrderStatus } from '../api/types'
import { statusLabel, statusTone } from '../utils/format'
defineProps<{ status: OrderStatus }>()
</script>

<template>
  <span class="badge" :class="`tone-${statusTone[status]}`">{{ statusLabel[status] }}</span>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { orderApi } from '../../api'
import { messageOf } from '../../api/client'
import type { Order, OrderStatus, Paged } from '../../api/types'
import EmptyState from '../../components/EmptyState.vue'
import StatusChip from '../../components/StatusChip.vue'
import { formatDateTime, formatRupiah, statusLabel } from '../../utils/format'

const filters: (OrderStatus | '')[] = ['', 'PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'COMPLETED', 'CANCELLED']
const status = ref<OrderStatus | ''>('')
const page = ref(1)
const result = ref<Paged<Order> | null>(null)
const error = ref('')

async function load() {
  error.value = ''
  try {
    result.value = await orderApi.list(page.value, 10, status.value || undefined)
  } catch (e) {
    error.value = messageOf(e)
  }
}
watch(status, () => { page.value = 1; load() })
watch(page, load)
onMounted(load)
</script>

<template>
  <h1 class="title">Pesanan saya</h1>
  <div class="chips">
    <button v-for="f in filters" :key="f" class="chip" :aria-pressed="status === f" @click="status = f">{{ f ? statusLabel[f] : 'Semua' }}</button>
  </div>
  <p v-if="error" class="notice error">{{ error }}</p>
  <div v-else-if="!result" class="skeleton" style="height: 240px" />
  <EmptyState v-else-if="result.items.length === 0" title="Belum ada pesanan di sini" text="Pesanan yang kamu buat akan muncul di halaman ini.">
    <RouterLink to="/" class="btn btn-primary">Lihat katalog</RouterLink>
  </EmptyState>
  <ul v-else class="list">
    <li v-for="o in result.items" :key="o.id">
      <RouterLink :to="`/pesanan/${o.id}`" class="card order">
        <div class="grow">
          <div class="row"><strong class="mono small">{{ o.order_number }}</strong><StatusChip :status="o.status" /></div>
          <p class="small muted">{{ formatDateTime(o.created_at) }} · {{ o.items.length }} produk · {{ o.items.map((i) => i.product_name).join(', ') }}</p>
        </div>
        <strong class="price">{{ formatRupiah(o.total_amount) }}</strong>
      </RouterLink>
    </li>
  </ul>
  <nav v-if="result && result.totalPages > 1" class="pager">
    <button class="btn btn-secondary btn-sm" :disabled="page <= 1" @click="page--">Sebelumnya</button>
    <span class="small muted">{{ page }} / {{ result.totalPages }}</span>
    <button class="btn btn-secondary btn-sm" :disabled="page >= result.totalPages" @click="page++">Berikutnya</button>
  </nav>
</template>

<style scoped>
.title { margin-bottom: 16px; }
.chips { display: flex; gap: 8px; overflow-x: auto; margin-bottom: 16px; padding-bottom: 4px; }
.list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.order { display: flex; align-items: center; gap: 16px; text-decoration: none; padding: 16px 20px; }
.order:hover { border-color: var(--primary); }
.order p { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 4px; }
.pager { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 20px; }
</style>

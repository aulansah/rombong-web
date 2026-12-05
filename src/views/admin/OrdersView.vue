<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { adminApi, orderApi } from '../../api'
import { messageOf } from '../../api/client'
import type { Order, OrderStatus, Paged } from '../../api/types'
import ModalDialog from '../../components/ModalDialog.vue'
import StatusChip from '../../components/StatusChip.vue'
import { formatDateTime, formatRupiah, statusLabel } from '../../utils/format'
import { toast } from '../../utils/toast'

const route = useRoute()
const router = useRouter()
const tabs: (OrderStatus | '')[] = ['PAID', 'PROCESSING', 'SHIPPED', 'PENDING', 'COMPLETED', 'CANCELLED', '']
const status = ref<OrderStatus | ''>((route.query.status as OrderStatus) ?? 'PAID')
const page = ref(1)
const result = ref<Paged<Order> | null>(null)
const error = ref('')
const busyId = ref('')
const shipping = ref<Order | null>(null)
const tracking = ref('')

async function load() {
  error.value = ''
  try {
    result.value = await orderApi.list(page.value, 15, status.value || undefined)
  } catch (e) {
    error.value = messageOf(e)
  }
}
watch(status, (s) => {
  page.value = 1
  router.replace({ query: { status: s || undefined } })
  load()
})
watch(page, load)
onMounted(load)

async function advance(o: Order, next: 'PROCESSING' | 'SHIPPED', resi?: string) {
  busyId.value = o.id
  try {
    await adminApi.setOrderStatus(o.id, next, resi)
    toast(`${o.order_number}: ${statusLabel[next]}`)
    shipping.value = null
    tracking.value = ''
    await load()
  } catch (e) {
    toast(messageOf(e), 'error')
  } finally {
    busyId.value = ''
  }
}
</script>

<template>
  <h1 class="title">Pesanan</h1>
  <div class="tabs" role="tablist">
    <button v-for="t in tabs" :key="t" role="tab" class="chip" :aria-pressed="status === t" @click="status = t">{{ t ? statusLabel[t] : 'Semua' }}</button>
  </div>
  <p v-if="error" class="notice error">{{ error }}</p>
  <div v-else-if="!result" class="skeleton" style="height: 300px" />
  <div v-else class="card table-wrap">
    <table class="table">
      <thead><tr><th>Pesanan</th><th>Pembeli</th><th>Barang</th><th class="num">Total</th><th>Status</th><th /></tr></thead>
      <tbody>
        <tr v-if="result.items.length === 0"><td colspan="6" class="muted empty">Tidak ada pesanan dengan status ini.</td></tr>
        <tr v-for="o in result.items" :key="o.id">
          <td><RouterLink :to="`/admin/pesanan/${o.id}`" class="mono strong">{{ o.order_number }}</RouterLink><div class="small muted">{{ formatDateTime(o.created_at) }}</div></td>
          <td><span class="small">{{ o.shipping?.recipient_name ?? '–' }}</span><div class="small muted clip">{{ o.shipping?.address ?? 'Tanpa alamat' }}</div></td>
          <td class="small clip">{{ o.items.map((i) => `${i.quantity}× ${i.product_name}`).join(', ') }}</td>
          <td class="num strong">{{ formatRupiah(o.total_amount) }}</td>
          <td><StatusChip :status="o.status" /><div v-if="o.tracking_number" class="small muted mono">{{ o.tracking_number }}</div></td>
          <td class="act">
            <button v-if="o.status === 'PAID'" class="btn btn-primary btn-sm" :disabled="busyId === o.id" @click="advance(o, 'PROCESSING')">Proses</button>
            <button v-else-if="o.status === 'PROCESSING'" class="btn btn-primary btn-sm" :disabled="busyId === o.id" @click="shipping = o">Kirim</button>
            <RouterLink v-else :to="`/admin/pesanan/${o.id}`" class="btn btn-ghost btn-sm">Detail</RouterLink>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <nav v-if="result && result.totalPages > 1" class="pager">
    <button class="btn btn-secondary btn-sm" :disabled="page <= 1" @click="page--">Sebelumnya</button>
    <span class="small muted">{{ page }} / {{ result.totalPages }}</span>
    <button class="btn btn-secondary btn-sm" :disabled="page >= result.totalPages" @click="page++">Berikutnya</button>
  </nav>

  <ModalDialog v-if="shipping" :title="`Kirim ${shipping.order_number}`" @close="shipping = null">
    <p class="small muted">{{ shipping.shipping?.recipient_name }} · {{ shipping.shipping?.address }}</p>
    <label class="field"><span>Nomor resi</span><input v-model="tracking" class="input mono" placeholder="mis. JNE1234567890" autofocus @keyup.enter="tracking.trim().length >= 4 && advance(shipping!, 'SHIPPED', tracking.trim())" /></label>
    <template #actions>
      <button class="btn btn-ghost" @click="shipping = null">Batal</button>
      <button class="btn btn-primary" :disabled="tracking.trim().length < 4 || busyId === shipping.id" @click="advance(shipping!, 'SHIPPED', tracking.trim())">Tandai dikirim</button>
    </template>
  </ModalDialog>
</template>

<style scoped>
.title { margin-bottom: 16px; }
.tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
.table-wrap { padding: 4px 8px; overflow-x: auto; }
.strong { font-weight: 700; }
.mono.strong { text-decoration: none; font-size: 13px; }
.clip { max-width: 240px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.act { text-align: right; }
.empty { text-align: center; padding: 32px; }
.pager { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 18px; }
</style>

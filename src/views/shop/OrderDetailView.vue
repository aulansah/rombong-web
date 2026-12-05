<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { adminApi, orderApi } from '../../api'
import { messageOf } from '../../api/client'
import type { Order, OrderStatus } from '../../api/types'
import LeafletMap from '../../components/LeafletMap.vue'
import ModalDialog from '../../components/ModalDialog.vue'
import StatusChip from '../../components/StatusChip.vue'
import { formatDateTime, formatRupiah } from '../../utils/format'
import { STORE_LOCATION } from '../../utils/store-location'
import { toast } from '../../utils/toast'

const props = withDefaults(defineProps<{ admin?: boolean }>(), { admin: false })
const route = useRoute()
const order = ref<Order | null>(null)
const error = ref('')
const busy = ref(false)
const confirmCancel = ref(false)
const shipOpen = ref(false)
const tracking = ref('')

const flow: OrderStatus[] = ['PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'COMPLETED']
const flowLabel = ['Dipesan', 'Dibayar', 'Diproses', 'Dikirim', 'Diterima']
const reached = computed(() => (order.value ? flow.indexOf(order.value.status) : -1))
const back = computed(() => (props.admin ? '/admin/pesanan' : '/pesanan'))

onMounted(async () => {
  try {
    order.value = await orderApi.get(String(route.params.id))
  } catch (e) {
    error.value = messageOf(e)
  }
})

async function act(fn: () => Promise<Order>, done: string) {
  busy.value = true
  try {
    order.value = await fn()
    toast(done)
  } catch (e) {
    toast(messageOf(e), 'error')
  } finally {
    busy.value = false
    confirmCancel.value = false
    shipOpen.value = false
  }
}

const id = () => order.value!.id
const cancel = () => act(() => (props.admin ? adminApi.setOrderStatus(id(), 'CANCELLED') : orderApi.cancel(id())), 'Pesanan dibatalkan, stok dikembalikan')
const complete = () => act(() => orderApi.complete(id()), 'Terima kasih! Pesanan selesai')
const process = () => act(() => adminApi.setOrderStatus(id(), 'PROCESSING'), 'Pesanan diproses')
const ship = () => tracking.value.trim().length >= 4 && act(() => adminApi.setOrderStatus(id(), 'SHIPPED', tracking.value.trim()), 'Pesanan dikirim')
</script>

<template>
  <RouterLink :to="back" class="small muted back">← Semua pesanan</RouterLink>
  <p v-if="error" class="notice error">{{ error }}</p>
  <div v-else-if="!order" class="skeleton" style="height: 360px" />
  <div v-else class="layout">
    <div class="stack">
      <section class="card stack">
        <div class="spread"><div><p class="small muted">Nomor pesanan</p><h2 class="mono">{{ order.order_number }}</h2></div><StatusChip :status="order.status" /></div>
        <ol v-if="order.status !== 'CANCELLED'" class="track" aria-label="Status pesanan">
          <li v-for="(s, i) in flow" :key="s" :class="{ done: i <= reached, now: i === reached }"><span class="dot" /><span class="small">{{ flowLabel[i] }}</span></li>
        </ol>
        <p v-else class="notice error">Pesanan dibatalkan. Stok sudah dikembalikan.</p>
        <p class="small muted">Dibuat {{ formatDateTime(order.created_at) }}<template v-if="order.shipped_at"> · Dikirim {{ formatDateTime(order.shipped_at) }}</template><template v-if="order.completed_at"> · Selesai {{ formatDateTime(order.completed_at) }}</template></p>
        <div v-if="order.tracking_number" class="card-flat spread"><span class="small muted">Nomor resi</span><strong class="mono">{{ order.tracking_number }}</strong></div>
      </section>

      <section v-if="order.shipping" class="card stack">
        <h2>Dikirim ke</h2>
        <div>
          <strong>{{ order.shipping.recipient_name }}</strong> <span class="small muted">· {{ order.shipping.phone }}</span>
          <p class="small muted">{{ order.shipping.address }}</p>
        </div>
        <LeafletMap v-if="order.shipping.latitude !== null && order.shipping.longitude !== null" :lat="order.shipping.latitude" :lng="order.shipping.longitude" :store="STORE_LOCATION" :height="220" />
        <p v-if="order.shipping.distance_km !== null" class="small muted">{{ order.shipping.distance_km.toFixed(1) }} km dari toko</p>
      </section>

      <section class="card stack">
        <h2>Barang</h2>
        <div v-for="it in order.items" :key="it.id" class="spread">
          <div><strong class="small">{{ it.product_name }}</strong><p class="small muted">{{ it.quantity }} × {{ formatRupiah(it.unit_price) }}</p></div>
          <span>{{ formatRupiah(it.subtotal) }}</span>
        </div>
        <hr class="divider" />
        <div class="spread small"><span class="muted">Subtotal</span><span>{{ formatRupiah(order.subtotal) }}</span></div>
        <div class="spread small"><span class="muted">Ongkir</span><span>{{ formatRupiah(order.shipping_fee) }}</span></div>
        <div class="spread"><strong>Total</strong><strong class="price">{{ formatRupiah(order.total_amount) }}</strong></div>
      </section>
    </div>

    <aside class="card stack actions">
      <h3>Tindakan</h3>
      <template v-if="!admin">
        <RouterLink v-if="order.status === 'PENDING'" :to="`/pesanan/${order.id}/bayar`" class="btn btn-primary btn-block">Bayar sekarang</RouterLink>
        <button v-if="order.status === 'SHIPPED'" class="btn btn-primary btn-block" :disabled="busy" @click="complete">Pesanan sudah diterima</button>
        <button v-if="order.status === 'PENDING'" class="btn btn-danger btn-block" :disabled="busy" @click="confirmCancel = true">Batalkan pesanan</button>
        <p v-if="order.status === 'PAID' || order.status === 'PROCESSING'" class="small muted">Penjual sedang menyiapkan pesananmu.</p>
      </template>
      <template v-else>
        <button v-if="order.status === 'PAID'" class="btn btn-primary btn-block" :disabled="busy" @click="process">Proses pesanan</button>
        <button v-if="order.status === 'PROCESSING'" class="btn btn-primary btn-block" :disabled="busy" @click="shipOpen = true">Kirim + isi resi</button>
        <button v-if="order.status === 'PENDING'" class="btn btn-danger btn-block" :disabled="busy" @click="confirmCancel = true">Batalkan pesanan</button>
        <p v-if="order.status === 'PENDING'" class="small muted">Menunggu pembeli membayar.</p>
        <p v-if="order.status === 'SHIPPED'" class="small muted">Menunggu pembeli konfirmasi barang diterima.</p>
      </template>
      <p v-if="order.status === 'COMPLETED' || order.status === 'CANCELLED'" class="small muted">Tidak ada tindakan lagi untuk pesanan ini.</p>
    </aside>
  </div>

  <ModalDialog v-if="confirmCancel" title="Batalkan pesanan?" @close="confirmCancel = false">
    <p class="muted">Stok barang akan dikembalikan. Tindakan ini tidak bisa diurungkan.</p>
    <template #actions>
      <button class="btn btn-ghost" @click="confirmCancel = false">Tidak jadi</button>
      <button class="btn btn-primary" :disabled="busy" @click="cancel">Ya, batalkan</button>
    </template>
  </ModalDialog>

  <ModalDialog v-if="shipOpen" title="Kirim pesanan" @close="shipOpen = false">
    <label class="field" :class="{ invalid: tracking && tracking.trim().length < 4 }"><span>Nomor resi</span>
      <input v-model="tracking" class="input mono" placeholder="mis. JNE1234567890" autofocus @keyup.enter="ship" />
      <small v-if="tracking && tracking.trim().length < 4" class="field-error">Minimal 4 karakter.</small></label>
    <template #actions>
      <button class="btn btn-ghost" @click="shipOpen = false">Batal</button>
      <button class="btn btn-primary" :disabled="busy || tracking.trim().length < 4" @click="ship">Tandai dikirim</button>
    </template>
  </ModalDialog>
</template>

<style scoped>
.back { display: inline-block; margin-bottom: 16px; text-decoration: none; }
.layout { display: grid; grid-template-columns: 1fr 300px; gap: 20px; align-items: start; }
.actions { position: sticky; top: 84px; }
.track { list-style: none; margin: 4px 0; padding: 0; display: grid; grid-template-columns: repeat(5, 1fr); }
.track li { display: flex; flex-direction: column; align-items: center; gap: 6px; position: relative; color: var(--text-muted); text-align: center; }
.track li::before { content: ''; position: absolute; top: 7px; left: -50%; width: 100%; height: 2px; background: var(--border); z-index: 0; }
.track li:first-child::before { display: none; }
.track li.done::before { background: var(--primary); }
.dot { width: 16px; height: 16px; border-radius: 50%; background: var(--surface); border: 2px solid var(--border); position: relative; z-index: 1; }
.track li.done .dot { background: var(--primary); border-color: var(--primary); }
.track li.now .dot { box-shadow: 0 0 0 4px var(--primary-container); }
.track li.done { color: var(--text); font-weight: 600; }
@media (max-width: 820px) { .layout { grid-template-columns: 1fr; } .actions { position: static; } }
</style>

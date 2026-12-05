<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { addressApi, catalogApi, orderApi } from '../../api'
import { ApiError, messageOf } from '../../api/client'
import type { Address, ShippingQuote } from '../../api/types'
import ProductThumb from '../../components/ProductThumb.vue'
import { useCartStore } from '../../stores/cart'
import { formatRupiah } from '../../utils/format'

interface Line { productId: string; name: string; price: number; qty: number }

const route = useRoute()
const router = useRouter()
const cart = useCartStore()
const buyNowId = typeof route.query.beli === 'string' ? route.query.beli : ''
const buyNowQty = Math.max(1, Math.min(99, Number(route.query.qty ?? 1) || 1))

const lines = ref<Line[]>([])
const addresses = ref<Address[]>([])
const selectedId = ref('')
const quote = ref<ShippingQuote | null>(null)
const quoteError = ref('')
const loading = ref(true)
const error = ref('')
const placing = ref(false)

const subtotal = computed(() => lines.value.reduce((s, l) => s + l.price * l.qty, 0))
const total = computed(() => subtotal.value + (quote.value?.fee ?? 0))
const canPlace = computed(() => lines.value.length > 0 && !!selectedId.value && !!quote.value && !placing.value)

onMounted(async () => {
  try {
    if (buyNowId) {
      const p = await catalogApi.product(buyNowId)
      lines.value = [{ productId: p.id, name: p.name, price: p.price, qty: buyNowQty }]
    } else {
      await cart.load()
      lines.value = (cart.cart?.items ?? []).map((i) => ({ productId: i.product_id, name: i.product_name, price: i.unit_price, qty: i.quantity }))
    }
    addresses.value = await addressApi.list()
    selectedId.value = (addresses.value.find((a) => a.is_default) ?? addresses.value[0])?.id ?? ''
  } catch (e) {
    error.value = messageOf(e)
  } finally {
    loading.value = false
  }
})

watch(selectedId, async (id) => {
  quote.value = null
  quoteError.value = ''
  if (!id) return
  try {
    quote.value = await addressApi.quote(id)
  } catch (e) {
    quoteError.value = e instanceof ApiError && e.status === 409 ? 'Alamat ini di luar jangkauan pengiriman (maks. 40 km dari toko).' : messageOf(e)
  }
})

async function place() {
  if (!canPlace.value) return
  placing.value = true
  error.value = ''
  try {
    const order = await orderApi.place({
      addressId: selectedId.value,
      items: buyNowId ? [{ product_id: buyNowId, quantity: buyNowQty }] : undefined,
    })
    if (!buyNowId) cart.reset()
    router.replace({ name: 'pay', params: { id: order.id } })
  } catch (e) {
    error.value = messageOf(e)
    placing.value = false
  }
}
</script>

<template>
  <h1 class="title">Checkout</h1>
  <div v-if="loading" class="skeleton" style="height: 320px" />
  <div v-else class="layout">
    <div class="stack">
      <section class="card stack">
        <div class="spread"><h2>Alamat pengiriman</h2><RouterLink to="/alamat?kembali=checkout" class="small">Kelola alamat</RouterLink></div>
        <div v-if="addresses.length === 0" class="notice info">
          Belum ada alamat. <RouterLink :to="{ path: '/alamat', query: { kembali: route.fullPath, baru: '1' } }">Tambah alamat dulu</RouterLink>, lalu kembali ke sini.
        </div>
        <label v-for="a in addresses" :key="a.id" class="addr" :class="{ on: selectedId === a.id }">
          <input v-model="selectedId" type="radio" name="addr" :value="a.id" />
          <div>
            <strong>{{ a.label }}</strong> <span v-if="a.is_default" class="badge tone-primary">Utama</span>
            <p class="small">{{ a.recipient_name }} · {{ a.phone }}</p>
            <p class="small muted">{{ a.address_line }}, {{ a.city }} {{ a.postal_code }}</p>
          </div>
        </label>
        <p v-if="quoteError" class="notice error">{{ quoteError }}</p>
        <p v-else-if="quote" class="small muted">Jarak dari toko {{ quote.distance_km.toFixed(1) }} km</p>
      </section>

      <section class="card stack">
        <h2>{{ buyNowId ? 'Beli sekarang' : 'Barang dari keranjang' }}</h2>
        <p v-if="lines.length === 0" class="muted">Keranjang kosong. <RouterLink to="/">Kembali belanja</RouterLink></p>
        <div v-for="l in lines" :key="l.productId" class="row">
          <ProductThumb :name="l.name" :size="44" />
          <div class="grow"><strong class="small">{{ l.name }}</strong><p class="small muted">{{ l.qty }} × {{ formatRupiah(l.price) }}</p></div>
          <strong>{{ formatRupiah(l.price * l.qty) }}</strong>
        </div>
      </section>
    </div>

    <aside class="card summary stack">
      <h2>Ringkasan</h2>
      <div class="spread small"><span class="muted">Subtotal</span><span>{{ formatRupiah(subtotal) }}</span></div>
      <div class="spread small"><span class="muted">Ongkir</span><span>{{ quote ? formatRupiah(quote.fee) : '–' }}</span></div>
      <hr class="divider" />
      <div class="spread"><strong>Total</strong><strong class="price total">{{ formatRupiah(total) }}</strong></div>
      <p v-if="error" class="notice error" role="alert">{{ error }}</p>
      <button class="btn btn-primary btn-lg btn-block" :disabled="!canPlace" @click="place">{{ placing ? 'Membuat pesanan…' : 'Buat pesanan' }}</button>
      <p class="small muted">Kamu pilih metode bayar setelah ini. Stok dipesan sampai batas waktu bayar.</p>
    </aside>
  </div>
</template>

<style scoped>
.title { margin-bottom: 18px; }
.layout { display: grid; grid-template-columns: 1fr 340px; gap: 20px; align-items: start; }
.addr { display: flex; gap: 12px; align-items: flex-start; padding: 12px 14px; border: 1px solid var(--border); border-radius: var(--r12); cursor: pointer; }
.addr.on { border: 1.5px solid var(--primary); background: #fffaf6; }
.addr input { margin-top: 4px; accent-color: var(--primary); }
.summary { position: sticky; top: 84px; }
.total { font-size: 20px; }
@media (max-width: 820px) { .layout { grid-template-columns: 1fr; } .summary { position: static; } }
</style>

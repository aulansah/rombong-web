<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { messageOf } from '../../api/client'
import EmptyState from '../../components/EmptyState.vue'
import ProductThumb from '../../components/ProductThumb.vue'
import QtyStepper from '../../components/QtyStepper.vue'
import { useCartStore } from '../../stores/cart'
import { formatRupiah } from '../../utils/format'
import { toast } from '../../utils/toast'

const store = useCartStore()
const error = ref('')
const busy = ref<string | null>(null)
const hasUnavailable = computed(() => store.cart?.items.some((i) => !i.available) ?? false)

onMounted(async () => {
  try {
    await store.load()
  } catch (e) {
    error.value = messageOf(e)
  }
})

async function run(itemId: string, fn: () => Promise<void>) {
  busy.value = itemId
  try {
    await fn()
  } catch (e) {
    toast(messageOf(e), 'error')
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <h1 class="title">Keranjang</h1>
  <p v-if="error" class="notice error">{{ error }}</p>
  <div v-else-if="!store.cart" class="skeleton" style="height: 240px" />
  <EmptyState v-else-if="store.cart.items.length === 0" title="Keranjangmu masih kosong" text="Lihat katalog dan tambahkan produk yang kamu suka.">
    <RouterLink to="/" class="btn btn-primary">Mulai belanja</RouterLink>
  </EmptyState>
  <div v-else class="layout">
    <ul class="items card">
      <li v-for="item in store.cart.items" :key="item.id" class="item" :class="{ dim: !item.available }">
        <ProductThumb :name="item.product_name" :out="!item.available" />
        <div class="grow">
          <RouterLink :to="`/produk/${item.product_id}`" class="name">{{ item.product_name }}</RouterLink>
          <p class="small muted">{{ formatRupiah(item.unit_price) }}</p>
          <p v-if="!item.available" class="small err">Stok tidak cukup. Kurangi jumlah atau hapus.</p>
        </div>
        <QtyStepper :model-value="item.quantity" :disabled="busy === item.id" @update:model-value="(q) => run(item.id, () => store.update(item.id, q))" />
        <strong class="sub">{{ formatRupiah(item.subtotal) }}</strong>
        <button class="btn btn-ghost btn-sm" :disabled="busy === item.id" :aria-label="`Hapus ${item.product_name}`" @click="run(item.id, () => store.remove(item.id))">Hapus</button>
      </li>
    </ul>
    <aside class="card summary stack">
      <div class="spread"><span class="muted">{{ store.cart.total_items }} barang</span><strong class="price">{{ formatRupiah(store.cart.total_amount) }}</strong></div>
      <p class="small muted">Ongkir dihitung dari alamat di langkah berikutnya.</p>
      <p v-if="hasUnavailable" class="notice warning">Ada barang yang stoknya tidak cukup.</p>
      <RouterLink v-if="!hasUnavailable" to="/checkout" class="btn btn-primary btn-lg btn-block">Checkout</RouterLink>
      <button v-else class="btn btn-primary btn-lg btn-block" disabled>Checkout</button>
    </aside>
  </div>
</template>

<style scoped>
.title { margin-bottom: 18px; }
.layout { display: grid; grid-template-columns: 1fr 320px; gap: 20px; align-items: start; }
.items { list-style: none; margin: 0; padding: 4px 20px; }
.item { display: flex; align-items: center; gap: 14px; padding: 14px 0; border-bottom: 1px solid var(--border); }
.item:last-child { border-bottom: 0; }
.item.dim .name { color: var(--text-muted); }
.name { font-weight: 600; text-decoration: none; }
.err { color: var(--error); }
.sub { min-width: 96px; text-align: right; }
.summary { position: sticky; top: 84px; }
@media (max-width: 820px) {
  .layout { grid-template-columns: 1fr; }
  .item { flex-wrap: wrap; }
  .sub { min-width: 0; }
}
</style>

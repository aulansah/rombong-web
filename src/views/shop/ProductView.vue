<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { catalogApi } from '../../api'
import { messageOf } from '../../api/client'
import type { Category, Product } from '../../api/types'
import ProductThumb from '../../components/ProductThumb.vue'
import QtyStepper from '../../components/QtyStepper.vue'
import { useAuthStore } from '../../stores/auth'
import { useCartStore } from '../../stores/cart'
import { formatRupiah } from '../../utils/format'
import { toast } from '../../utils/toast'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const cart = useCartStore()
const product = ref<Product | null>(null)
const category = ref<Category | undefined>()
const error = ref('')
const qty = ref(1)
const adding = ref(false)

onMounted(async () => {
  try {
    product.value = await catalogApi.product(String(route.params.id))
    category.value = (await catalogApi.categories()).find((c) => c.id === product.value?.category_id)
  } catch (e) {
    error.value = messageOf(e)
  }
})

function requireLogin(): boolean {
  if (auth.signedIn && !auth.isAdmin) return true
  if (auth.isAdmin) toast('Akun admin tidak bisa belanja. Masuk dengan akun pelanggan.', 'error')
  else router.push({ name: 'login', query: { next: route.fullPath } })
  return false
}

async function addToCart() {
  if (!product.value || !requireLogin()) return
  adding.value = true
  try {
    await cart.add(product.value.id, qty.value)
    toast(`${product.value.name} masuk keranjang`)
  } catch (e) {
    toast(messageOf(e), 'error')
  } finally {
    adding.value = false
  }
}

function buyNow() {
  if (!product.value || !requireLogin()) return
  router.push({ name: 'checkout', query: { beli: product.value.id, qty: String(qty.value) } })
}
</script>

<template>
  <RouterLink to="/" class="small muted back">← Kembali ke katalog</RouterLink>
  <p v-if="error" class="notice error">{{ error }}</p>
  <div v-else-if="!product" class="skeleton" style="height: 360px" />
  <article v-else class="detail">
    <div class="img" :class="{ out: product.stock === 0 }"><ProductThumb :name="product.name" :size="140" :out="product.stock === 0" /></div>
    <div class="info stack">
      <span v-if="category" class="badge tone-muted">{{ category.name }}</span>
      <h1>{{ product.name }}</h1>
      <p class="price big">{{ formatRupiah(product.price) }}</p>
      <p v-if="product.stock === 0" class="notice error">Stok habis. Cek lagi nanti.</p>
      <p v-else class="small" :class="product.stock <= 5 ? 'warn' : 'muted'">
        {{ product.stock <= 5 ? `Tinggal ${product.stock} lagi` : `Stok ${product.stock}` }}
      </p>
      <p class="desc">{{ product.description || 'Belum ada deskripsi.' }}</p>
      <template v-if="product.stock > 0">
        <div class="row"><span class="small muted">Jumlah</span><QtyStepper v-model="qty" :max="Math.min(99, product.stock)" /></div>
        <div class="row buy">
          <button class="btn btn-primary btn-lg grow" @click="buyNow">Beli sekarang · {{ formatRupiah(product.price * qty) }}</button>
          <button class="btn btn-secondary btn-lg" :disabled="adding" @click="addToCart">{{ adding ? 'Menambah…' : '+ Keranjang' }}</button>
        </div>
      </template>
    </div>
  </article>
</template>

<style scoped>
.back { display: inline-block; margin-bottom: 16px; text-decoration: none; }
.detail { display: grid; grid-template-columns: 1fr 1.1fr; gap: 32px; align-items: start; }
.img { aspect-ratio: 1; border-radius: 20px; background: var(--primary-container); display: grid; place-items: center; }
.img.out { background: var(--surface-variant); }
.img :deep(.thumb) { background: transparent; }
.info { gap: 14px; align-items: flex-start; }
.big { font-size: 28px; }
.warn { color: var(--warning); font-weight: 600; }
.desc { color: var(--text-muted); white-space: pre-line; max-width: 60ch; }
.buy { width: 100%; flex-wrap: wrap; }
@media (max-width: 760px) { .detail { grid-template-columns: 1fr; gap: 20px; } .img { aspect-ratio: 16 / 10; } }
</style>

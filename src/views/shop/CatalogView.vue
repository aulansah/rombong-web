<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { catalogApi } from '../../api'
import { messageOf } from '../../api/client'
import type { Category, Paged, Product } from '../../api/types'
import EmptyState from '../../components/EmptyState.vue'
import ProductCard from '../../components/ProductCard.vue'

const route = useRoute()
const router = useRouter()
const categories = ref<Category[]>([])
const result = ref<Paged<Product> | null>(null)
const loading = ref(true)
const error = ref('')
const search = ref(String(route.query.q ?? ''))

const categoryId = computed(() => (typeof route.query.kategori === 'string' ? route.query.kategori : ''))
const page = computed(() => Number(route.query.hal ?? 1) || 1)
const categoryName = (id: string) => categories.value.find((c) => c.id === id)?.name

async function load() {
  loading.value = true
  error.value = ''
  try {
    result.value = await catalogApi.products({ page: page.value, limit: 12, search: String(route.query.q ?? ''), category_id: categoryId.value || undefined })
  } catch (e) {
    error.value = messageOf(e)
  } finally {
    loading.value = false
  }
}

function setQuery(q: Record<string, string | undefined>) {
  router.replace({ query: { ...route.query, hal: undefined, ...q } })
}

let timer: ReturnType<typeof setTimeout> | undefined
watch(search, (v) => {
  clearTimeout(timer)
  timer = setTimeout(() => setQuery({ q: v.trim() || undefined }), 350)
})
watch(() => route.query, load)

onMounted(async () => {
  load()
  try {
    categories.value = await catalogApi.categories()
  } catch {
    // Chips are optional; the grid still works.
  }
})
</script>

<template>
  <section class="hero">
    <div>
      <h1>Belanja produk lokal, langsung dari gerobaknya.</h1>
      <p class="muted">Stok dipotong saat kamu bayar, jadi yang kamu lihat memang masih ada.</p>
    </div>
    <label class="search">
      <span class="visually-hidden">Cari produk</span>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" stroke-linecap="round" /></svg>
      <input v-model="search" type="search" placeholder="Cari kopi, keripik, sambal…" />
    </label>
  </section>

  <div class="chips" role="group" aria-label="Kategori">
    <button class="chip" :aria-pressed="!categoryId" @click="setQuery({ kategori: undefined })">Semua</button>
    <button v-for="c in categories" :key="c.id" class="chip" :aria-pressed="categoryId === c.id" @click="setQuery({ kategori: c.id })">{{ c.name }}</button>
  </div>

  <p v-if="error" class="notice error">{{ error }} <button class="btn btn-sm btn-secondary" @click="load">Coba lagi</button></p>

  <div v-else-if="loading && !result" class="grid">
    <div v-for="i in 8" :key="i" class="skeleton" style="height: 250px" />
  </div>

  <EmptyState v-else-if="result && result.items.length === 0" title="Produk tidak ditemukan" text="Coba kata kunci lain atau pilih kategori Semua." />

  <template v-else-if="result">
    <p class="small muted count">{{ result.totalItems }} produk</p>
    <div class="grid" :style="{ opacity: loading ? 0.6 : 1 }">
      <ProductCard v-for="p in result.items" :key="p.id" :product="p" :category="categoryName(p.category_id)" />
    </div>
    <nav v-if="result.totalPages > 1" class="pager" aria-label="Halaman">
      <button class="btn btn-secondary btn-sm" :disabled="page <= 1" @click="setQuery({ hal: String(page - 1) })">Sebelumnya</button>
      <span class="small muted">Halaman {{ page }} dari {{ result.totalPages }}</span>
      <button class="btn btn-secondary btn-sm" :disabled="page >= result.totalPages" @click="setQuery({ hal: String(page + 1) })">Berikutnya</button>
    </nav>
  </template>
</template>

<style scoped>
.hero { display: grid; grid-template-columns: 1.4fr 1fr; gap: 24px; align-items: end; padding: 28px; border-radius: 20px; background: var(--text); color: #fff; margin-bottom: 20px; position: relative; overflow: hidden; }
.hero::after { content: ''; position: absolute; right: -40px; top: -60px; width: 220px; height: 220px; border-radius: 50%; background: var(--primary); opacity: .9; }
.hero > * { position: relative; z-index: 1; }
.hero h1 { font-size: 30px; line-height: 1.15; max-width: 16ch; }
.hero .muted { color: rgba(255,255,255,.7); margin-top: 8px; }
.search { display: flex; align-items: center; gap: 10px; background: var(--surface); color: var(--text-muted); border-radius: var(--r12); padding: 0 14px; height: 50px; }
.search input { border: 0; outline: 0; flex: 1; font: inherit; color: var(--text); background: none; }
.chips { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; margin-bottom: 18px; }
.count { margin-bottom: 10px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; transition: opacity .15s; }
.pager { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 28px; }
@media (max-width: 760px) { .hero { grid-template-columns: 1fr; padding: 22px; } .hero h1 { font-size: 24px; } .hero::after { width: 120px; height: 120px; right: -48px; top: -48px; } }
@media (max-width: 520px) { .grid { grid-template-columns: 1fr 1fr; gap: 10px; } }
</style>

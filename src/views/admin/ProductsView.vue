<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { adminApi, catalogApi, type ProductInput } from '../../api'
import { ApiError, messageOf } from '../../api/client'
import type { Category, Paged, Product } from '../../api/types'
import ModalDialog from '../../components/ModalDialog.vue'
import ProductThumb from '../../components/ProductThumb.vue'
import { formatRupiah } from '../../utils/format'
import { toast } from '../../utils/toast'

const categories = ref<Category[]>([])
const result = ref<Paged<Product> | null>(null)
const page = ref(1)
const search = ref('')
const error = ref('')
const editing = ref<Product | 'new' | null>(null)
const removing = ref<Product | null>(null)
const busy = ref(false)
const fields = ref<Record<string, string>>({})
const form = reactive<ProductInput>({ name: '', description: '', price: 0, stock: 0, category_id: '' })
const stockDraft = reactive<Record<string, number>>({})

async function load() {
  try {
    result.value = await catalogApi.products({ page: page.value, limit: 15, search: search.value.trim() || undefined })
    for (const p of result.value.items) stockDraft[p.id] = p.stock
  } catch (e) {
    error.value = messageOf(e)
  }
}
let t: ReturnType<typeof setTimeout> | undefined
watch(search, () => { clearTimeout(t); t = setTimeout(() => { page.value = 1; load() }, 300) })
watch(page, load)
onMounted(async () => {
  load()
  categories.value = await catalogApi.categories().catch(() => [])
})

const categoryName = (id: string) => categories.value.find((c) => c.id === id)?.name ?? '–'

function open(p: Product | 'new') {
  fields.value = {}
  Object.assign(form, p === 'new'
    ? { name: '', description: '', price: 10000, stock: 10, category_id: categories.value[0]?.id ?? '' }
    : { name: p.name, description: p.description, price: p.price, stock: p.stock, category_id: p.category_id })
  editing.value = p
}

async function save() {
  const f: Record<string, string> = {}
  if (form.name.trim().length < 3) f.name = 'Nama minimal 3 karakter.'
  if (!(form.price > 0)) f.price = 'Harga harus lebih dari 0.'
  if (!(form.stock >= 0)) f.stock = 'Stok tidak boleh negatif.'
  if (!form.category_id) f.category_id = 'Pilih kategori.'
  fields.value = f
  if (Object.keys(f).length) return
  busy.value = true
  try {
    const input = { ...form, name: form.name.trim(), price: Math.round(form.price), stock: Math.round(form.stock) }
    if (editing.value === 'new') await adminApi.createProduct(input)
    else await adminApi.updateProduct(editing.value!.id, input)
    toast('Produk disimpan')
    editing.value = null
    await load()
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) fields.value = { name: 'Produk dengan nama ini sudah ada.' }
    else if (e instanceof ApiError && Object.keys(e.fields).length) fields.value = e.fields
    else toast(messageOf(e), 'error')
  } finally {
    busy.value = false
  }
}

async function saveStock(p: Product) {
  const v = Math.max(0, Math.round(stockDraft[p.id] ?? p.stock))
  if (v === p.stock) return
  try {
    const updated = await adminApi.setStock(p.id, v)
    Object.assign(p, updated)
    toast(`Stok ${p.name}: ${v}`)
  } catch (e) {
    stockDraft[p.id] = p.stock
    toast(messageOf(e), 'error')
  }
}

async function remove() {
  if (!removing.value) return
  busy.value = true
  try {
    await adminApi.deleteProduct(removing.value.id)
    toast('Produk dihapus')
    removing.value = null
    await load()
  } catch (e) {
    toast(messageOf(e), 'error')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="spread head">
    <h1>Produk</h1>
    <div class="row">
      <input v-model="search" class="input sm" type="search" placeholder="Cari produk" aria-label="Cari produk" />
      <button class="btn btn-primary" @click="open('new')">+ Produk baru</button>
    </div>
  </div>
  <p v-if="error" class="notice error">{{ error }}</p>
  <div v-else-if="!result" class="skeleton" style="height: 300px" />
  <div v-else class="card table-wrap">
    <table class="table">
      <thead><tr><th>Produk</th><th>Kategori</th><th class="num">Harga</th><th>Stok</th><th /></tr></thead>
      <tbody>
        <tr v-if="result.items.length === 0"><td colspan="5" class="muted empty">Belum ada produk.</td></tr>
        <tr v-for="p in result.items" :key="p.id">
          <td><div class="row"><ProductThumb :name="p.name" :size="36" :out="p.stock === 0" /><strong class="small">{{ p.name }}</strong></div></td>
          <td class="small">{{ categoryName(p.category_id) }}</td>
          <td class="num">{{ formatRupiah(p.price) }}</td>
          <td>
            <div class="row stock">
              <input v-model.number="stockDraft[p.id]" type="number" min="0" class="input xs" :aria-label="`Stok ${p.name}`" @keyup.enter="saveStock(p)" @blur="saveStock(p)" />
              <span v-if="p.stock === 0" class="badge tone-error">Habis</span>
              <span v-else-if="p.stock <= 5" class="badge tone-warning">Menipis</span>
            </div>
          </td>
          <td class="act"><button class="btn btn-ghost btn-sm" @click="open(p)">Ubah</button><button class="btn btn-ghost btn-sm del" @click="removing = p">Hapus</button></td>
        </tr>
      </tbody>
    </table>
  </div>
  <nav v-if="result && result.totalPages > 1" class="pager">
    <button class="btn btn-secondary btn-sm" :disabled="page <= 1" @click="page--">Sebelumnya</button>
    <span class="small muted">{{ page }} / {{ result.totalPages }}</span>
    <button class="btn btn-secondary btn-sm" :disabled="page >= result.totalPages" @click="page++">Berikutnya</button>
  </nav>

  <ModalDialog v-if="editing" :title="editing === 'new' ? 'Produk baru' : 'Ubah produk'" @close="editing = null">
    <form id="pform" class="stack" novalidate @submit.prevent="save">
      <label class="field" :class="{ invalid: fields.name }"><span>Nama</span><input v-model="form.name" class="input" /><small v-if="fields.name" class="field-error">{{ fields.name }}</small></label>
      <label class="field" :class="{ invalid: fields.category_id }"><span>Kategori</span>
        <select v-model="form.category_id" class="select"><option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option></select>
        <small v-if="fields.category_id" class="field-error">{{ fields.category_id }}</small></label>
      <div class="two">
        <label class="field" :class="{ invalid: fields.price }"><span>Harga (Rp)</span><input v-model.number="form.price" type="number" min="1" class="input" /><small v-if="fields.price" class="field-error">{{ fields.price }}</small></label>
        <label class="field" :class="{ invalid: fields.stock }"><span>Stok</span><input v-model.number="form.stock" type="number" min="0" class="input" /><small v-if="fields.stock" class="field-error">{{ fields.stock }}</small></label>
      </div>
      <label class="field"><span>Deskripsi</span><textarea v-model="form.description" class="textarea" rows="3" /></label>
    </form>
    <template #actions>
      <button class="btn btn-ghost" @click="editing = null">Batal</button>
      <button class="btn btn-primary" form="pform" :disabled="busy">{{ busy ? 'Menyimpan…' : 'Simpan' }}</button>
    </template>
  </ModalDialog>

  <ModalDialog v-if="removing" title="Hapus produk?" @close="removing = null">
    <p class="muted">“{{ removing.name }}” hilang dari katalog. Pesanan lama tetap menyimpan nama dan harganya.</p>
    <template #actions>
      <button class="btn btn-ghost" @click="removing = null">Batal</button>
      <button class="btn btn-primary" :disabled="busy" @click="remove">Hapus</button>
    </template>
  </ModalDialog>
</template>

<style scoped>
.head { margin-bottom: 16px; flex-wrap: wrap; }
.input.sm { height: 44px; width: 220px; }
.input.xs { height: 34px; width: 80px; padding: 0 10px; border-radius: var(--r8); }
.table-wrap { padding: 4px 8px; overflow-x: auto; }
.stock { gap: 8px; }
.act { text-align: right; white-space: nowrap; }
.del { color: var(--error); }
.empty { text-align: center; padding: 32px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.pager { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 18px; }
</style>

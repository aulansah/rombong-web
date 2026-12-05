<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { adminApi, catalogApi } from '../../api'
import { ApiError, messageOf } from '../../api/client'
import type { Category } from '../../api/types'
import { toast } from '../../utils/toast'

const list = ref<Category[] | null>(null)
const name = ref('')
const editId = ref('')
const editName = ref('')
const busy = ref(false)

const load = async () => { list.value = await catalogApi.categories() }
onMounted(() => load().catch((e) => toast(messageOf(e), 'error')))

async function run(fn: () => Promise<unknown>, done: string) {
  busy.value = true
  try {
    await fn()
    toast(done)
    await load()
    return true
  } catch (e) {
    toast(e instanceof ApiError && e.status === 409 ? 'Kategori masih dipakai produk atau namanya sudah ada.' : messageOf(e), 'error')
    return false
  } finally {
    busy.value = false
  }
}

async function add() {
  if (name.value.trim().length < 2) return
  if (await run(() => adminApi.createCategory(name.value.trim()), 'Kategori ditambahkan')) name.value = ''
}
async function rename(c: Category) {
  if (editName.value.trim().length < 2 || editName.value.trim() === c.name) { editId.value = ''; return }
  if (await run(() => adminApi.renameCategory(c.id, editName.value.trim()), 'Kategori diubah')) editId.value = ''
}
</script>

<template>
  <h1 class="title">Kategori</h1>
  <div class="card wrap stack">
    <form class="row" @submit.prevent="add">
      <input v-model="name" class="input grow" placeholder="Nama kategori baru" aria-label="Nama kategori baru" />
      <button class="btn btn-primary" :disabled="busy || name.trim().length < 2">Tambah</button>
    </form>
    <div v-if="!list" class="skeleton" style="height: 120px" />
    <ul v-else class="cats">
      <li v-for="c in list" :key="c.id" class="spread">
        <form v-if="editId === c.id" class="row grow" @submit.prevent="rename(c)">
          <input v-model="editName" class="input grow" autofocus :aria-label="`Nama baru untuk ${c.name}`" />
          <button class="btn btn-primary btn-sm" :disabled="busy">Simpan</button>
          <button type="button" class="btn btn-ghost btn-sm" @click="editId = ''">Batal</button>
        </form>
        <template v-else>
          <div><strong>{{ c.name }}</strong> <span class="small muted mono">/{{ c.slug }}</span></div>
          <div class="row">
            <button class="btn btn-ghost btn-sm" @click="editId = c.id; editName = c.name">Ubah nama</button>
            <button class="btn btn-ghost btn-sm del" :disabled="busy" @click="run(() => adminApi.deleteCategory(c.id), 'Kategori dihapus')">Hapus</button>
          </div>
        </template>
      </li>
    </ul>
    <p class="small muted">Kategori yang masih punya produk tidak bisa dihapus.</p>
  </div>
</template>

<style scoped>
.title { margin-bottom: 16px; }
.wrap { max-width: 640px; }
.cats { list-style: none; margin: 0; padding: 0; }
.cats li { padding: 10px 0; border-bottom: 1px solid var(--border); }
.cats li:last-child { border-bottom: 0; }
.del { color: var(--error); }
</style>

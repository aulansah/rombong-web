<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { addressApi } from '../../api'
import { ApiError, messageOf } from '../../api/client'
import type { Address, AddressInput } from '../../api/types'
import EmptyState from '../../components/EmptyState.vue'
import LeafletMap from '../../components/LeafletMap.vue'
import ModalDialog from '../../components/ModalDialog.vue'
import { validateAddress } from '../../utils/address'
import { DEPOK_CENTER, STORE_LOCATION } from '../../utils/store-location'
import { toast } from '../../utils/toast'

const route = useRoute()
const router = useRouter()
const returnTo = typeof route.query.kembali === 'string' ? (route.query.kembali === 'checkout' ? '/checkout' : route.query.kembali) : ''

const list = ref<Address[] | null>(null)
const error = ref('')
const editing = ref<string | 'new' | null>(null)
const removing = ref<Address | null>(null)
const busy = ref(false)
const fields = ref<Record<string, string>>({})
const blank = (): AddressInput => ({
  label: 'Rumah', recipient_name: '', phone: '', address_line: '', city: '', postal_code: '', notes: '',
  latitude: DEPOK_CENTER.lat, longitude: DEPOK_CENTER.lng, is_default: false,
})
const form = reactive<AddressInput>(blank())

const query = ref('')
const results = ref<{ display_name: string; lat: string; lon: string }[]>([])
const searching = ref(false)
const locating = ref(false)

async function load() {
  try {
    list.value = await addressApi.list()
  } catch (e) {
    error.value = messageOf(e)
  }
}
onMounted(async () => {
  await load()
  if (route.query.baru === '1' || list.value?.length === 0) open('new')
})

function open(target: Address | 'new') {
  fields.value = {}
  results.value = []
  query.value = ''
  if (target === 'new') {
    Object.assign(form, blank(), { is_default: (list.value?.length ?? 0) === 0 })
    editing.value = 'new'
  } else {
    const { id: _id, ...rest } = target
    Object.assign(form, rest)
    editing.value = target.id
  }
}

function move(lat: number, lng: number) {
  form.latitude = lat
  form.longitude = lng
}

async function search() {
  if (query.value.trim().length < 3) return
  searching.value = true
  try {
    // Nominatim: OpenStreetMap's free geocoder. Fine for a demo's light traffic.
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=id&q=${encodeURIComponent(query.value.trim())}`
    results.value = await (await fetch(url, { headers: { 'Accept-Language': 'id' } })).json()
    if (results.value.length === 0) toast('Lokasi tidak ditemukan. Coba nama jalan atau kelurahan.', 'error')
  } catch {
    toast('Pencarian lokasi gagal. Geser pin secara manual.', 'error')
  } finally {
    searching.value = false
  }
}

function pick(r: { display_name: string; lat: string; lon: string }) {
  move(Number(r.lat), Number(r.lon))
  if (!form.address_line) form.address_line = r.display_name.split(',').slice(0, 3).join(',').trim()
  results.value = []
}

function locate() {
  if (!navigator.geolocation) return toast('Browser tidak mendukung lokasi.', 'error')
  locating.value = true
  navigator.geolocation.getCurrentPosition(
    (p) => { move(p.coords.latitude, p.coords.longitude); locating.value = false },
    () => { toast('Izin lokasi ditolak. Geser pin secara manual.', 'error'); locating.value = false },
    { enableHighAccuracy: true, timeout: 10000 },
  )
}

async function save() {
  fields.value = validateAddress(form)
  if (Object.keys(fields.value).length) return
  busy.value = true
  try {
    const input = { ...form, phone: form.phone.replace(/\D/g, '') }
    if (editing.value === 'new') await addressApi.create(input)
    else await addressApi.update(editing.value!, input)
    editing.value = null
    toast('Alamat disimpan')
    await load()
    if (returnTo) router.push(returnTo)
  } catch (e) {
    if (e instanceof ApiError && Object.keys(e.fields).length) fields.value = e.fields
    else toast(messageOf(e), 'error')
  } finally {
    busy.value = false
  }
}

async function makeDefault(a: Address) {
  try {
    await addressApi.setDefault(a.id)
    await load()
  } catch (e) {
    toast(messageOf(e), 'error')
  }
}

async function remove() {
  if (!removing.value) return
  busy.value = true
  try {
    await addressApi.remove(removing.value.id)
    removing.value = null
    toast('Alamat dihapus')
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
    <h1>Alamat</h1>
    <div class="row">
      <RouterLink v-if="returnTo" :to="returnTo" class="btn btn-ghost btn-sm">Kembali ke checkout</RouterLink>
      <button v-if="!editing" class="btn btn-primary btn-sm" :disabled="(list?.length ?? 0) >= 10" @click="open('new')">+ Tambah alamat</button>
    </div>
  </div>
  <p v-if="error" class="notice error">{{ error }}</p>

  <section v-if="editing" class="card editor">
    <div class="stack">
      <h2>{{ editing === 'new' ? 'Alamat baru' : 'Ubah alamat' }}</h2>
      <form class="search-box" @submit.prevent="search">
        <input v-model="query" class="input" placeholder="Cari jalan, kelurahan, atau tempat" />
        <button class="btn btn-secondary" :disabled="searching">{{ searching ? 'Mencari…' : 'Cari' }}</button>
      </form>
      <ul v-if="results.length" class="results">
        <li v-for="r in results" :key="r.lat + r.lon"><button type="button" @click="pick(r)">{{ r.display_name }}</button></li>
      </ul>
      <LeafletMap :lat="form.latitude" :lng="form.longitude" picker :store="STORE_LOCATION" :height="300" @move="move" />
      <div class="spread small">
        <span class="muted">Klik peta atau geser pin ke titik rumahmu.</span>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="locating" @click="locate">{{ locating ? 'Mencari lokasi…' : 'Pakai lokasi saya' }}</button>
      </div>
    </div>

    <form class="stack" novalidate @submit.prevent="save">
      <div class="two">
        <label class="field" :class="{ invalid: fields.label }"><span>Label</span><input v-model="form.label" class="input" placeholder="Rumah, Kantor" /><small v-if="fields.label" class="field-error">{{ fields.label }}</small></label>
        <label class="field" :class="{ invalid: fields.phone }"><span>No. HP</span><input v-model="form.phone" class="input" inputmode="tel" placeholder="0812…" /><small v-if="fields.phone" class="field-error">{{ fields.phone }}</small></label>
      </div>
      <label class="field" :class="{ invalid: fields.recipient_name }"><span>Nama penerima</span><input v-model="form.recipient_name" class="input" autocomplete="name" /><small v-if="fields.recipient_name" class="field-error">{{ fields.recipient_name }}</small></label>
      <label class="field" :class="{ invalid: fields.address_line }"><span>Alamat lengkap</span><textarea v-model="form.address_line" class="textarea" rows="2" placeholder="Jalan, nomor rumah, RT/RW" /><small v-if="fields.address_line" class="field-error">{{ fields.address_line }}</small></label>
      <div class="two">
        <label class="field" :class="{ invalid: fields.city }"><span>Kota</span><input v-model="form.city" class="input" /><small v-if="fields.city" class="field-error">{{ fields.city }}</small></label>
        <label class="field" :class="{ invalid: fields.postal_code }"><span>Kode pos</span><input v-model="form.postal_code" class="input" inputmode="numeric" maxlength="5" /><small v-if="fields.postal_code" class="field-error">{{ fields.postal_code }}</small></label>
      </div>
      <label class="field"><span>Patokan (opsional)</span><input v-model="form.notes" class="input" placeholder="Pagar hijau, sebelah masjid" maxlength="200" /></label>
      <label class="row small"><input v-model="form.is_default" type="checkbox" /> Jadikan alamat utama</label>
      <p v-if="fields.latitude" class="notice error">{{ fields.latitude }}</p>
      <div class="row">
        <button class="btn btn-primary grow" :disabled="busy">{{ busy ? 'Menyimpan…' : 'Simpan alamat' }}</button>
        <button type="button" class="btn btn-ghost" @click="editing = null">Batal</button>
      </div>
    </form>
  </section>

  <div v-if="!list" class="skeleton" style="height: 160px" />
  <EmptyState v-else-if="list.length === 0 && !editing" title="Belum ada alamat" text="Tambahkan alamat supaya ongkir bisa dihitung." />
  <ul v-else class="addrs">
    <li v-for="a in list" :key="a.id" class="card addr">
      <div class="grow">
        <div class="row"><strong>{{ a.label }}</strong><span v-if="a.is_default" class="badge tone-primary">Utama</span></div>
        <p class="small">{{ a.recipient_name }} · {{ a.phone }}</p>
        <p class="small muted">{{ a.address_line }}, {{ a.city }} {{ a.postal_code }}<template v-if="a.notes"> ({{ a.notes }})</template></p>
      </div>
      <div class="row acts">
        <button v-if="!a.is_default" class="btn btn-ghost btn-sm" @click="makeDefault(a)">Jadikan utama</button>
        <button class="btn btn-secondary btn-sm" @click="open(a)">Ubah</button>
        <button class="btn btn-danger btn-sm" @click="removing = a">Hapus</button>
      </div>
    </li>
  </ul>

  <ModalDialog v-if="removing" title="Hapus alamat?" @close="removing = null">
    <p class="muted">“{{ removing.label }}” akan dihapus. Pesanan lama tetap menyimpan alamat pengirimannya.</p>
    <template #actions>
      <button class="btn btn-ghost" @click="removing = null">Batal</button>
      <button class="btn btn-primary" :disabled="busy" @click="remove">Hapus</button>
    </template>
  </ModalDialog>
</template>

<style scoped>
.head { margin-bottom: 18px; }
.editor { display: grid; grid-template-columns: 1.1fr 1fr; gap: 24px; margin-bottom: 20px; }
.search-box { display: flex; gap: 8px; }
.results { list-style: none; margin: 0; padding: 4px; border: 1px solid var(--border); border-radius: var(--r12); max-height: 180px; overflow: auto; }
.results button { width: 100%; text-align: left; background: none; border: 0; padding: 8px 10px; font: inherit; font-size: 13px; border-radius: var(--r8); cursor: pointer; }
.results button:hover { background: var(--surface-variant); }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
input[type='checkbox'] { accent-color: var(--primary); width: 16px; height: 16px; }
.addrs { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.addr { display: flex; gap: 16px; align-items: center; padding: 16px 20px; }
.acts { flex-shrink: 0; gap: 6px; }
@media (max-width: 860px) { .editor { grid-template-columns: 1fr; } .addr { flex-direction: column; align-items: flex-start; } }
</style>

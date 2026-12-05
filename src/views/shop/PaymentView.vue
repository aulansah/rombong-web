<script setup lang="ts">
import QRCode from 'qrcode'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { orderApi, paymentApi } from '../../api'
import { messageOf } from '../../api/client'
import type { Order, Payment, PaymentMethod } from '../../api/types'
import { formatRupiah, groupDigits, methodInfo, paymentMethods } from '../../utils/format'
import { paymentKeys } from '../../utils/idempotency'
import { toast } from '../../utils/toast'

const route = useRoute()
const router = useRouter()
const orderId = String(route.params.id)

const order = ref<Order | null>(null)
const payment = ref<Payment | null>(null)
const chosen = ref<PaymentMethod>('qris')
const qrSrc = ref('')
const loading = ref(true)
const busy = ref(false)
const error = ref('')
const now = ref(Date.now())
const tick = setInterval(() => (now.value = Date.now()), 1000)
onUnmounted(() => clearInterval(tick))

const info = computed(() => methodInfo(payment.value?.method))
const remaining = computed(() => {
  if (!payment.value) return ''
  const ms = new Date(payment.value.expires_at).getTime() - now.value
  if (ms <= 0) return 'Waktu bayar habis'
  const m = Math.floor(ms / 60000)
  const s = Math.floor((ms % 60000) / 1000)
  return `Bayar dalam ${m}:${String(s).padStart(2, '0')}`
})

onMounted(async () => {
  try {
    order.value = await orderApi.get(orderId)
    if (order.value.status === 'PENDING' && paymentKeys.has(orderId)) {
      // Same key, same payment: picks up where the buyer left off.
      await settle(await paymentApi.create(orderId, paymentKeys.keyFor(orderId)))
    }
  } catch (e) {
    error.value = messageOf(e)
  } finally {
    loading.value = false
  }
})

async function settle(p: Payment) {
  if (p.status === 'FAILED' || p.status === 'EXPIRED') {
    paymentKeys.clear(orderId)
    payment.value = null
    return
  }
  payment.value = p
  if (p.status === 'SUCCESS') {
    paymentKeys.clear(orderId)
    router.replace({ name: 'order', params: { id: orderId } })
  }
}

watch(
  () => payment.value?.payment_code,
  async (code) => {
    qrSrc.value = code && info.value?.qr ? await QRCode.toDataURL(code, { margin: 1, width: 240, color: { dark: '#1F1A17', light: '#FFFFFF' } }) : ''
  },
)

async function start() {
  busy.value = true
  error.value = ''
  try {
    await settle(await paymentApi.create(orderId, paymentKeys.keyFor(orderId), chosen.value))
  } catch (e) {
    error.value = messageOf(e)
  } finally {
    busy.value = false
  }
}

async function paid() {
  if (!payment.value) return
  busy.value = true
  try {
    await settle(await paymentApi.simulateSuccess(payment.value.id))
    toast('Pembayaran diterima')
  } catch (e) {
    error.value = messageOf(e)
  } finally {
    busy.value = false
  }
}

async function changeMethod() {
  if (!payment.value) return
  busy.value = true
  try {
    await paymentApi.simulateFailure(payment.value.id)
    paymentKeys.clear(orderId)
    payment.value = null
  } catch (e) {
    error.value = messageOf(e)
  } finally {
    busy.value = false
  }
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast('Nomor disalin')
  } catch {
    toast('Tidak bisa menyalin otomatis. Salin manual ya.', 'error')
  }
}
</script>

<template>
  <div class="pay">
    <RouterLink :to="`/pesanan/${orderId}`" class="small muted back">← Detail pesanan</RouterLink>
    <div v-if="loading" class="skeleton" style="height: 360px" />
    <p v-else-if="error && !order" class="notice error">{{ error }}</p>

    <template v-else-if="order">
      <div class="head card">
        <div><p class="small muted">Total bayar · {{ order.order_number }}</p><p class="amount">{{ formatRupiah(order.total_amount) }}</p></div>
        <span v-if="payment" class="badge tone-warning">{{ remaining }}</span>
      </div>

      <div v-if="order.status !== 'PENDING'" class="notice info">
        Pesanan ini sudah tidak menunggu pembayaran. <RouterLink :to="`/pesanan/${orderId}`">Lihat status</RouterLink>
      </div>

      <section v-else-if="!payment" class="card stack">
        <h2>Pilih metode pembayaran</h2>
        <label v-for="m in paymentMethods" :key="m.id" class="method" :class="{ on: chosen === m.id }">
          <input v-model="chosen" type="radio" name="method" :value="m.id" />
          <div class="grow"><strong>{{ m.label }}</strong><p class="small muted">{{ m.hint }}</p></div>
          <span class="badge tone-muted">{{ m.qr ? 'QR' : 'VA' }}</span>
        </label>
        <p v-if="error" class="notice error">{{ error }}</p>
        <button class="btn btn-primary btn-lg btn-block" :disabled="busy" @click="start">{{ busy ? 'Menyiapkan…' : 'Bayar dengan ' + methodInfo(chosen)?.label }}</button>
      </section>

      <section v-else class="card stack">
        <template v-if="payment.provider === 'midtrans' && payment.redirect_url">
          <h2>Lanjut ke Midtrans</h2>
          <p class="muted">Pilih metode dan selesaikan pembayaran di halaman Midtrans (sandbox).</p>
          <a :href="payment.redirect_url" target="_blank" rel="noopener" class="btn btn-primary btn-lg btn-block">Buka halaman pembayaran</a>
        </template>
        <template v-else-if="info?.qr">
          <h2>Scan untuk bayar · {{ info.label }}</h2>
          <img v-if="qrSrc" :src="qrSrc" alt="Kode QR pembayaran" class="qr" width="240" height="240" />
          <p class="small muted center">{{ info.hint }}. Nominal sudah terisi otomatis.</p>
        </template>
        <template v-else-if="info && payment.payment_code">
          <h2>{{ info.label }}</h2>
          <p class="small muted">Nomor virtual account</p>
          <div class="va">
            <span class="mono">{{ groupDigits(payment.payment_code) }}</span>
            <button class="btn btn-secondary btn-sm" @click="copy(payment.payment_code)">Salin</button>
          </div>
          <ol class="steps small">
            <li>Buka {{ info.hint.replace('Transfer lewat ', '') }}.</li>
            <li>Pilih menu transfer ke virtual account.</li>
            <li>Masukkan nomor di atas, pastikan nominal {{ formatRupiah(payment.amount) }}.</li>
          </ol>
        </template>

        <div class="notice info">Mode simulasi: tidak ada uang yang berpindah. Tekan tombol di bawah untuk pura-pura sudah bayar.</div>
        <p v-if="error" class="notice error">{{ error }}</p>
        <button class="btn btn-primary btn-lg btn-block" :disabled="busy || payment.provider === 'midtrans'" @click="paid">Saya sudah bayar</button>
        <button class="btn btn-ghost btn-block" :disabled="busy" @click="changeMethod">Ganti metode pembayaran</button>
      </section>
    </template>
  </div>
</template>

<style scoped>
.pay { max-width: 560px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }
.back { text-decoration: none; }
.head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.amount { font-size: 28px; font-weight: 800; }
.method { display: flex; gap: 12px; align-items: center; padding: 12px 14px; border: 1px solid var(--border); border-radius: var(--r12); cursor: pointer; }
.method.on { border: 1.5px solid var(--primary); background: #fffaf6; }
.method input { accent-color: var(--primary); }
.qr { align-self: center; border: 1px solid var(--border); border-radius: var(--r12); padding: 8px; background: #fff; }
.center { text-align: center; }
.va { display: flex; align-items: center; justify-content: space-between; gap: 12px; background: var(--surface-variant); border-radius: var(--r12); padding: 14px 16px; }
.va .mono { font-size: 22px; font-weight: 700; letter-spacing: 1px; }
.steps { margin: 0; padding-left: 18px; color: var(--text-muted); display: flex; flex-direction: column; gap: 4px; }
</style>

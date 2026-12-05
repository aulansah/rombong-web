<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { adminApi } from '../../api'
import { messageOf } from '../../api/client'
import type { Dashboard, OrderStatus } from '../../api/types'
import { formatDay, formatRupiah, statusLabel } from '../../utils/format'

const data = ref<Dashboard | null>(null)
const error = ref('')
const hover = ref<number | null>(null)

onMounted(async () => {
  try {
    data.value = await adminApi.dashboard()
  } catch (e) {
    error.value = messageOf(e)
  }
})

const todo = computed(() => (data.value?.orders_by_status.PAID ?? 0) + (data.value?.orders_by_status.PROCESSING ?? 0))
const peak = computed(() => Math.max(1, ...(data.value?.last_7_days.map((d) => d.revenue) ?? [1])))
const week = computed(() => data.value?.last_7_days.reduce((s, d) => s + d.revenue, 0) ?? 0)
const order: OrderStatus[] = ['PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'COMPLETED', 'CANCELLED']
const compact = (v: number) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1).replace('.0', '')} jt` : v >= 1000 ? `${Math.round(v / 1000)} rb` : String(v))
</script>

<template>
  <h1 class="title">Ringkasan</h1>
  <p v-if="error" class="notice error">{{ error }}</p>
  <div v-else-if="!data" class="skeleton" style="height: 420px" />
  <template v-else>
    <div class="kpis">
      <div class="card kpi"><span class="small muted">Pendapatan hari ini</span><strong>{{ formatRupiah(data.revenue_today) }}</strong><span class="small muted">{{ data.paid_today }} pembayaran masuk</span></div>
      <RouterLink to="/admin/pesanan?status=PAID" class="card kpi todo"><span class="small">Perlu diproses</span><strong>{{ todo }}</strong><span class="small">pesanan dibayar & diproses</span></RouterLink>
      <div class="card kpi"><span class="small muted">7 hari terakhir</span><strong>{{ formatRupiah(week) }}</strong><span class="small muted">{{ data.last_7_days.reduce((s, d) => s + d.orders, 0) }} pesanan dibayar</span></div>
      <div class="card kpi"><span class="small muted">Pelanggan</span><strong>{{ data.customers }}</strong><span class="small muted">akun terdaftar</span></div>
    </div>

    <div class="cols">
      <section class="card stack">
        <div class="spread"><h2>Pendapatan harian</h2><span class="small muted">{{ hover !== null ? `${formatDay(data.last_7_days[hover]!.date)}: ${formatRupiah(data.last_7_days[hover]!.revenue)} · ${data.last_7_days[hover]!.orders} pesanan` : 'Arahkan ke batang untuk detail' }}</span></div>
        <div class="chart" role="img" :aria-label="`Pendapatan 7 hari, total ${formatRupiah(week)}`">
          <div v-for="(d, i) in data.last_7_days" :key="d.date" class="col" @mouseenter="hover = i" @mouseleave="hover = null" @focus="hover = i" @blur="hover = null" tabindex="0">
            <span class="val small">{{ d.revenue ? compact(d.revenue) : '' }}</span>
            <div class="bar" :class="{ today: i === data.last_7_days.length - 1 }" :style="{ height: `${Math.max(2, (d.revenue / peak) * 100)}%` }" />
            <span class="small muted">{{ formatDay(d.date) }}</span>
          </div>
        </div>
      </section>

      <div class="stack">
        <section class="card stack">
          <h2>Status pesanan</h2>
          <RouterLink v-for="s in order" :key="s" :to="`/admin/pesanan?status=${s}`" class="spread line">
            <span class="small">{{ statusLabel[s] }}</span><strong>{{ data.orders_by_status[s] ?? 0 }}</strong>
          </RouterLink>
        </section>
        <section class="card stack">
          <div class="spread"><h2>Stok menipis</h2><RouterLink to="/admin/produk" class="small">Kelola</RouterLink></div>
          <p v-if="data.low_stock.length === 0" class="small muted">Semua stok aman (lebih dari 5).</p>
          <div v-for="p in data.low_stock" :key="p.id" class="spread">
            <span class="small">{{ p.name }}</span>
            <span class="badge" :class="p.stock === 0 ? 'tone-error' : 'tone-warning'">{{ p.stock === 0 ? 'Habis' : `Sisa ${p.stock}` }}</span>
          </div>
        </section>
      </div>
    </div>
  </template>
</template>

<style scoped>
.title { margin-bottom: 18px; }
.kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 16px; }
.kpi { display: flex; flex-direction: column; gap: 4px; text-decoration: none; }
.kpi strong { font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
.kpi.todo { background: var(--primary); border-color: var(--primary); color: #fff; }
.kpi.todo:hover { background: var(--primary-pressed); }
.cols { display: grid; grid-template-columns: 1.6fr 1fr; gap: 16px; align-items: start; }
.chart { display: grid; grid-template-columns: repeat(7, 1fr); gap: 10px; height: 260px; align-items: end; padding-top: 8px; }
.col { height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 6px; outline: none; cursor: default; }
.bar { width: 100%; max-width: 44px; background: var(--primary-container); border-radius: 6px 6px 2px 2px; transition: background .15s; }
.bar.today { background: var(--primary); }
.col:hover .bar, .col:focus .bar { background: var(--primary-pressed); }
.val { color: var(--text-muted); font-variant-numeric: tabular-nums; min-height: 18px; }
.line { text-decoration: none; padding: 4px 0; border-bottom: 1px dashed var(--border); }
.line:last-child { border-bottom: 0; }
.line:hover { color: var(--primary); }
@media (max-width: 1100px) { .kpis { grid-template-columns: repeat(2, 1fr); } .cols { grid-template-columns: 1fr; } }
</style>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import BrandMark from '../components/BrandMark.vue'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const router = useRouter()
const links = [
  { to: '/admin', label: 'Ringkasan', exact: true },
  { to: '/admin/pesanan', label: 'Pesanan' },
  { to: '/admin/produk', label: 'Produk' },
  { to: '/admin/kategori', label: 'Kategori' },
]

async function logout() {
  await auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="shell">
    <aside class="side">
      <RouterLink to="/admin" class="logo"><BrandMark light /></RouterLink>
      <p class="tag">Panel admin</p>
      <nav>
        <RouterLink v-for="l in links" :key="l.to" :to="l.to" :exact-active-class="l.exact ? 'on' : undefined" :active-class="l.exact ? '' : 'on'">
          {{ l.label }}
        </RouterLink>
      </nav>
      <div class="me">
        <strong>{{ auth.user?.name }}</strong>
        <span>{{ auth.user?.email }}</span>
        <RouterLink to="/">Lihat toko</RouterLink>
        <button @click="logout">Keluar</button>
      </div>
    </aside>
    <main class="content"><RouterView /></main>
  </div>
</template>

<style scoped>
.shell { display: grid; grid-template-columns: 232px 1fr; min-height: 100vh; }
.side { background: var(--text); color: #fff; padding: 22px 14px; display: flex; flex-direction: column; gap: 6px; position: sticky; top: 0; height: 100vh; }
.logo { text-decoration: none; padding: 0 8px; }
.tag { font-size: 12px; color: rgba(255,255,255,.55); padding: 2px 8px 16px; }
nav { display: flex; flex-direction: column; gap: 2px; }
nav a { padding: 10px 12px; border-radius: var(--r8); text-decoration: none; color: rgba(255,255,255,.78); font-weight: 600; font-size: 14px; }
nav a:hover { background: rgba(255,255,255,.07); color: #fff; }
nav a.on { background: var(--primary); color: #fff; }
.me { margin-top: auto; display: flex; flex-direction: column; gap: 4px; padding: 12px 8px 0; border-top: 1px solid rgba(255,255,255,.12); font-size: 13px; }
.me span { color: rgba(255,255,255,.55); word-break: break-all; }
.me a, .me button { color: rgba(255,255,255,.8); background: none; border: 0; padding: 4px 0; font: inherit; text-align: left; cursor: pointer; text-decoration: none; }
.me a:hover, .me button:hover { color: #fff; }
.content { padding: 28px 32px 48px; min-width: 0; }
@media (max-width: 860px) {
  .shell { grid-template-columns: 1fr; }
  .side { position: static; height: auto; flex-direction: row; flex-wrap: wrap; align-items: center; }
  .tag, .me span, .me strong { display: none; }
  nav { flex-direction: row; flex-wrap: wrap; }
  .me { margin: 0 0 0 auto; border: 0; padding: 0; flex-direction: row; gap: 12px; }
  .content { padding: 20px 16px 40px; }
}
</style>

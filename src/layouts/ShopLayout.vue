<script setup lang="ts">
import { watch } from 'vue'
import { useRouter } from 'vue-router'
import BrandMark from '../components/BrandMark.vue'
import { useAuthStore } from '../stores/auth'
import { useCartStore } from '../stores/cart'

const auth = useAuthStore()
const cart = useCartStore()
const router = useRouter()

watch(
  () => auth.signedIn,
  (signedIn) => {
    if (signedIn && !auth.isAdmin) cart.load().catch(() => {})
    else cart.reset()
  },
  { immediate: true },
)

async function logout() {
  await auth.logout()
  router.push({ name: 'catalog' })
}
</script>

<template>
  <header class="top">
    <div class="wrap bar">
      <RouterLink to="/" aria-label="Rombong, ke beranda"><BrandMark /></RouterLink>
      <nav class="nav">
        <template v-if="auth.signedIn">
          <RouterLink v-if="auth.isAdmin" class="btn btn-secondary btn-sm" to="/admin">Panel admin</RouterLink>
          <template v-else>
            <RouterLink class="link" to="/pesanan">Pesanan</RouterLink>
            <RouterLink class="link" to="/alamat">Alamat</RouterLink>
            <RouterLink class="cart" to="/keranjang" :aria-label="`Keranjang, ${cart.count} barang`">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 10.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6" /><circle cx="9" cy="19" r="1.5" /><circle cx="17" cy="19" r="1.5" /></svg>
              <span v-if="cart.count" class="count">{{ cart.count }}</span>
            </RouterLink>
          </template>
          <span class="who small muted">{{ auth.user?.name }}</span>
          <button class="btn btn-ghost btn-sm" @click="logout">Keluar</button>
        </template>
        <template v-else>
          <RouterLink class="btn btn-ghost btn-sm" to="/masuk">Masuk</RouterLink>
          <RouterLink class="btn btn-primary btn-sm" to="/daftar">Daftar</RouterLink>
        </template>
      </nav>
    </div>
  </header>
  <main class="wrap page">
    <RouterView />
  </main>
  <footer class="wrap foot small muted">Rombong · proyek portofolio. Pembayaran di sini simulasi, tidak ada uang yang berpindah.</footer>
</template>

<style scoped>
.wrap { max-width: 1120px; margin: 0 auto; padding: 0 20px; }
.top { background: var(--surface); border-bottom: 1px solid var(--border); position: sticky; top: 0; z-index: 1000; }
.bar { height: 64px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.bar > a { text-decoration: none; }
.nav { display: flex; align-items: center; gap: 6px; }
.link { padding: 8px 12px; border-radius: var(--r8); text-decoration: none; font-weight: 600; font-size: 14px; }
.link:hover, .link.router-link-active { background: var(--surface-variant); }
.cart { position: relative; display: grid; place-items: center; width: 40px; height: 40px; border-radius: var(--r8); color: var(--text); }
.cart:hover { background: var(--surface-variant); }
.count { position: absolute; top: 2px; right: 0; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; background: var(--primary); color: #fff; font-size: 11px; font-weight: 700; display: grid; place-items: center; }
.who { margin: 0 4px 0 10px; }
.page { padding-top: 28px; padding-bottom: 48px; min-height: calc(100vh - 140px); }
.foot { padding-bottom: 28px; }
@media (max-width: 640px) { .who { display: none; } .link { padding: 8px; } }
</style>

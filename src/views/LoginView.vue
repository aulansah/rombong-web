<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { messageOf } from '../api/client'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const form = reactive({ email: '', password: '' })
const error = ref('')
const busy = ref(false)

async function submit() {
  error.value = ''
  busy.value = true
  try {
    const user = await auth.login(form.email.trim(), form.password)
    const next = typeof route.query.next === 'string' ? route.query.next : null
    router.replace(next ?? (user.role === 'admin' ? '/admin' : '/'))
  } catch (e) {
    error.value = messageOf(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="auth card">
    <h1>Masuk</h1>
    <p class="muted">Pakai akun yang sama dengan aplikasi Rombong di HP.</p>
    <form class="stack" @submit.prevent="submit">
      <label class="field"><span>Email</span><input v-model="form.email" class="input" type="email" autocomplete="email" required /></label>
      <label class="field"><span>Password</span><input v-model="form.password" class="input" type="password" autocomplete="current-password" required /></label>
      <p v-if="error" class="notice error" role="alert">{{ error }}</p>
      <button class="btn btn-primary btn-lg btn-block" :disabled="busy">{{ busy ? 'Masuk…' : 'Masuk' }}</button>
    </form>
    <p class="small muted">Belum punya akun? <RouterLink to="/daftar">Daftar</RouterLink></p>
    <p class="small muted demo">Coba sebagai admin: admin@example.com / Admin12345</p>
  </section>
</template>

<style scoped>
.auth { max-width: 420px; margin: 24px auto; display: flex; flex-direction: column; gap: 16px; padding: 28px; }
.demo { background: var(--surface-variant); padding: 8px 12px; border-radius: var(--r8); }
</style>

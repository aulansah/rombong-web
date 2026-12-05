<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError, messageOf } from '../api/client'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const router = useRouter()
const form = reactive({ name: '', email: '', password: '' })
const fields = ref<Record<string, string>>({})
const error = ref('')
const busy = ref(false)

function localCheck(): boolean {
  const f: Record<string, string> = {}
  if (form.name.trim().length < 2) f.name = 'Nama minimal 2 huruf.'
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) f.email = 'Format email belum benar.'
  if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password))
    f.password = 'Minimal 8 karakter, berisi huruf dan angka.'
  fields.value = f
  return Object.keys(f).length === 0
}

async function submit() {
  error.value = ''
  if (!localCheck()) return
  busy.value = true
  try {
    await auth.register(form.name.trim(), form.email.trim(), form.password)
    router.replace('/')
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) fields.value = { email: 'Email ini sudah terdaftar.' }
    else if (e instanceof ApiError && Object.keys(e.fields).length) fields.value = e.fields
    else error.value = messageOf(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="auth card">
    <h1>Buat akun</h1>
    <form class="stack" novalidate @submit.prevent="submit">
      <label class="field" :class="{ invalid: fields.name }"><span>Nama</span><input v-model="form.name" class="input" autocomplete="name" />
        <small v-if="fields.name" class="field-error">{{ fields.name }}</small></label>
      <label class="field" :class="{ invalid: fields.email }"><span>Email</span><input v-model="form.email" class="input" type="email" autocomplete="email" />
        <small v-if="fields.email" class="field-error">{{ fields.email }}</small></label>
      <label class="field" :class="{ invalid: fields.password }"><span>Password</span><input v-model="form.password" class="input" type="password" autocomplete="new-password" />
        <small v-if="fields.password" class="field-error">{{ fields.password }}</small></label>
      <p v-if="error" class="notice error" role="alert">{{ error }}</p>
      <button class="btn btn-primary btn-lg btn-block" :disabled="busy">{{ busy ? 'Membuat akun…' : 'Daftar' }}</button>
    </form>
    <p class="small muted">Sudah punya akun? <RouterLink to="/masuk">Masuk</RouterLink></p>
  </section>
</template>

<style scoped>
.auth { max-width: 420px; margin: 24px auto; display: flex; flex-direction: column; gap: 16px; padding: 28px; }
</style>

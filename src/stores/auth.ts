import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { authApi, onSessionExpired, tokenStore } from '../api'
import type { User } from '../api/types'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const ready = ref(false)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const signedIn = computed(() => user.value !== null)

  /** Restores the session from stored tokens on first load. */
  async function restore() {
    if (ready.value) return
    try {
      if (tokenStore.get()) user.value = await authApi.me()
    } catch {
      tokenStore.set(null)
      user.value = null
    } finally {
      ready.value = true
    }
  }

  async function login(email: string, password: string) {
    const res = await authApi.login(email, password)
    tokenStore.set(res.tokens)
    user.value = res.user
    return res.user
  }

  async function register(name: string, email: string, password: string) {
    await authApi.register(name, email, password)
    return login(email, password)
  }

  async function logout() {
    const refresh = tokenStore.get()?.refresh_token
    try {
      if (refresh) await authApi.logout(refresh)
    } catch {
      // Logging out locally is what matters.
    }
    tokenStore.set(null)
    user.value = null
  }

  onSessionExpired(() => {
    tokenStore.set(null)
    user.value = null
  })

  return { user, ready, isAdmin, signedIn, restore, login, register, logout }
})

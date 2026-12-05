import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { cartApi } from '../api'
import type { Cart } from '../api/types'

export const useCartStore = defineStore('cart', () => {
  const cart = ref<Cart | null>(null)
  const count = computed(() => cart.value?.total_items ?? 0)

  async function load() {
    cart.value = await cartApi.get()
  }
  async function add(productId: string, quantity: number) {
    cart.value = await cartApi.add(productId, quantity)
  }
  async function update(itemId: string, quantity: number) {
    cart.value = await cartApi.update(itemId, quantity)
  }
  async function remove(itemId: string) {
    cart.value = await cartApi.remove(itemId)
  }
  function reset() {
    cart.value = null
  }

  return { cart, count, load, add, update, remove, reset }
})

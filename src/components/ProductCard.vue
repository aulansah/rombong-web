<script setup lang="ts">
import type { Product } from '../api/types'
import { formatRupiah } from '../utils/format'
import ProductThumb from './ProductThumb.vue'
defineProps<{ product: Product; category?: string }>()
</script>

<template>
  <RouterLink :to="`/produk/${product.id}`" class="pcard">
    <div class="img"><ProductThumb :name="product.name" :size="72" :out="product.stock === 0" /></div>
    <div class="body">
      <span v-if="category" class="small muted">{{ category }}</span>
      <strong class="name">{{ product.name }}</strong>
      <span class="price">{{ formatRupiah(product.price) }}</span>
      <span v-if="product.stock === 0" class="badge tone-error">Stok habis</span>
      <span v-else-if="product.stock <= 5" class="badge tone-warning">Sisa {{ product.stock }}</span>
    </div>
  </RouterLink>
</template>

<style scoped>
.pcard { display: flex; flex-direction: column; background: var(--surface); border: 1px solid var(--border); border-radius: var(--r16); overflow: hidden; text-decoration: none; transition: border-color .15s; }
.pcard:hover { border-color: var(--primary); }
.img { aspect-ratio: 4 / 3; display: grid; place-items: center; background: var(--primary-container); }
.img :deep(.thumb.out) { background: transparent; }
.pcard:has(.thumb.out) .img { background: var(--surface-variant); }
.body { padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 3px; align-items: flex-start; }
.name { font-size: 14px; font-weight: 600; line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 38px; }
.price { font-weight: 800; font-size: 16px; }
.badge { margin-top: 4px; }
</style>

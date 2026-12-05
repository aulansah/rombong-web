import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from './stores/auth'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('./layouts/ShopLayout.vue'),
    children: [
      { path: '', name: 'catalog', component: () => import('./views/shop/CatalogView.vue') },
      { path: 'produk/:id', name: 'product', component: () => import('./views/shop/ProductView.vue') },
      { path: 'keranjang', name: 'cart', component: () => import('./views/shop/CartView.vue'), meta: { auth: true } },
      { path: 'checkout', name: 'checkout', component: () => import('./views/shop/CheckoutView.vue'), meta: { auth: true } },
      { path: 'pesanan', name: 'orders', component: () => import('./views/shop/OrdersView.vue'), meta: { auth: true } },
      { path: 'pesanan/:id', name: 'order', component: () => import('./views/shop/OrderDetailView.vue'), meta: { auth: true } },
      { path: 'pesanan/:id/bayar', name: 'pay', component: () => import('./views/shop/PaymentView.vue'), meta: { auth: true } },
      { path: 'alamat', name: 'addresses', component: () => import('./views/shop/AddressesView.vue'), meta: { auth: true } },
      { path: 'masuk', name: 'login', component: () => import('./views/LoginView.vue'), meta: { guest: true } },
      { path: 'daftar', name: 'register', component: () => import('./views/RegisterView.vue'), meta: { guest: true } },
    ],
  },
  {
    path: '/admin',
    component: () => import('./layouts/AdminLayout.vue'),
    meta: { auth: true, admin: true },
    children: [
      { path: '', name: 'admin', component: () => import('./views/admin/DashboardView.vue') },
      { path: 'pesanan', name: 'admin-orders', component: () => import('./views/admin/OrdersView.vue') },
      { path: 'pesanan/:id', name: 'admin-order', component: () => import('./views/shop/OrderDetailView.vue'), props: { admin: true } },
      { path: 'produk', name: 'admin-products', component: () => import('./views/admin/ProductsView.vue') },
      { path: 'kategori', name: 'admin-categories', component: () => import('./views/admin/CategoriesView.vue') },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.restore()
  if (to.meta.auth && !auth.signedIn) return { name: 'login', query: { next: to.fullPath } }
  if (to.meta.admin && !auth.isAdmin) return { name: 'catalog' }
  if (to.meta.guest && auth.signedIn) return auth.isAdmin ? { name: 'admin' } : { name: 'catalog' }
})

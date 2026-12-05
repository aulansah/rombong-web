import { API_BASE_URL, ApiClient, localTokenStore } from './client'
import type {
  Address,
  AddressInput,
  Cart,
  Category,
  Dashboard,
  Order,
  OrderStatus,
  Paged,
  Payment,
  PaymentMethod,
  Product,
  ShippingQuote,
  Tokens,
  User,
} from './types'

/** Called when the refresh token is no longer valid; the auth store sets it. */
let sessionExpired = () => {}
export function onSessionExpired(fn: () => void) {
  sessionExpired = fn
}

export const tokenStore = localTokenStore
export const http = new ApiClient(API_BASE_URL, tokenStore, () => sessionExpired())

function paged<T>(res: { data: T[]; meta?: { page: number; total_pages: number; total_items: number } }): Paged<T> {
  return {
    items: res.data ?? [],
    page: res.meta?.page ?? 1,
    totalPages: res.meta?.total_pages ?? 1,
    totalItems: res.meta?.total_items ?? res.data?.length ?? 0,
  }
}

export const authApi = {
  async login(email: string, password: string) {
    return (await http.request<{ user: User; tokens: Tokens }>('/auth/login', { method: 'POST', body: { email, password }, auth: false })).data
  },
  async register(name: string, email: string, password: string) {
    return (await http.request<User>('/auth/register', { method: 'POST', body: { name, email, password }, auth: false })).data
  },
  async logout(refreshToken: string) {
    await http.post('/auth/logout', { refresh_token: refreshToken })
  },
  async me() {
    return (await http.get<User>('/users/me')).data
  },
}

export interface ProductQuery {
  page?: number
  limit?: number
  search?: string
  category_id?: string
  sort?: string
  order?: string
}

export const catalogApi = {
  async products(q: ProductQuery = {}) {
    return paged(await http.get<Product[]>('/products', { ...q }))
  },
  async product(id: string) {
    return (await http.get<Product>(`/products/${id}`)).data
  },
  async categories() {
    return (await http.get<Category[]>('/categories')).data
  },
}

export const cartApi = {
  async get() {
    return (await http.get<Cart>('/cart')).data
  },
  async add(productId: string, quantity: number) {
    return (await http.post<Cart>('/cart/items', { product_id: productId, quantity })).data
  },
  async update(itemId: string, quantity: number) {
    return (await http.put<Cart>(`/cart/items/${itemId}`, { quantity })).data
  },
  async remove(itemId: string) {
    return (await http.delete<Cart>(`/cart/items/${itemId}`)).data
  },
}

export const orderApi = {
  /** Cart checkout, or "Beli sekarang" when items are given. */
  async place(opts: { addressId?: string; items?: { product_id: string; quantity: number }[] }) {
    const body: Record<string, unknown> = {}
    if (opts.addressId) body.address_id = opts.addressId
    if (opts.items) body.items = opts.items
    return (await http.post<Order>('/orders', body)).data
  },
  async list(page = 1, limit = 20, status?: OrderStatus) {
    return paged(await http.get<Order[]>('/orders', { page, limit, status }))
  },
  async get(id: string) {
    return (await http.get<Order>(`/orders/${id}`)).data
  },
  async cancel(id: string) {
    return (await http.post<Order>(`/orders/${id}/cancel`)).data
  },
  async complete(id: string) {
    return (await http.post<Order>(`/orders/${id}/complete`)).data
  },
}

export const paymentApi = {
  async create(orderId: string, idempotencyKey: string, method?: PaymentMethod) {
    const body: Record<string, unknown> = { order_id: orderId }
    if (method) body.method = method
    return (await http.post<Payment>('/payments', body, { 'Idempotency-Key': idempotencyKey })).data
  },
  async get(id: string) {
    return (await http.get<Payment>(`/payments/${id}`)).data
  },
  async simulateSuccess(id: string) {
    return (await http.post<Payment>(`/payments/${id}/simulate-success`)).data
  },
  async simulateFailure(id: string) {
    return (await http.post<Payment>(`/payments/${id}/simulate-failure`)).data
  },
}

export const addressApi = {
  async list() {
    return (await http.get<Address[]>('/addresses')).data
  },
  async create(input: AddressInput) {
    return (await http.post<Address>('/addresses', input)).data
  },
  async update(id: string, input: AddressInput) {
    return (await http.put<Address>(`/addresses/${id}`, input)).data
  },
  async remove(id: string) {
    await http.delete(`/addresses/${id}`)
  },
  async setDefault(id: string) {
    return (await http.post<Address>(`/addresses/${id}/default`)).data
  },
  async quote(id: string) {
    return (await http.get<ShippingQuote>(`/addresses/${id}/shipping`)).data
  },
}

export interface ProductInput {
  name: string
  description: string
  price: number
  stock: number
  category_id: string
}

export const adminApi = {
  async dashboard() {
    return (await http.get<Dashboard>('/admin/dashboard')).data
  },
  async setOrderStatus(id: string, status: 'PROCESSING' | 'SHIPPED' | 'CANCELLED', trackingNumber?: string) {
    const body: Record<string, unknown> = { status }
    if (trackingNumber) body.tracking_number = trackingNumber
    return (await http.patch<Order>(`/orders/${id}/status`, body)).data
  },
  async createProduct(input: ProductInput) {
    return (await http.post<Product>('/products', input)).data
  },
  async updateProduct(id: string, input: ProductInput) {
    return (await http.put<Product>(`/products/${id}`, input)).data
  },
  async setStock(id: string, stock: number) {
    return (await http.patch<Product>(`/products/${id}/stock`, { stock })).data
  },
  async deleteProduct(id: string) {
    await http.delete(`/products/${id}`)
  },
  async createCategory(name: string) {
    return (await http.post<Category>('/categories', { name })).data
  },
  async renameCategory(id: string, name: string) {
    return (await http.put<Category>(`/categories/${id}`, { name })).data
  },
  async deleteCategory(id: string) {
    await http.delete(`/categories/${id}`)
  },
}

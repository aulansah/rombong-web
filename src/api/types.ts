// Shapes of the rombong-api JSON responses (see rombong-api/docs/openapi.yaml).

export type Role = 'admin' | 'customer'

export interface User {
  id: string
  name: string
  email: string
  role: Role
  created_at: string
}

export interface Tokens {
  access_token: string
  refresh_token: string
  expires_in: number
}

export interface Category {
  id: string
  name: string
  slug: string
}

export interface Product {
  id: string
  category_id: string
  name: string
  slug: string
  description: string
  price: number
  stock: number
  created_at: string
  updated_at: string
}

export interface CartItem {
  id: string
  product_id: string
  product_name: string
  product_slug: string
  unit_price: number
  quantity: number
  subtotal: number
  available: boolean
}

export interface Cart {
  id: string
  items: CartItem[]
  total_items: number
  total_amount: number
}

export type OrderStatus = 'PENDING' | 'PAID' | 'PROCESSING' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED'

export interface OrderItem {
  id: string
  product_id: string | null
  product_name: string
  unit_price: number
  quantity: number
  subtotal: number
}

export interface OrderShipping {
  recipient_name: string
  phone: string
  address: string
  latitude: number | null
  longitude: number | null
  distance_km: number | null
}

export interface Order {
  id: string
  user_id: string
  order_number: string
  status: OrderStatus
  total_amount: number
  subtotal: number
  shipping_fee: number
  shipping: OrderShipping | null
  items: OrderItem[]
  tracking_number: string | null
  shipped_at: string | null
  completed_at: string | null
  created_at: string
}

export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED'
export type PaymentMethod = 'va_bca' | 'va_bri' | 'va_mandiri' | 'qris' | 'gopay'

export interface Payment {
  id: string
  order_id: string
  reference: string
  amount: number
  status: PaymentStatus
  provider: 'simulated' | 'midtrans'
  redirect_url?: string | null
  method: PaymentMethod | null
  payment_code: string | null
  paid_at: string | null
  expires_at: string
}

export interface Address {
  id: string
  label: string
  recipient_name: string
  phone: string
  address_line: string
  city: string
  postal_code: string
  notes: string
  latitude: number
  longitude: number
  is_default: boolean
}

export type AddressInput = Omit<Address, 'id'>

export interface ShippingQuote {
  distance_km: number
  fee: number
}

export interface Dashboard {
  revenue_today: number
  paid_today: number
  orders_by_status: Partial<Record<OrderStatus, number>>
  last_7_days: { date: string; revenue: number; orders: number }[]
  low_stock: { id: string; name: string; stock: number }[]
  customers: number
}

export interface Paged<T> {
  items: T[]
  page: number
  totalPages: number
  totalItems: number
}

import type { OrderStatus, PaymentMethod } from '../api/types'

const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })

/** 85000 → "Rp85.000" (no space, as in the app). */
export function formatRupiah(value: number): string {
  return rupiah.format(value).replace(/\s/g, '')
}

const dateTime = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const dateOnly = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' })

export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso))
}

export function formatDay(isoDate: string): string {
  return dateOnly.format(new Date(isoDate + 'T00:00:00'))
}

export const statusLabel: Record<OrderStatus, string> = {
  PENDING: 'Menunggu pembayaran',
  PAID: 'Dibayar',
  PROCESSING: 'Diproses',
  SHIPPED: 'Dikirim',
  COMPLETED: 'Selesai',
  CANCELLED: 'Dibatalkan',
}

/** Tone used by StatusChip: matches the Flutter OrderStatusChip colors. */
export const statusTone: Record<OrderStatus, 'warning' | 'primary' | 'success' | 'error'> = {
  PENDING: 'warning',
  PAID: 'primary',
  PROCESSING: 'primary',
  SHIPPED: 'primary',
  COMPLETED: 'success',
  CANCELLED: 'error',
}

export interface MethodInfo {
  id: PaymentMethod
  label: string
  hint: string
  qr: boolean
}

export const paymentMethods: MethodInfo[] = [
  { id: 'va_bca', label: 'BCA Virtual Account', hint: 'Transfer lewat m-BCA, KlikBCA, atau ATM', qr: false },
  { id: 'va_bri', label: 'BRIVA (BRI Virtual Account)', hint: 'Transfer lewat BRImo atau ATM BRI', qr: false },
  { id: 'va_mandiri', label: 'Mandiri Virtual Account', hint: "Transfer lewat Livin' by Mandiri", qr: false },
  { id: 'qris', label: 'QRIS', hint: 'Scan dengan aplikasi bank atau e-wallet apa pun', qr: true },
  { id: 'gopay', label: 'GoPay', hint: 'Scan dengan aplikasi Gojek', qr: true },
]

export function methodInfo(id: string | null | undefined): MethodInfo | undefined {
  return paymentMethods.find((m) => m.id === id)
}

/** "3935812345678901" → "3935 8123 4567 8901". */
export function groupDigits(digits: string): string {
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ')
}

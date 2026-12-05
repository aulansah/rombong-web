import type { AddressInput } from '../api/types'

/** Same rules as address.Request in rombong-api, with Indonesian messages. */
export function validateAddress(a: AddressInput): Record<string, string> {
  const f: Record<string, string> = {}
  const phone = a.phone.replace(/\D/g, '')
  if (a.label.trim().length < 2 || a.label.trim().length > 30) f.label = 'Label 2–30 karakter.'
  if (a.recipient_name.trim().length < 2) f.recipient_name = 'Isi nama penerima.'
  if (phone.length < 8 || phone.length > 20) f.phone = 'Nomor HP 8–20 digit.'
  if (a.address_line.trim().length < 5) f.address_line = 'Alamat terlalu pendek.'
  if (a.city.trim().length < 2) f.city = 'Isi nama kota.'
  if (a.postal_code && !/^\d{5}$/.test(a.postal_code)) f.postal_code = 'Kode pos 5 digit.'
  if (a.latitude === 0 && a.longitude === 0) f.latitude = 'Tentukan titik lokasi di peta.'
  return f
}

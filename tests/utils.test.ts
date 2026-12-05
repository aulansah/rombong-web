import { describe, expect, it } from 'vitest'
import { validateAddress } from '../src/utils/address'
import { formatRupiah, groupDigits, methodInfo } from '../src/utils/format'
import { createKeyStore } from '../src/utils/idempotency'

function memoryStorage() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
}

describe('format', () => {
  it('formats rupiah without a space', () => {
    expect(formatRupiah(85000)).toBe('Rp85.000')
    expect(formatRupiah(0)).toBe('Rp0')
  })
  it('groups VA digits in fours', () => {
    expect(groupDigits('3935812345678901')).toBe('3935 8123 4567 8901')
    expect(groupDigits('123')).toBe('123')
  })
  it('knows which methods are QR', () => {
    expect(methodInfo('qris')?.qr).toBe(true)
    expect(methodInfo('va_bri')?.qr).toBe(false)
    expect(methodInfo(null)).toBeUndefined()
  })
})

describe('payment key store', () => {
  it('reuses the key until cleared', () => {
    let n = 0
    const keys = createKeyStore(memoryStorage(), () => `k${++n}`)
    expect(keys.has('o1')).toBe(false)
    expect(keys.keyFor('o1')).toBe('k1')
    expect(keys.keyFor('o1')).toBe('k1')
    expect(keys.has('o1')).toBe(true)
    expect(keys.keyFor('o2')).toBe('k2')
    keys.clear('o1')
    expect(keys.keyFor('o1')).toBe('k3')
  })
})

describe('validateAddress', () => {
  const ok = { label: 'Rumah', recipient_name: 'Sari', phone: '0812-3456-789', address_line: 'Jl. Margonda 1', city: 'Depok', postal_code: '16424', notes: '', latitude: -6.4, longitude: 106.8, is_default: true }
  it('accepts a complete address (phone may contain dashes)', () => {
    expect(validateAddress(ok)).toEqual({})
  })
  it('flags each bad field', () => {
    const f = validateAddress({ ...ok, label: 'R', phone: '123', postal_code: '1642', latitude: 0, longitude: 0 })
    expect(Object.keys(f).sort()).toEqual(['label', 'latitude', 'phone', 'postal_code'])
  })
})

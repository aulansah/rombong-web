/**
 * One Idempotency-Key per order's current payment attempt, kept across
 * reloads. Retrying with the stored key returns the same payment instead of
 * creating a second one (the backend allows one active payment per order).
 */
export interface KeyStore {
  has(orderId: string): boolean
  keyFor(orderId: string): string
  clear(orderId: string): void
}

export function createKeyStore(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>, generate: () => string = () => crypto.randomUUID()): KeyStore {
  const name = (orderId: string) => `rombong.payment-key.${orderId}`
  return {
    has: (orderId) => storage.getItem(name(orderId)) !== null,
    keyFor(orderId) {
      const existing = storage.getItem(name(orderId))
      if (existing) return existing
      const key = generate()
      storage.setItem(name(orderId), key) // stored before the request is sent
      return key
    },
    clear: (orderId) => storage.removeItem(name(orderId)),
  }
}

export const paymentKeys = createKeyStore(window.localStorage)

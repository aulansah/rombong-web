import { describe, expect, it, vi } from 'vitest'
import { ApiClient, ApiError, type TokenStore } from '../src/api/client'
import type { Tokens } from '../src/api/types'

const tokens = (a: string, r: string): Tokens => ({ access_token: a, refresh_token: r, expires_in: 900 })

function memoryStore(initial: Tokens | null): TokenStore & { value: Tokens | null } {
  return { value: initial, get() { return this.value }, set(t) { this.value = t } }
}

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

describe('ApiClient', () => {
  it('sends the bearer token and returns the envelope', async () => {
    const fetchFn = vi.fn(async () => json(200, { success: true, message: 'ok', data: { id: 1 } }))
    const client = new ApiClient('http://api/v1', memoryStore(tokens('A1', 'R1')), undefined, fetchFn)
    const res = await client.get<{ id: number }>('/users/me', { page: 1, empty: '' })
    expect(res.data.id).toBe(1)
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('http://api/v1/users/me?page=1')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer A1')
  })

  it('refreshes once for concurrent 401s, then retries each request', async () => {
    const store = memoryStore(tokens('old', 'R1'))
    let refreshCalls = 0
    const fetchFn = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/auth/refresh')) {
        refreshCalls++
        expect(JSON.parse(String(init?.body)).refresh_token).toBe('R1')
        await new Promise((r) => setTimeout(r, 5))
        return json(200, { data: tokens('new', 'R2') })
      }
      const auth = (init?.headers as Record<string, string>).Authorization
      return auth === 'Bearer new' ? json(200, { data: url }) : json(401, { message: 'expired', error: { code: 'UNAUTHORIZED' } })
    })
    const client = new ApiClient('http://api', store, undefined, fetchFn as typeof fetch)
    const [a, b] = await Promise.all([client.get<string>('/a'), client.get<string>('/b')])
    expect(refreshCalls).toBe(1)
    expect(a.data).toBe('http://api/a')
    expect(b.data).toBe('http://api/b')
    expect(store.value?.refresh_token).toBe('R2')
  })

  it('clears tokens and reports expiry when refresh fails', async () => {
    const store = memoryStore(tokens('old', 'bad'))
    const expired = vi.fn()
    const fetchFn = vi.fn(async (url: string) =>
      url.endsWith('/auth/refresh') ? json(401, { message: 'Invalid or expired refresh token' }) : json(401, { message: 'expired' }),
    )
    const client = new ApiClient('http://api', store, expired, fetchFn as typeof fetch)
    await expect(client.get('/x')).rejects.toMatchObject({ status: 401 })
    expect(store.value).toBeNull()
    expect(expired).toHaveBeenCalledOnce()
  })

  it('maps validation details to fields', async () => {
    const fetchFn = vi.fn(async () =>
      json(422, { message: 'Validation failed', error: { code: 'VALIDATION_ERROR', details: [{ field: 'phone', message: 'must be numeric' }] } }),
    )
    const client = new ApiClient('http://api', memoryStore(null), undefined, fetchFn)
    const err = await client.post('/addresses', {}).catch((e) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err.code).toBe('VALIDATION_ERROR')
    expect(err.fields).toEqual({ phone: 'must be numeric' })
    expect(err.message).toBe('Periksa kembali isian yang ditandai.')
  })

  it('turns a network failure into status 0', async () => {
    const client = new ApiClient('http://api', memoryStore(null), undefined, vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    await expect(client.get('/x')).rejects.toMatchObject({ status: 0, code: 'NETWORK' })
  })

  it('does not refresh for a wrong-password 401', async () => {
    const fetchFn = vi.fn(async () => json(401, { message: 'Invalid email or password' }))
    const client = new ApiClient('http://api', memoryStore(null), undefined, fetchFn)
    await expect(client.request('/auth/login', { method: 'POST', body: {}, auth: false })).rejects.toThrow('Email atau password salah.')
    expect(fetchFn).toHaveBeenCalledOnce()
  })
})

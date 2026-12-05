import type { Tokens } from './types'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api/v1'

/** An error answered by the API, or a network failure (status 0). */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code = '',
    readonly fields: Record<string, string> = {},
  ) {
    super(message)
  }
}

/** Where tokens live between visits. Swappable in tests. */
export interface TokenStore {
  get(): Tokens | null
  set(tokens: Tokens | null): void
}

export const localTokenStore: TokenStore = {
  get() {
    try {
      const raw = localStorage.getItem('rombong.tokens')
      return raw ? (JSON.parse(raw) as Tokens) : null
    } catch {
      return null
    }
  },
  set(tokens) {
    try {
      if (tokens) localStorage.setItem('rombong.tokens', JSON.stringify(tokens))
      else localStorage.removeItem('rombong.tokens')
    } catch {
      // Private mode or storage full: the session just won't survive a reload.
    }
  },
}

export interface RequestOptions {
  method?: string
  body?: unknown
  query?: Record<string, string | number | undefined>
  headers?: Record<string, string>
  /** Send the access token (default true when one exists). */
  auth?: boolean
}

export interface Envelope<T> {
  data: T
  meta?: { page: number; limit: number; total_items: number; total_pages: number }
  message: string
}

/**
 * Thin fetch wrapper for rombong-api.
 *
 * On 401 it refreshes the token pair once and retries. Concurrent requests
 * that fail together share that one refresh (the same idea as the Flutter
 * app's QueuedInterceptor), because the backend rotates refresh tokens and
 * treats a reused one as theft.
 */
export class ApiClient {
  private refreshing: Promise<boolean> | null = null

  constructor(
    private readonly baseUrl: string,
    private readonly tokens: TokenStore,
    private readonly onSessionExpired: () => void = () => {},
    private readonly fetchFn: typeof fetch = (...args) => fetch(...args),
  ) {}

  async request<T>(path: string, opts: RequestOptions = {}): Promise<Envelope<T>> {
    const first = await this.send(path, opts)
    if (first.status !== 401 || opts.auth === false || !this.tokens.get()) return this.parse<T>(first)

    if (!(await this.refresh())) {
      this.onSessionExpired()
      return this.parse<T>(first)
    }
    return this.parse<T>(await this.send(path, opts))
  }

  get<T>(path: string, query?: RequestOptions['query']) {
    return this.request<T>(path, { query })
  }
  post<T>(path: string, body?: unknown, headers?: Record<string, string>) {
    return this.request<T>(path, { method: 'POST', body, headers })
  }
  put<T>(path: string, body?: unknown) {
    return this.request<T>(path, { method: 'PUT', body })
  }
  patch<T>(path: string, body?: unknown) {
    return this.request<T>(path, { method: 'PATCH', body })
  }
  delete<T>(path: string) {
    return this.request<T>(path, { method: 'DELETE' })
  }

  private async send(path: string, opts: RequestOptions): Promise<Response> {
    const url = new URL(this.baseUrl + path)
    for (const [k, v] of Object.entries(opts.query ?? {})) {
      if (v !== undefined && v !== '') url.searchParams.set(k, String(v))
    }
    const headers: Record<string, string> = { Accept: 'application/json', ...opts.headers }
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
    const access = this.tokens.get()?.access_token
    if (access && opts.auth !== false) headers.Authorization = `Bearer ${access}`
    try {
      return await this.fetchFn(url.toString(), {
        method: opts.method ?? 'GET',
        headers,
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      })
    } catch {
      throw new ApiError('Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi.', 0, 'NETWORK')
    }
  }

  private refresh(): Promise<boolean> {
    this.refreshing ??= (async () => {
      try {
        const refreshToken = this.tokens.get()?.refresh_token
        if (!refreshToken) return false
        const res = await this.send('/auth/refresh', {
          method: 'POST',
          body: { refresh_token: refreshToken },
          auth: false,
        })
        if (!res.ok) {
          this.tokens.set(null)
          return false
        }
        const body = (await res.json()) as Envelope<{ tokens?: Tokens } & Partial<Tokens>>
        const next = body.data.tokens ?? (body.data as Tokens)
        this.tokens.set(next)
        return true
      } catch {
        return false
      } finally {
        this.refreshing = null
      }
    })()
    return this.refreshing
  }

  private async parse<T>(res: Response): Promise<Envelope<T>> {
    const text = await res.text()
    let body: unknown = null
    try {
      body = text ? JSON.parse(text) : null
    } catch {
      body = null
    }
    if (res.ok) return body as Envelope<T>

    const err = (body ?? {}) as { message?: string; error?: { code?: string; details?: { field: string; message: string }[] } }
    const fields: Record<string, string> = {}
    for (const d of err.error?.details ?? []) fields[d.field] = d.message
    throw new ApiError(friendlyMessage(res.status, err.message), res.status, err.error?.code ?? '', fields)
  }
}

/** Server messages are English; common cases get an Indonesian message. */
export function friendlyMessage(status: number, serverMessage?: string): string {
  switch (status) {
    case 401:
      return serverMessage === 'Invalid email or password' ? 'Email atau password salah.' : 'Sesi berakhir, silakan masuk lagi.'
    case 403:
      return 'Kamu tidak punya akses ke halaman ini.'
    case 404:
      return serverMessage ?? 'Data tidak ditemukan.'
    case 422:
      return 'Periksa kembali isian yang ditandai.'
    case 429:
      return 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.'
    case 502:
    case 503:
      return 'Layanan pembayaran sedang tidak tersedia. Coba lagi sebentar lagi.'
    default:
      return serverMessage ?? (status >= 500 ? 'Terjadi kesalahan di server.' : 'Permintaan tidak bisa diproses.')
  }
}

export function messageOf(e: unknown): string {
  return e instanceof Error ? e.message : 'Terjadi kesalahan.'
}

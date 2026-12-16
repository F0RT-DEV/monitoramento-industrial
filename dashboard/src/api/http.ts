import { clearSession, getToken } from '../lib/auth'

const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

type Params = Record<string, string | number | undefined>

function buildQuery(params?: Params): string {
  const search = new URLSearchParams()

  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined) {
      search.set(key, String(value))
    }
  }

  const text = search.toString()
  return text ? `?${text}` : ''
}

interface RequestOptions {
  method?: 'GET' | 'PATCH' | 'POST'
  params?: Params
  body?: unknown
  auth?: boolean
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', params, body, auth = true } = options

  const headers = new Headers()
  if (body !== undefined) headers.set('Content-Type', 'application/json')

  if (auth) {
    const token = getToken()
    if (token) headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}${buildQuery(params)}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Não foi possível conectar à API')
  }

  let json: unknown = null
  try {
    json = await response.json()
  } catch {
  }

  if (!response.ok) {
    const error = (json as { error?: { code?: string; message?: string; details?: unknown } } | null)?.error
    const apiError = new ApiError(
      response.status,
      error?.code ?? 'UNKNOWN_ERROR',
      error?.message ?? `Erro ${response.status}`,
      error?.details,
    )

    // Sessão expirada/inválida: limpa e avisa a aplicação (exceto no próprio login).
    if (response.status === 401 && auth && path !== '/auth/login') {
      clearSession()
      window.dispatchEvent(new Event('auth:unauthorized'))
    }

    throw apiError
  }

  return json as T
}
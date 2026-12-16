import type { AuthUser, LoginResponse } from '../api/types'

const STORAGE_KEY = 'monitoramento.auth'

export interface AuthSession {
  token: string
  user: AuthUser
}

export function getSession(): AuthSession | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as Partial<AuthSession>
    if (typeof parsed.token !== 'string' || !parsed.user) return null
    return parsed as AuthSession
  } catch {
    return null
  }
}

export function saveSession(session: LoginResponse) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEY)
}

export function getToken() {
  return getSession()?.token ?? null
}
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { ApiError } from '../api/http'
import { useAuth } from '../auth/AuthContext'

export function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/'

  if (isAuthenticated) {
    return <Navigate to={from} replace />
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)

    void login(email, password)
      .then(() => navigate(from, { replace: true }))
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 401) {
          setError('E-mail ou senha inválidos.')
        } else if (err instanceof ApiError && err.status === 0) {
          setError('Não foi possível conectar à API. Verifique se o servidor está rodando.')
        } else {
          setError(err instanceof Error ? err.message : 'Não foi possível entrar.')
        }
      })
      .finally(() => setSubmitting(false))
  }

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md items-center">
      <section className="w-full rounded-xl border border-slate-800 bg-slate-800/40 p-6">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
          Acesso restrito
        </p>
        <h2 className="mt-2 text-2xl font-bold text-slate-100">Entrar no painel</h2>
        <p className="mt-2 text-sm text-slate-400">
          Use suas credenciais para acessar o monitoramento.
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-300">
              E-mail
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none ring-sky-500 placeholder:text-slate-500 focus:ring-2"
              placeholder="admin@monitoramento.local"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-300">
              Senha
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none ring-sky-500 placeholder:text-slate-500 focus:ring-2"
              placeholder="Sua senha"
            />
          </div>

          {error ? (
            <p className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </section>
    </div>
  )
}
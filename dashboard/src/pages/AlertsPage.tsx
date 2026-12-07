import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { acknowledgeAlert, getAlerts } from '../api/api'
import type { Alert, AlertStatus } from '../api/types'
import { StatePanel } from '../components/StatePanel'
import {
  ALERT_STATUS_LABEL,
  SENSOR_LABEL,
  SEVERITY_LABEL,
  formatDateTime,
  formatRule,
  formatValue,
  timeAgo,
} from '../lib/format'

const POLL_INTERVAL_MS = 5000

const STATUS_FILTERS: { label: string; value: AlertStatus | undefined }[] = [
  { label: 'Abertos', value: 'open' },
  { label: 'Reconhecidos', value: 'acknowledged' },
  { label: 'Todos', value: undefined },
]

const SEVERITY_STYLE = {
  warning: {
    card: 'border-amber-500/40',
    badge: 'bg-amber-500/15 text-amber-300',
    dot: 'bg-amber-400',
  },
  critical: {
    card: 'border-red-500/60',
    badge: 'bg-red-500/15 text-red-300',
    dot: 'bg-red-400',
  },
} as const

function emptyMessage(status: AlertStatus | undefined) {
  if (status === 'open') {
    return {
      title: 'Nenhum alerta aberto',
      message: 'Quando um sensor ultrapassar um limite, o alerta vai aparecer aqui.',
    }
  }

  if (status === 'acknowledged') {
    return {
      title: 'Nenhum alerta reconhecido',
      message: 'Os alertas que você reconhecer vão aparecer aqui.',
    }
  }

  return {
    title: 'Nenhum alerta encontrado',
    message: 'Ainda não há alertas registrados.',
  }
}

export function AlertsPage() {
  const [status, setStatus] = useState<AlertStatus | undefined>('open')
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [ackingId, setAckingId] = useState<number | null>(null)
  const [ackError, setAckError] = useState<{ id: number; message: string } | null>(null)

  const loadSeqRef = useRef(0)
  const ackingIdRef = useRef<number | null>(null)

  useEffect(() => {
    let cancelled = false
    let hasLoaded = false

    async function load(showLoading: boolean) {
      if (!showLoading && ackingIdRef.current !== null) return
      if (showLoading) {
        setLoading(true)
        setError(null)
      }

      const token = ++loadSeqRef.current

      try {
        const response = await getAlerts({ status, limit: 200 })
        if (cancelled || token !== loadSeqRef.current) return
        hasLoaded = true
        setAlerts(response.data)
        setError(null)
      } catch (err) {
        if (cancelled || token !== loadSeqRef.current) return
        if (!hasLoaded) {
          setError(err instanceof Error ? err.message : 'Erro ao carregar alertas')
        }
      } finally {
        if (!cancelled && showLoading) setLoading(false)
      }
    }

    setAckError(null)
    void load(true)
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load(false)
    }, POLL_INTERVAL_MS)

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
    }
  }, [status])

  async function handleAcknowledge(id: number) {
    ackingIdRef.current = id
    setAckingId(id)
    setAckError(null)

    try {
      const updated = await acknowledgeAlert(id)
      ++loadSeqRef.current

      setAlerts((current) => {
        if (status === 'open') {
          return current.filter((alert) => alert.id !== id)
        }

        return current.map((alert) => (alert.id === id ? updated : alert))
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao reconhecer alerta'
      setAckError({ id, message })
    } finally {
      ackingIdRef.current = null
      setAckingId(null)
    }
  }

  const empty = emptyMessage(status)

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Alertas</h2>

        <div className="flex flex-wrap gap-1" aria-label="Filtro de status">
          {STATUS_FILTERS.map((filter) => {
            const active = filter.value === status
            return (
              <button
                key={filter.label}
                type="button"
                onClick={() => setStatus(filter.value)}
                className={`rounded px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                }`}
                aria-pressed={active}
              >
                {filter.label}
              </button>
            )
          })}
        </div>
      </div>

      {loading ? (
        <div className="mt-4">
          <StatePanel loading message="Carregando alertas..." />
        </div>
      ) : error ? (
        <div className="mt-4">
          <StatePanel
            tone="error"
            title="Não foi possível carregar os alertas"
            message={error}
          />
        </div>
      ) : alerts.length === 0 ? (
        <div className="mt-4">
          <StatePanel title={empty.title} message={empty.message} />
        </div>
      ) : (
        <>
          <p className="mt-3 text-sm text-slate-400">
            {alerts.length === 1 ? '1 alerta' : `${alerts.length} alertas`}
          </p>

          <ul className="mt-4 space-y-3">
            {alerts.map((alert) => {
              const style = SEVERITY_STYLE[alert.severity]
              const acknowledging = ackingId === alert.id

              return (
                <li
                  key={alert.id}
                  className={`rounded-xl border bg-slate-800 p-4 ${style.card}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${style.badge}`}
                        >
                          <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                          {SEVERITY_LABEL[alert.severity]}
                        </span>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            alert.status === 'open'
                              ? 'bg-slate-700 text-slate-200'
                              : 'bg-slate-700/50 text-slate-400'
                          }`}
                        >
                          {ALERT_STATUS_LABEL[alert.status]}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-slate-100">{alert.message}</p>

                      <p className="mt-2 text-sm text-slate-400">
                        <Link
                          to={`/machines/${alert.machine.id}`}
                          className="text-sky-400 hover:text-sky-300"
                        >
                          {alert.machine.name}
                        </Link>
                        {' · '}
                        {SENSOR_LABEL[alert.sensor.type]}
                        {' · '}
                        {formatRule(alert.rule, alert.sensor.unit)}
                        {' · valor '}
                        {formatValue(alert.reading.value)} {alert.sensor.unit}
                      </p>
                    </div>

                    <div className="w-full text-xs text-slate-500 sm:w-auto sm:text-right">
                      <p title={formatDateTime(alert.createdAt)}>
                        Criado {timeAgo(alert.createdAt)}
                      </p>
                      {alert.acknowledgedAt && (
                        <p className="mt-1" title={formatDateTime(alert.acknowledgedAt)}>
                          Reconhecido {timeAgo(alert.acknowledgedAt)}
                        </p>
                      )}
                    </div>
                  </div>

                  {alert.status === 'open' && (
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          void handleAcknowledge(alert.id)
                        }}
                        disabled={acknowledging}
                        className="rounded-md border border-slate-600 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {acknowledging ? 'Reconhecendo...' : 'Reconhecer'}
                      </button>

                      {ackError?.id === alert.id && (
                        <p className="text-sm text-red-400" role="alert">
                          {ackError.message}
                        </p>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
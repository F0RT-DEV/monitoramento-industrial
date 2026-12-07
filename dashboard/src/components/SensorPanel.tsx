import { useEffect, useState } from 'react'
import { getReadings } from '../api/api'
import type { Reading, SensorWithRules } from '../api/types'
import { SENSOR_LABEL, formatDateTime, formatRule, formatValue, timeAgo } from '../lib/format'
import { ReadingsChart } from './ReadingsChart'
import { StatePanel } from './StatePanel'

const SEVERITY_LABEL = { warning: 'Atenção', critical: 'Crítico' }
const SEVERITY_DOT = { warning: 'bg-amber-400', critical: 'bg-red-400' }

const PERIODS = [
  { label: '15 min', hours: 0.25 },
  { label: '1 h', hours: 1 },
  { label: '6 h', hours: 6 },
  { label: '24 h', hours: 24 },
] as const

const CHART_LIMIT = 1000
const POLL_INTERVAL_MS = 5000

export function SensorPanel({ sensor }: { sensor: SensorWithRules }) {
  const [periodHours, setPeriodHours] = useState(24)
  const [readings, setReadings] = useState<Reading[] | null>(null)
  const [readingsError, setReadingsError] = useState<string | null>(null)
  const [loadingReadings, setLoadingReadings] = useState(true)

  useEffect(() => {
    let cancelled = false
    let hasLoaded = false

    async function load(showLoading: boolean) {
      if (showLoading) {
        setLoadingReadings(true)
        setReadingsError(null)
      }

      const from = new Date(Date.now() - periodHours * 60 * 60 * 1000).toISOString()

      try {
        const response = await getReadings({ sensorId: sensor.id, from, limit: CHART_LIMIT })
        if (cancelled) return
        hasLoaded = true
        setReadings(response.data)
        setReadingsError(null)
      } catch (error) {
        if (cancelled) return
        if (!hasLoaded) {
          setReadings([])
          setReadingsError(error instanceof Error ? error.message : 'Erro ao carregar leituras')
        }
      } finally {
        if (!cancelled && showLoading) setLoadingReadings(false)
      }
    }

    void load(true)
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load(false)
    }, POLL_INTERVAL_MS)

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
    }
  }, [sensor.id, periodHours])

  return (
    <section className="rounded-xl border border-slate-700 bg-slate-800 p-4">
      <h3 className="text-sm font-medium text-slate-400">{SENSOR_LABEL[sensor.type]}</h3>

      {sensor.lastReading === null ? (
        <p className="mt-2 text-slate-500">Sem leituras ainda</p>
      ) : (
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span>
            <span className="text-3xl font-semibold text-slate-100">
              {formatValue(sensor.lastReading.value)}
            </span>
            <span className="ml-1 text-slate-400">{sensor.unit}</span>
          </span>
          <span className="text-sm text-slate-500" title={formatDateTime(sensor.lastReading.readAt)}>
            {timeAgo(sensor.lastReading.readAt)}
          </span>
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Leituras recentes
        </h4>

        <div className="flex flex-wrap gap-1" aria-label="Período do gráfico">
          {PERIODS.map((period) => {
            const active = period.hours === periodHours
            return (
              <button
                key={period.label}
                type="button"
                onClick={() => setPeriodHours(period.hours)}
                className={`rounded px-2 py-1 text-xs font-medium transition ${
                  active
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                }`}
                aria-pressed={active}
              >
                {period.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-2">
        {readingsError !== null ? (
          <StatePanel
            compact
            tone="error"
            title="Não foi possível carregar as leituras"
            message={readingsError}
          />
        ) : loadingReadings ? (
          <StatePanel compact loading message="Carregando leituras..." />
        ) : (
          <ReadingsChart readings={readings ?? []} rules={sensor.rules} unit={sensor.unit} />
        )}
      </div>

      <h4 className="mt-4 text-xs font-medium uppercase tracking-wide text-slate-500">
        Limites
      </h4>

      {sensor.rules.length === 0 ? (
        <p className="mt-1 text-sm text-slate-500">Nenhuma regra cadastrada</p>
      ) : (
        <ul className="mt-2 space-y-1.5 text-sm">
          {sensor.rules.map((rule) => (
            <li
              key={rule.id}
              className={`flex items-center gap-2 ${rule.active ? 'text-slate-200' : 'text-slate-500'}`}
            >
              <span className={`h-2 w-2 rounded-full ${SEVERITY_DOT[rule.severity]}`} />
              <span>
                {SEVERITY_LABEL[rule.severity]}: {formatRule(rule, sensor.unit)}
                {!rule.active && ' (desativada)'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
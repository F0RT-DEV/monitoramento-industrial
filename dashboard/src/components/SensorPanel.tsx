import { useEffect, useState } from 'react'
import { getReadings } from '../api/api'
import type { Reading, SensorWithRules } from '../api/types'
import { SENSOR_LABEL, formatDateTime, formatRule, formatValue, timeAgo } from '../lib/format'
import { ReadingsChart } from './ReadingsChart'

const SEVERITY_LABEL = { warning: 'Atenção', critical: 'Crítico' }
const SEVERITY_DOT = { warning: 'bg-amber-400', critical: 'bg-red-400' }

// Quantas leituras o gráfico busca. A API aceita no máximo 1000.
const CHART_LIMIT = 100

export function SensorPanel({ sensor }: { sensor: SensorWithRules }) {
  const [readings, setReadings] = useState<Reading[] | null>(null)
  const [readingsError, setReadingsError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    getReadings({ sensorId: sensor.id, limit: CHART_LIMIT })
      .then((response) => {
        if (!cancelled) setReadings(response.data)
      })
      .catch((error: Error) => {
        if (cancelled) return
        setReadings([])
        setReadingsError(error.message)
      })

    return () => {
      cancelled = true
    }
  }, [sensor.id])

  return (
    <section className="rounded-xl border border-slate-700 bg-slate-800 p-4">
      <h3 className="text-sm font-medium text-slate-400">{SENSOR_LABEL[sensor.type]}</h3>

      {sensor.lastReading === null ? (
        <p className="mt-2 text-slate-500">Sem leituras ainda</p>
      ) : (
        <p className="mt-2">
          <span className="text-3xl font-semibold text-slate-100">
            {formatValue(sensor.lastReading.value)}
          </span>
          <span className="ml-1 text-slate-400">{sensor.unit}</span>
          <span
            className="ml-3 text-sm text-slate-500"
            title={formatDateTime(sensor.lastReading.readAt)}
          >
            {timeAgo(sensor.lastReading.readAt)}
          </span>
        </p>
      )}

      <h4 className="mt-4 text-xs font-medium uppercase tracking-wide text-slate-500">
        Leituras recentes
      </h4>

      <div className="mt-2">
        {readingsError !== null ? (
          <p className="text-sm text-red-400">Erro ao carregar leituras: {readingsError}</p>
        ) : readings === null ? (
          <p className="text-sm text-slate-500">Carregando leituras...</p>
        ) : (
          <ReadingsChart readings={readings} rules={sensor.rules} unit={sensor.unit} />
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
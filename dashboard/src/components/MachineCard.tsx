import { Link } from 'react-router'
import type { Machine } from '../api/types'
import { SENSOR_LABEL, STATUS_LABEL, formatValue, timeAgo } from '../lib/format'
import { LEVEL_STYLE } from '../lib/styles'
import { LevelBadge } from './LevelBadge'

interface MachineCardProps {
  machine: Machine
}

export function MachineCard({ machine }: MachineCardProps) {
  const style = LEVEL_STYLE[machine.alertLevel]

  return (
    <Link
      to={`/machines/${machine.id}`}
      className={`block rounded-xl border bg-slate-800 p-4 transition hover:bg-slate-700/60 ${style.card}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold text-slate-100">{machine.name}</h2>
          <p className="text-sm text-slate-400">
            {machine.sector ?? 'Sem setor'} · {STATUS_LABEL[machine.operationalStatus]}
          </p>
        </div>

        <LevelBadge level={machine.alertLevel} />
      </header>

      <p className="mt-3 text-sm text-slate-300">
        {machine.openAlerts === 0
          ? 'Nenhum alerta aberto'
          : machine.openAlerts === 1
            ? '1 alerta aberto'
            : `${machine.openAlerts} alertas abertos`}
      </p>

      <ul className="mt-3 space-y-2 border-t border-slate-700 pt-3">
        {machine.sensors.map((sensor) => (
          <li
            key={sensor.id}
            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm"
          >
            <span className="text-slate-400">{SENSOR_LABEL[sensor.type]}</span>

            {sensor.lastReading === null ? (
              <span className="text-slate-500">Sem leituras</span>
            ) : (
              <span className="text-right text-slate-100">
                <span className="font-medium">
                  {formatValue(sensor.lastReading.value)} {sensor.unit}
                </span>
                <span className="ml-2 text-xs text-slate-500">
                  {timeAgo(sensor.lastReading.readAt)}
                </span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </Link>
  )
}
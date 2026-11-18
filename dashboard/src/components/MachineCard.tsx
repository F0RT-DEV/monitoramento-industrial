import type { AlertLevel, Machine } from '../api/types'
import { LEVEL_LABEL, SENSOR_LABEL, STATUS_LABEL, formatValue, timeAgo } from '../lib/format'


const LEVEL_STYLE: Record<AlertLevel, { card: string; badge: string; dot: string }> = {
  normal: {
    card: 'border-emerald-500/40',
    badge: 'bg-emerald-500/15 text-emerald-300',
    dot: 'bg-emerald-400',
  },
  warning: {
    card: 'border-amber-500/60',
    badge: 'bg-amber-500/15 text-amber-300',
    dot: 'bg-amber-400',
  },
  critical: {
    card: 'border-red-500/70',
    badge: 'bg-red-500/15 text-red-300',
    dot: 'bg-red-400',
  },
}

interface MachineCardProps {
  machine: Machine
}

export function MachineCard({ machine }: MachineCardProps) {
  const style = LEVEL_STYLE[machine.alertLevel]

  return (
    <article className={`rounded-xl border bg-slate-800 p-4 ${style.card}`}>
      <header className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-100">{machine.name}</h2>
          <p className="text-sm text-slate-400">
            {machine.sector ?? 'Sem setor'} · {STATUS_LABEL[machine.operationalStatus]}
          </p>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${style.badge}`}
        >
          <span className={`h-2 w-2 rounded-full ${style.dot}`} />
          {LEVEL_LABEL[machine.alertLevel]}
        </span>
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
          <li key={sensor.id} className="flex items-baseline justify-between gap-3 text-sm">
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
    </article>
  )
}
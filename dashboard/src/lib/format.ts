import type {
  AlertLevel,
  AlertStatus,
  OperationalStatus,
  Rule,
  SensorType,
  Severity,
} from '../api/types'

export const LEVEL_LABEL: Record<AlertLevel, string> = {
  normal: 'Normal',
  warning: 'Atenção',
  critical: 'Crítico',
}

export const STATUS_LABEL: Record<OperationalStatus, string> = {
  running: 'Em operação',
  stopped: 'Parada',
  maintenance: 'Em manutenção',
}

export const SENSOR_LABEL: Record<SensorType, string> = {
  temperature: 'Temperatura',
  vibration: 'Vibração',
}

export const SEVERITY_LABEL: Record<Severity, string> = {
  warning: 'Atenção',
  critical: 'Crítico',
}

export const ALERT_STATUS_LABEL: Record<AlertStatus, string> = {
  open: 'Aberto',
  acknowledged: 'Reconhecido',
}

export function formatValue(value: number): string {
  return value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
}

export function timeAgo(isoDate: string): string {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(isoDate).getTime()) / 1000))

  if (seconds < 60) return 'agora'

  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `há ${minutes} min`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `há ${hours} h`

  const days = Math.floor(hours / 24)
  return days === 1 ? 'há 1 dia' : `há ${days} dias`
}

export function formatRule(rule: Pick<Rule, 'operator' | 'threshold'>, unit: string): string {
  const direction = rule.operator === '>' ? 'acima de' : 'abaixo de'
  return `${direction} ${formatValue(rule.threshold)} ${unit}`
}

export function formatDateTime(isoDate: string): string {
  return new Date(isoDate).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

// Só a hora, para os rótulos do eixo do tempo no gráfico.
export function formatClock(date: Date): string {
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

// Dia e hora, para o tooltip e para intervalos maiores que um dia.
export function formatShortDateTime(date: Date): string {
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}
import type { AlertLevel } from '../api/types'

export const LEVEL_STYLE: Record<AlertLevel, { card: string; badge: string; dot: string }> = {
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
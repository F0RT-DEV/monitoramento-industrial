import type { AlertLevel } from '../api/types'
import { LEVEL_LABEL } from '../lib/format'
import { LEVEL_STYLE } from '../lib/styles'

export function LevelBadge({ level }: { level: AlertLevel }) {
  const style = LEVEL_STYLE[level]

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${style.badge}`}
    >
      <span className={`h-2 w-2 rounded-full ${style.dot}`} />
      {LEVEL_LABEL[level]}
    </span>
  )
}
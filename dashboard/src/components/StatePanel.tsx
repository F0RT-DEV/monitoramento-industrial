interface StatePanelProps {
  title?: string
  message: string
  tone?: 'neutral' | 'error'
  loading?: boolean
  compact?: boolean
}

export function StatePanel({
  title,
  message,
  tone = 'neutral',
  loading = false,
  compact = false,
}: StatePanelProps) {
  const toneClass =
    tone === 'error'
      ? 'border-red-500/30 bg-red-500/5 text-red-300'
      : 'border-slate-700 bg-slate-800/40 text-slate-400'

  return (
    <div
      className={`rounded-xl border text-center text-sm ${toneClass} ${compact ? 'px-3 py-4' : 'px-4 py-6'}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {loading && (
        <span
          className="mx-auto mb-3 block h-5 w-5 animate-spin rounded-full border-2 border-slate-600 border-t-sky-400"
          aria-hidden="true"
        />
      )}
      {title && <p className="font-medium">{title}</p>}
      <p className={title ? 'mt-1 opacity-80' : ''}>{message}</p>
    </div>
  )
}
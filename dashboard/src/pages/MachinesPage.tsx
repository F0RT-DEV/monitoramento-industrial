import { useEffect, useState } from 'react'
import { getMachines } from '../api/api'
import type { AlertLevel, Machine } from '../api/types'
import { MachineCard } from '../components/MachineCard'
import { StatePanel } from '../components/StatePanel'

const LEVEL_ORDER: Record<AlertLevel, number> = { critical: 0, warning: 1, normal: 2 }
const POLL_INTERVAL_MS = 5000

export function MachinesPage() {
  const [machines, setMachines] = useState<Machine[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let hasLoaded = false

    async function load() {
      try {
        const response = await getMachines()
        if (cancelled) return
        hasLoaded = true
        setMachines(response.data)
        setError(null)
      } catch (err) {
        if (cancelled) return
        if (!hasLoaded) setError(err instanceof Error ? err.message : 'Erro ao carregar máquinas')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load()
    }, POLL_INTERVAL_MS)

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
    }
  }, [])

  if (loading) {
    return <StatePanel loading message="Carregando máquinas..." />
  }

  if (error) {
    return (
      <StatePanel
        tone="error"
        title="Não foi possível carregar as máquinas"
        message={error}
      />
    )
  }

  if (machines.length === 0) {
    return (
      <StatePanel
        title="Nenhuma máquina cadastrada"
        message="Quando houver máquinas na API, elas vão aparecer aqui."
      />
    )
  }

  const sorted = [...machines].sort(
    (a, b) =>
      LEVEL_ORDER[a.alertLevel] - LEVEL_ORDER[b.alertLevel] || a.name.localeCompare(b.name),
  )

  return (
    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {sorted.map((machine) => (
        <MachineCard key={machine.id} machine={machine} />
      ))}
    </section>
  )
}
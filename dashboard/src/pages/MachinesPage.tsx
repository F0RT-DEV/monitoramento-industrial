import { useEffect, useState } from 'react'
import { getMachines } from '../api/api'
import type { AlertLevel, Machine } from '../api/types'
import { MachineCard } from '../components/MachineCard'


const LEVEL_ORDER: Record<AlertLevel, number> = { critical: 0, warning: 1, normal: 2 }

export function MachinesPage() {
  const [machines, setMachines] = useState<Machine[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getMachines()
      .then((response) => setMachines(response.data))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <p className="text-slate-400">Carregando máquinas...</p>
  }

  if (error) {
    return <p className="text-red-400">Erro: {error}</p>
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
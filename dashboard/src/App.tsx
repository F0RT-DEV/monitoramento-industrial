import { useEffect, useState } from 'react'
import { getMachines } from './api/api'
import type { Machine } from './api/types'

function App() {
  const [machines, setMachines] = useState<Machine[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getMachines()
      .then((response) => setMachines(response.data))
      .catch((err: Error) => setError(err.message))
  }, [])

  return (
    <main className="min-h-screen bg-slate-900 p-6 text-slate-100">
      <h1 className="text-2xl font-bold">Plataforma de Monitoramento Industrial</h1>
      {error && <p className="mt-4 text-red-400">Erro: {error}</p>}
      <ul className="mt-4 space-y-1">
        {machines.map((machine) => (
          <li key={machine.id}>
            {machine.name} — {machine.operationalStatus} — alertas abertos: {machine.openAlerts}
          </li>
        ))}
      </ul>
    </main>
  )
}

export default App
import { MachinesPage } from './pages/MachinesPage'

function App() {
  return (
    <main className="min-h-screen bg-slate-900 text-slate-100">
      <div className="mx-auto max-w-6xl p-6">
        <h1 className="text-2xl font-bold">Plataforma de Monitoramento Industrial</h1>
        <p className="mb-6 mt-1 text-slate-400">Máquinas monitoradas</p>

        <MachinesPage />
      </div>
    </main>
  )
}

export default App
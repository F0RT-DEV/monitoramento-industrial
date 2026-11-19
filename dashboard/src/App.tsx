import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { MachineDetailPage } from './pages/MachineDetailPage'
import { MachinesPage } from './pages/MachinesPage'

function App() {
  return (
    <BrowserRouter>
      <main className="min-h-screen bg-slate-900 text-slate-100">
        <div className="mx-auto max-w-6xl p-6">
          <Link to="/" className="text-2xl font-bold">
            Plataforma de Monitoramento Industrial
          </Link>
          <p className="mb-6 mt-1 text-slate-400">Máquinas monitoradas</p>

          <Routes>
            <Route path="/" element={<MachinesPage />} />
            <Route path="/machines/:id" element={<MachineDetailPage />} />
            <Route path="*" element={<p className="text-slate-400">Página não encontrada.</p>} />
          </Routes>
        </div>
      </main>
    </BrowserRouter>
  )
}

export default App
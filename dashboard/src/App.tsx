import { BrowserRouter, NavLink, Route, Routes } from 'react-router'
import { StatePanel } from './components/StatePanel'
import { AlertsPage } from './pages/AlertsPage'
import { MachineDetailPage } from './pages/MachineDetailPage'
import { MachinesPage } from './pages/MachinesPage'

function navLinkClass({ isActive }: { isActive: boolean }) {
  return `rounded-md px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-slate-800 text-slate-100'
      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
  }`
}

function App() {
  return (
    <BrowserRouter>
      <main className="min-h-screen bg-slate-900 text-slate-100">
        <div className="mx-auto max-w-6xl p-4 sm:p-6">
          <header className="mb-6">
            <h1 className="text-xl font-bold sm:text-2xl">
              Plataforma de Monitoramento Industrial
            </h1>

            <nav className="mt-4 flex flex-wrap gap-2" aria-label="Navegação principal">
              <NavLink to="/" end className={navLinkClass}>
                Máquinas
              </NavLink>
              <NavLink to="/alerts" className={navLinkClass}>
                Alertas
              </NavLink>
            </nav>
          </header>

          <Routes>
            <Route path="/" element={<MachinesPage />} />
            <Route path="/machines/:id" element={<MachineDetailPage />} />
            <Route path="/alerts" element={<AlertsPage />} />
            <Route
              path="*"
              element={
                <StatePanel
                  title="Página não encontrada"
                  message="O endereço informado não existe."
                />
              }
            />
          </Routes>
        </div>
      </main>
    </BrowserRouter>
  )
}

export default App
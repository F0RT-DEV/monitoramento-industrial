import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { StatePanel } from './components/StatePanel'
import { AlertsPage } from './pages/AlertsPage'
import { LoginPage } from './pages/LoginPage'
import { MachineDetailPage } from './pages/MachineDetailPage'
import { MachinesPage } from './pages/MachinesPage'

function navLinkClass({ isActive }: { isActive: boolean }) {
  return `rounded-md px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-slate-800 text-slate-100'
      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
  }`
}

function ProtectedLayout() {
  const { isAuthenticated, user, logout } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <header className="mb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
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
          </div>

          <div className="flex items-center gap-3 self-start">
            <span className="text-sm text-slate-400">{user?.email}</span>
            <button
              type="button"
              onClick={logout}
              className="rounded-md border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-slate-100"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <Outlet />
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <main className="min-h-screen bg-slate-900 text-slate-100">
          <Routes>
            <Route path="/login" element={<div className="mx-auto max-w-6xl p-4 sm:p-6"><LoginPage /></div>} />
            <Route element={<ProtectedLayout />}>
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
            </Route>
          </Routes>
        </main>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
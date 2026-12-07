import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError } from '../api/http'
import { getMachine } from '../api/api'
import type { MachineDetail } from '../api/types'
import { LevelBadge } from '../components/LevelBadge'
import { SensorPanel } from '../components/SensorPanel'
import { StatePanel } from '../components/StatePanel'
import { STATUS_LABEL, formatDateTime } from '../lib/format'

const POLL_INTERVAL_MS = 5000

function BackLink() {
  return (
    <Link to="/" className="text-sm text-sky-400 hover:text-sky-300">
      ← Voltar para as máquinas
    </Link>
  )
}

export function MachineDetailPage() {
  const { id } = useParams()
  const machineId = Number(id)
  const validId = Number.isInteger(machineId) && machineId > 0

  const [result, setResult] = useState<{
    id: number
    machine: MachineDetail | null
    error: string | null
  } | null>(null)

  useEffect(() => {
    if (!validId) return

    let cancelled = false

    async function load() {
      try {
        const machine = await getMachine(machineId)
        if (cancelled) return
        setResult({ id: machineId, machine, error: null })
      } catch (err) {
        if (cancelled) return
        const notFound = err instanceof ApiError && err.code === 'MACHINE_NOT_FOUND'
        setResult((current) => {
          if (current?.id === machineId && current.machine !== null && !notFound) return current
          return {
            id: machineId,
            machine: null,
            error: notFound
              ? 'Máquina não encontrada.'
              : err instanceof Error
                ? err.message
                : 'Erro ao carregar máquina',
          }
        })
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
  }, [machineId, validId])

  const loading = validId && result?.id !== machineId
  const machine = result?.id === machineId ? result.machine : null
  const error = result?.id === machineId ? result.error : null

  if (!validId) {
    return (
      <>
        <BackLink />
        <div className="mt-4">
          <StatePanel
            tone="error"
            title="Máquina inválida"
            message="O endereço informado não corresponde a uma máquina."
          />
        </div>
      </>
    )
  }

  if (loading) {
    return <StatePanel loading message="Carregando máquina..." />
  }

  if (error || machine === null) {
    const notFound = error === 'Máquina não encontrada.'
    return (
      <>
        <BackLink />
        <div className="mt-4">
          <StatePanel
            tone="error"
            title={notFound ? 'Máquina não encontrada' : 'Não foi possível carregar a máquina'}
            message={error ?? 'Máquina não encontrada.'}
          />
        </div>
      </>
    )
  }

  return (
    <>
      <BackLink />

      <header className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold">{machine.name}</h2>
          <p className="mt-1 text-sm text-slate-400">
            {machine.sector ?? 'Sem setor'} · {STATUS_LABEL[machine.operationalStatus]} · cadastrada
            em {formatDateTime(machine.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-slate-300">
            {machine.openAlerts === 0
              ? 'Nenhum alerta aberto'
              : machine.openAlerts === 1
                ? '1 alerta aberto'
                : `${machine.openAlerts} alertas abertos`}
          </span>
          <LevelBadge level={machine.alertLevel} />
        </div>
      </header>

      {machine.sensors.length === 0 ? (
        <div className="mt-6">
          <StatePanel
            title="Nenhum sensor cadastrado"
            message="Esta máquina ainda não possui sensores para exibir."
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {machine.sensors.map((sensor) => (
            <SensorPanel key={sensor.id} sensor={sensor} />
          ))}
        </div>
      )}
    </>
  )
}
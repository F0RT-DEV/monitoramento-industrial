import { request } from './http'
import type {
  Alert,
  AlertsQuery,
  Health,
  ListResponse,
  LoginResponse,
  Machine,
  MachineDetail,
  OperationalStatus,
  Reading,
  ReadingsQuery,
} from './types'

export function getHealth() {
  return request<Health>('/health')
}

export function login(email: string, password: string) {
  return request<LoginResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  })
}

export function getMachines() {
  return request<ListResponse<Machine>>('/machines')
}

export function getMachine(id: number) {
  return request<MachineDetail>(`/machines/${id}`)
}

export function updateMachineStatus(id: number, status: OperationalStatus) {
  return request<MachineDetail>(`/machines/${id}/status`, {
    method: 'PATCH',
    body: { status },
  })
}

export function getReadings({ sensorId, from, to, limit }: ReadingsQuery) {
  return request<ListResponse<Reading>>('/readings', {
    params: { sensorId, from, to, limit },
  })
}

export function getAlerts({ status, limit }: AlertsQuery = {}) {
  return request<ListResponse<Alert>>('/alerts', { params: { status, limit } })
}

export function acknowledgeAlert(id: number) {
  return request<Alert>(`/alerts/${id}/ack`, { method: 'PATCH' })
}
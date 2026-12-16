
export type OperationalStatus = 'running' | 'stopped' | 'maintenance'
export type AlertLevel = 'normal' | 'warning' | 'critical'
export type SensorType = 'temperature' | 'vibration'
export type Severity = 'warning' | 'critical'
export type AlertStatus = 'open' | 'acknowledged'

export interface ListResponse<T> {
  count: number
  data: T[]
}


export interface LastReading {
  value: number
  readAt: string
}

export interface Rule {
  id: number
  severity: Severity
  operator: '>' | '<'
  threshold: number
  active: boolean
}

export interface Sensor {
  id: number
  type: SensorType
  unit: string
  lastReading: LastReading | null 
}

export interface SensorWithRules extends Sensor {
  rules: Rule[]
}

export interface Machine {
  id: number
  name: string
  sector: string | null
  operationalStatus: OperationalStatus
  createdAt: string
  alertLevel: AlertLevel
  openAlerts: number
  sensors: Sensor[]
}

// GET /machines/:id devolve a máquina com as regras de cada sensor
export interface MachineDetail extends Omit<Machine, 'sensors'> {
  sensors: SensorWithRules[]
}

// ---------- readings ----------

export interface Reading {
  id: number
  sensorId: number
  value: number
  readAt: string
}

export interface ReadingsQuery {
  sensorId: number
  from?: string // ISO 8601
  to?: string // ISO 8601
  limit?: number
}

// ---------- alerts ----------

export interface Alert {
  id: number
  status: AlertStatus
  severity: Severity
  message: string
  createdAt: string
  acknowledgedAt: string | null
  machine: { id: number; name: string }
  sensor: { id: number; type: SensorType; unit: string }
  rule: { id: number; operator: '>' | '<'; threshold: number }
  reading: { id: number; value: number; readAt: string }
}

export interface AlertsQuery {
  status?: AlertStatus // sem status = todos
  limit?: number
}

// ---------- health ----------

export interface Health {
  status: 'ok'
  database: 'up'
}

// ---------- auth ----------

export interface AuthUser {
  id: number
  email: string
}

export interface LoginResponse {
  token: string
  user: AuthUser
}
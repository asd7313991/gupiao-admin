import request from '@/utils/http'

export interface MonitorIdentity {
  id: number
  session_id: string
  customer_id: number
  ip: string
  peer_ip: string
  ip_source: string
  device: string
  user_agent: string
}

export interface MonitorRequest extends MonitorIdentity {
  source: 'client' | 'server'
  kind: string
  received_at: number
  occurred_at: number
  occurred_at_ms: number
  action: string
  action_label: string
  last_before_offline: boolean
  offline_session_id: number
  path: string
  page: string
  method: string
  http_status: number
  business_code: number
  duration_ms: number
  trace_id: string
  cf_ray: string
}

export interface MonitorSession extends MonitorIdentity {
  online_at: number
  last_seen: number
  offline_at: number
  foreground: boolean
  foreground_at: number
  background_at: number
  last_behavior: MonitorRequest | null
}

export interface MonitorFilters {
  start: number
  end: number
  page: number
  page_size: number
  ip?: string
  session_id?: string
  customer_id?: string
  source?: string
  kind?: string
  category?: string
  state?: string
  trace_id?: string
  action?: string
}

interface MonitorList<T> {
  list: T[]
  total: number
  server_time: number
}

const baseURL = '/server-api/private/admin/platform/monitor'
export const fetchMonitorRequests = (params: MonitorFilters) =>
  request.get<MonitorList<MonitorRequest>>({ url: `${baseURL}/requests`, params })
export const fetchMonitorSessions = (params: MonitorFilters) =>
  request.get<MonitorList<MonitorSession>>({ url: `${baseURL}/sessions`, params })

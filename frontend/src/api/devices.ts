import { apiGet, apiPatch, apiPost } from './client'

export interface AlertRead {
  id: number
  severity: string
  message: string | null
}

export interface DeviceRead {
  id: number
  hostname: string
  ip_address: string
  status: string
  created_at: string
  alerts: AlertRead[]
}

export interface DeviceCreate {
  hostname: string
  ip_address: string
}

export function getDevices(): Promise<DeviceRead[]> {
  return apiGet<DeviceRead[]>('/devices')
}

export function createDevice(device: DeviceCreate): Promise<DeviceRead> {
  return apiPost<DeviceCreate, DeviceRead>('/devices', device)
}

export function updateDeviceStatus(deviceId: number, status: string): Promise<DeviceRead> {
  return apiPatch<DeviceRead>(`/devices/${deviceId}/status?new_status=${encodeURIComponent(status)}`)
}

import { useEffect, useState, type FormEvent } from 'react'
import { createDevice, getDevices, updateDeviceStatus } from './api/devices'
import type { DeviceRead } from './api/devices'
import './Dashboard.css'

function App() {
  const [devices, setDevices] = useState<DeviceRead[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [activeView, setActiveView] = useState<'overview' | 'devices' | 'alerts'>('overview')
  const [hostname, setHostname] = useState('')
  const [ipAddress, setIpAddress] = useState('')

  async function refreshDevices() {
    setLoading(true)
    setError('')
    try {
      setDevices(await getDevices())
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load devices')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void getDevices()
      .then((loadedDevices) => setDevices(loadedDevices))
      .catch((requestError: unknown) => {
        setError(requestError instanceof Error ? requestError.message : 'Unable to load devices')
      })
      .finally(() => setLoading(false))
  }, [])

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      await createDevice({ hostname, ip_address: ipAddress })
      setHostname('')
      setIpAddress('')
      await refreshDevices()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to onboard device')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleStatus(deviceId: number, status: string) {
    setError('')
    try {
      await updateDeviceStatus(deviceId, status)
      await refreshDevices()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to update device')
    }
  }

  const activeDevices = devices.filter((device) => device.status === 'ACTIVE').length
  const maintenanceDevices = devices.filter((device) => device.status === 'MAINTENANCE').length
  const alerts = devices.flatMap((device) =>
    device.alerts.map((alert) => ({ ...alert, hostname: device.hostname, deviceId: device.id })),
  )

  return (
    <div className="netpulse-shell">
      <aside className="sidebar">
        <div className="brand"><span>NP</span><strong>NetPulse</strong></div>
        <nav aria-label="Primary navigation">
          <button className={activeView === 'overview' ? 'active' : ''} onClick={() => setActiveView('overview')}>Overview</button>
          <button className={activeView === 'devices' ? 'active' : ''} onClick={() => setActiveView('devices')}>Devices <span>{devices.length}</span></button>
          <button className={activeView === 'alerts' ? 'active' : ''} onClick={() => setActiveView('alerts')}>Alerts <span>{alerts.length}</span></button>
        </nav>
        <div className="api-status"><span /> API online</div>
      </aside>

      <main className="main-content">
        <header className="page-header">
          <div>
            <p>Operations</p>
            <h1>{activeView === 'overview' ? 'Network overview' : activeView === 'devices' ? 'Devices' : 'Alert history'}</h1>
          </div>
          <button className="primary-button" onClick={() => setActiveView('devices')}>Manage devices</button>
        </header>

        {error && <p className="error" role="alert">{error}</p>}

        {activeView === 'overview' && (
          <>
            <section className="metric-grid" aria-label="Network summary">
              <article><p>Total devices</p><strong>{devices.length}</strong><span>Monitored targets</span></article>
              <article><p>Active</p><strong>{activeDevices}</strong><span>Healthy nodes</span></article>
              <article><p>Maintenance</p><strong>{maintenanceDevices}</strong><span>Under inspection</span></article>
              <article><p>Alerts</p><strong>{alerts.length}</strong><span>Recorded events</span></article>
            </section>

            <section className="panel">
              <div className="panel-heading"><div><p>Live inventory</p><h2>Device overview</h2></div><button onClick={() => setActiveView('devices')}>View all</button></div>
              <DeviceTable devices={devices} loading={loading} onStatusChange={handleStatus} />
            </section>
          </>
        )}

        {activeView === 'devices' && (
          <div className="devices-layout">
            <section className="panel add-device">
              <div className="panel-heading"><div><p>Provision</p><h2>Onboard device</h2></div></div>
              <form onSubmit={handleCreate}>
                <label>Hostname<input value={hostname} onChange={(event) => setHostname(event.target.value)} placeholder="edge-sw-01" minLength={2} required /></label>
                <label>IP address<input value={ipAddress} onChange={(event) => setIpAddress(event.target.value)} placeholder="192.168.10.1" required /></label>
                <button className="primary-button" type="submit" disabled={submitting}>{submitting ? 'Onboarding...' : 'Onboard device'}</button>
              </form>
            </section>
            <section className="panel device-list-panel">
              <div className="panel-heading"><div><p>Inventory</p><h2>All devices</h2></div><span className="count">{devices.length}</span></div>
              <DeviceTable devices={devices} loading={loading} onStatusChange={handleStatus} />
            </section>
          </div>
        )}

        {activeView === 'alerts' && (
          <section className="panel">
            <div className="panel-heading"><div><p>Audit trail</p><h2>Recent alerts</h2></div><span className="count">{alerts.length}</span></div>
            {loading ? <p className="empty-state">Loading alerts...</p> : alerts.length === 0 ? <p className="empty-state">No alerts recorded.</p> : (
              <div className="alert-list">
                {alerts.slice().reverse().map((alert) => (
                  <article key={`${alert.deviceId}-${alert.id}`}><span className={`severity ${alert.severity.toLowerCase()}`}>{alert.severity}</span><div><strong>{alert.hostname}</strong><p>{alert.message}</p></div><time>Device #{alert.deviceId}</time></article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  )
}

function DeviceTable({ devices, loading, onStatusChange }: { devices: DeviceRead[]; loading: boolean; onStatusChange: (id: number, status: string) => void }) {
  if (loading) return <p className="empty-state">Loading devices...</p>
  if (devices.length === 0) return <p className="empty-state">No devices onboarded yet.</p>

  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Device</th><th>IP address</th><th>Status</th><th>Alerts</th><th>Action</th></tr></thead>
        <tbody>{devices.map((device) => (
          <tr key={device.id}>
            <td><strong>{device.hostname}</strong><small>#{device.id}</small></td>
            <td>{device.ip_address}</td>
            <td><span className={`status status-${device.status.toLowerCase()}`}>{device.status}</span></td>
            <td>{device.alerts.length}</td>
            <td><select aria-label={`Status for ${device.hostname}`} value={device.status} onChange={(event) => onStatusChange(device.id, event.target.value)}><option value="ACTIVE">Active</option><option value="MAINTENANCE">Maintenance</option><option value="OFFLINE">Offline</option></select></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}

export default App

import { useState, useEffect } from 'react'
import styles from './DashboardPage.module.css'

interface Container {
  id: string
  name: string
  image: string
  status: string
  state: string
  ports: string
}

interface SystemInfo {
  uptime: string
  memory: { total: string; used: string; percent: number }
  load: string
  disk: { total: string; used: string; available: string; percent: string }
}

export default function DashboardPage() {
  const [time, setTime] = useState(new Date())
  const [containers, setContainers] = useState<Container[]>([])
  const [system, setSystem] = useState<SystemInfo | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [containersRes, systemRes] = await Promise.all([
          fetch('/api/containers'),
          fetch('/api/system'),
        ])
        if (containersRes.ok) {
          const data = await containersRes.json()
          setContainers(data.containers)
        }
        if (systemRes.ok) {
          const data = await systemRes.json()
          setSystem(data)
        }
        setError(null)
      } catch {
        setError('Unable to connect to API')
      }
    }
    fetchData()
    const interval = setInterval(fetchData, 5000)
    return () => clearInterval(interval)
  }, [])

  const runningCount = containers.filter((c) => c.state === 'running').length

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    })
  }

  const stats = system && [
    ['Uptime', system.uptime],
    ['Memory', `${system.memory.percent}%`],
    ['Load', system.load],
    ['Disk', system.disk.percent],
  ]

  return (
    <>
      <h1 className={styles.heading}>Dashboard</h1>
      <p className={styles.now}>
        <time>{formatTime(time)}</time>, {formatDate(time)}.{' '}
        {error
          ? <span className={styles.down}>{error}.</span>
          : `${runningCount} of ${containers.length} containers running.`}
      </p>

      {stats && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>System</h2>
          <dl className={styles.stats}>
            {stats.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {containers.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Containers</h2>
          <ul className={styles.containers}>
            {containers.map((c) => (
              <li key={c.id}>
                {c.name}
                <span className={c.state === 'running' ? styles.up : styles.down}>
                  {c.state === 'running' ? 'running' : 'stopped'}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

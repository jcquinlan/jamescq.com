import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authClient, useSession } from '../lib/auth-client'
import { UMAMI_DISABLED_FLAG } from '../../scripts/analytics'
import styles from './LoginPage.module.css'

export default function LoginPage() {
  const navigate = useNavigate()
  const { data: session } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  // Already signed in: go straight to the dashboard.
  useEffect(() => {
    if (session) navigate('/dashboard', { replace: true })
  }, [session, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const { error: authError } = await authClient.signIn.email({
      email,
      password,
    })

    setLoading(false)

    if (authError) {
      setError(authError.message || 'Invalid email or password')
      return
    }

    // Only the site owner signs in, so stop counting this browser's visits.
    localStorage.setItem(UMAMI_DISABLED_FLAG, '1')
    navigate('/dashboard')
  }

  return (
    <div className={styles.login}>
      <h1 className={styles.heading}>Sign in</h1>
      <form onSubmit={handleSubmit} className={styles.form}>
        <label className={styles.field}>
          Email
          <input
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
          />
        </label>
        <label className={styles.field}>
          Password
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button type="submit" className={`slip ${styles.submit}`} disabled={loading}>
          {loading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}

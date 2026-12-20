import { Outlet, NavLink } from 'react-router-dom'
import { ThemeToggle } from './ui'
import { useTheme } from './hooks/useTheme'
import { useSession, authClient } from './lib/auth-client'
// The same frame as the public pages (layouts/PageLayout.astro), so the
// signed-in pages look like the rest of the site.
import frame from '../styles/PageLayout.module.css'
import styles from './Layout.module.css'

export default function Layout() {
  const { theme, toggleTheme } = useTheme()
  const { data: session } = useSession()

  const handleSignOut = async () => {
    await authClient.signOut()
    // The home page is outside this React app, so this is a full page load.
    window.location.assign('/')
  }

  return (
    <div className={frame.page}>
      <main className={frame.main}>
        <header className={frame.header}>
          <a href="/" className={frame.wordmark} aria-label="jamescq, home">
            {[...'jamescq'].map((letter, i) => <span key={i}>{letter}</span>)}
          </a>
          {/* NavLink marks the current page with aria-current, which the frame styles. */}
          <nav className={frame.nav}>
            {session && (
              <>
                <NavLink to="/journal">Blog posts</NavLink>
                <NavLink to="/dashboard">Dashboard</NavLink>
              </>
            )}
          </nav>
          <div className={frame.buttons}>
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            {session && (
              <button type="button" className={`slip ${styles.signOut}`} onClick={handleSignOut}>
                Sign out
              </button>
            )}
          </div>
        </header>

        <Outlet />
      </main>

      <footer className={frame.footer}>
        <a href="/">jamescq.com</a>
      </footer>
    </div>
  )
}

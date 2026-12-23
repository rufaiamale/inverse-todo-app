import { useEffect, useState } from 'react'
import { ListTodo, LogOut } from 'lucide-react'
import { AuthPage } from './components/AuthPage'
import { ListsWorkspace } from './components/ListsWorkspace'
import { useAuth } from './hooks/useAuth'
import type { AuthMode } from './lib/auth'

function normalizePath(pathname: string): string {
  if (pathname === '/signup') return '/signup'
  if (pathname === '/login') return '/login'
  return '/'
}

function App() {
  const { session, user, loading, isConfigured, signOut } = useAuth()
  const [pathname, setPathname] = useState<string>(() =>
    normalizePath(window.location.pathname),
  )
  const [signingOut, setSigningOut] = useState(false)
  const [logoutError, setLogoutError] = useState<string | null>(null)

  useEffect(() => {
    const handlePopState = () => {
      setPathname(normalizePath(window.location.pathname))
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigate = (nextPath: string, replace = false) => {
    const normalized = normalizePath(nextPath)
    if (window.location.pathname !== normalized) {
      if (replace) {
        window.history.replaceState(null, '', normalized)
      } else {
        window.history.pushState(null, '', normalized)
      }
    }
    setPathname(normalized)
  }

  // Enforce route protection:
  // - Signed-out visitors on protected routes are redirected to /login.
  // - Signed-in users on /login or /signup are redirected to /.
  useEffect(() => {
    if (loading || !isConfigured) return

    if (!session && pathname !== '/login' && pathname !== '/signup') {
      navigate('/login', true)
      return
    }

    if (session && (pathname === '/login' || pathname === '/signup')) {
      navigate('/', true)
    }
  }, [loading, isConfigured, session, pathname])

  if (!isConfigured) {
    return (
      <main className="auth-shell">
        <section className="auth-card" aria-labelledby="config-heading">
          <h1 id="config-heading" className="auth-title">
            Supabase not configured
          </h1>
          <p className="auth-subtitle">
            Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to your
            local <code>.env</code> file, then restart the dev server.
          </p>
        </section>
      </main>
    )
  }

  if (loading) {
    return (
      <main className="auth-shell" aria-busy="true" aria-live="polite">
        <div className="auth-loading">
          <span className="brand-mark">
            <ListTodo size={19} strokeWidth={2.2} />
          </span>
          <span>Checking your session…</span>
        </div>
      </main>
    )
  }

  if (!session || !user) {
    const mode: AuthMode = pathname === '/signup' ? 'signup' : 'login'
    return (
      <AuthPage
        mode={mode}
        onSwitchMode={(nextMode) => navigate(nextMode === 'signup' ? '/signup' : '/login')}
      />
    )
  }

  const userEmail = user.email ?? 'Signed in'
  const avatarInitial = userEmail.charAt(0).toUpperCase() || 'U'

  const handleLogout = async () => {
    if (signingOut) return
    setSigningOut(true)
    setLogoutError(null)
    const error = await signOut()
    setSigningOut(false)
    if (error) {
      setLogoutError(error)
    }
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a
          className="brand"
          href="/"
          aria-label="Daymark home"
          onClick={(event) => {
            event.preventDefault()
            navigate('/')
          }}
        >
          <span className="brand-mark">
            <ListTodo size={19} strokeWidth={2.2} />
          </span>
          <span>
            daymark<span className="brand-period">.</span>
          </span>
        </a>

        <div className="account-controls">
          <div className="account-chip" title={userEmail}>
            <span className="avatar" aria-hidden="true">
              {avatarInitial}
            </span>
            <span className="account-label">{userEmail}</span>
          </div>
          <button
            type="button"
            className="logout-button"
            onClick={handleLogout}
            disabled={signingOut}
          >
            <LogOut size={14} aria-hidden="true" />
            <span>{signingOut ? 'Signing out…' : 'Log out'}</span>
          </button>
        </div>
      </header>

      {logoutError && (
        <div className="topbar-alert" role="alert">
          {logoutError}
        </div>
      )}

      <ListsWorkspace userId={user.id} userEmail={userEmail} />
    </main>
  )
}

export default App

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Camera, ChevronDown, KeyRound, ListTodo, LogOut, Moon, Sun, Trash2 } from 'lucide-react'
import { AuthPage } from './components/AuthPage'
import { ListsWorkspace } from './components/ListsWorkspace'
import { ResetPasswordPage } from './components/ResetPasswordPage'
import { useAuth } from './hooks/useAuth'
import { useTheme } from './hooks/useTheme'
import { MAX_PROFILE_NAME_LENGTH, validateProfileName, type AuthMode } from './lib/auth'
import { createSignedProfilePhotoUrl, removeProfilePhoto, uploadProfilePhoto } from './lib/profilePhotos'

function normalizePath(pathname: string): string {
  if (pathname === '/reset-password') return '/reset-password'
  if (pathname === '/forgot-password') return '/forgot-password'
  if (pathname === '/change-password') return '/change-password'
  if (pathname === '/signup') return '/signup'
  if (pathname === '/login') return '/login'
  return '/'
}

function App() {
  const { session, user, loading, isConfigured, signOut, updateName, isPasswordRecovery } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const [pathname, setPathname] = useState<string>(() =>
    normalizePath(window.location.pathname),
  )
  const [signingOut, setSigningOut] = useState(false)
  const [logoutError, setLogoutError] = useState<string | null>(null)
  const [nameDraft, setNameDraft] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [nameError, setNameError] = useState<string | null>(null)
  const [nameStatus, setNameStatus] = useState<string | null>(null)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [avatarStatus, setAvatarStatus] = useState<string | null>(null)
  const accountMenuRef = useRef<HTMLDetailsElement>(null)
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const storedName = typeof user?.user_metadata?.display_name === 'string'
    ? user.user_metadata.display_name.trim()
    : ''
  const userName = storedName || null

  useEffect(() => {
    let cancelled = false
    setAvatarUrl(null)
    if (!user?.id) return
    void createSignedProfilePhotoUrl(user.id).then((url) => {
      if (!cancelled) setAvatarUrl(url)
    }).catch(() => {
      if (!cancelled) setAvatarUrl(null)
    })
    return () => { cancelled = true }
  }, [user?.id])

  useEffect(() => {
    setNameDraft(storedName)
  }, [storedName])

  useEffect(() => {
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!accountMenuRef.current?.contains(event.target as Node)) {
        if (accountMenuRef.current) accountMenuRef.current.open = false
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && accountMenuRef.current?.open) {
        accountMenuRef.current.open = false
      }
    }
    document.addEventListener('pointerdown', closeOnOutsidePointer)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [])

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

    if (isPasswordRecovery && pathname !== '/reset-password') {
      navigate('/reset-password', true)
      return
    }

    if (!session && pathname !== '/login' && pathname !== '/signup' && pathname !== '/reset-password' && pathname !== '/forgot-password') {
      navigate('/login', true)
      return
    }

    if (session && !isPasswordRecovery && (pathname === '/login' || pathname === '/signup' || pathname === '/forgot-password')) {
      navigate('/', true)
    }
  }, [loading, isConfigured, session, pathname, isPasswordRecovery])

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

  if (pathname === '/reset-password' || pathname === '/forgot-password' || pathname === '/change-password') {
    const changePassword = pathname === '/change-password'
    return <ResetPasswordPage recovery={isPasswordRecovery} changePassword={changePassword} theme={theme} onToggleTheme={toggleTheme} onBackToLogin={() => navigate('/')} onComplete={() => navigate('/')} />
  }

  if (!session || !user) {
    const mode: AuthMode = pathname === '/signup' ? 'signup' : 'login'
    return (
      <AuthPage
        mode={mode}
        onSwitchMode={(nextMode) => navigate(nextMode === 'signup' ? '/signup' : '/login')}
        theme={theme}
        onToggleTheme={toggleTheme}
        onForgotPassword={() => navigate('/forgot-password')}
      />
    )
  }

  const userEmail = user.email ?? 'Signed in'
  const avatarInitial = userName?.charAt(0).toUpperCase() || 'U'

  const handleSaveName = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (savingName) return
    const validationError = validateProfileName(nameDraft)
    if (validationError) {
      setNameError(validationError)
      setNameStatus(null)
      return
    }
    setSavingName(true)
    setNameError(null)
    setNameStatus(null)
    const error = await updateName(nameDraft)
    setSavingName(false)
    if (error) {
      setNameError(error)
      return
    }
    setNameStatus('Name updated.')
  }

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

  const handleAvatarSelection = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file || avatarBusy) return
    setAvatarBusy(true)
    setAvatarError(null)
    setAvatarStatus(null)
    try {
      await uploadProfilePhoto(user.id, file)
      setAvatarUrl(await createSignedProfilePhotoUrl(user.id))
      setAvatarStatus('Profile photo updated.')
    } catch (error) {
      setAvatarError(error instanceof Error ? error.message : 'Could not update your profile photo.')
    } finally {
      setAvatarBusy(false)
    }
  }

  const handleAvatarRemoval = async () => {
    if (avatarBusy) return
    setAvatarBusy(true)
    setAvatarError(null)
    setAvatarStatus(null)
    try {
      await removeProfilePhoto(user.id)
      setAvatarUrl(null)
      setAvatarStatus('Profile photo removed.')
    } catch (error) {
      setAvatarError(error instanceof Error ? error.message : 'Could not remove your profile photo.')
    } finally {
      setAvatarBusy(false)
    }
  }

  return (
    <main className="page-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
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
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
          </button>
          <details ref={accountMenuRef} className="account-menu">
            <summary className="account-chip" aria-label={`Account menu for ${userName ?? userEmail}`}>
              <span className="avatar" aria-hidden="true">
                {avatarUrl ? <img className="avatar-image" src={avatarUrl} alt="" onError={() => setAvatarUrl(null)} /> : avatarInitial}
              </span>
              <span className="account-label">{userName ?? 'Add your name'}</span>
              <ChevronDown className="account-chevron" size={14} aria-hidden="true" />
            </summary>
            <div className="account-menu-panel">
              <p className="account-menu-email">{userEmail}</p>
              <input
                ref={avatarInputRef}
                className="sr-only"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => void handleAvatarSelection(event)}
                aria-label="Choose a profile photo"
              />
              <button
                type="button"
                className="account-menu-action"
                onClick={() => avatarInputRef.current?.click()}
                disabled={avatarBusy}
              >
                <Camera size={15} aria-hidden="true" />
                {avatarBusy ? 'Updating photo…' : avatarUrl ? 'Change photo' : 'Add photo'}
              </button>
              {avatarUrl && (
                <button type="button" className="account-menu-action" onClick={() => void handleAvatarRemoval()} disabled={avatarBusy}>
                  <Trash2 size={15} aria-hidden="true" /> Remove photo
                </button>
              )}
              <p className="avatar-help">JPEG, PNG, or WebP · up to 5 MB</p>
              {avatarError && <p className="profile-name-feedback is-error" role="alert">{avatarError}</p>}
              {avatarStatus && <p className="profile-name-feedback" role="status">{avatarStatus}</p>}
              <form className="profile-name-form" onSubmit={handleSaveName} noValidate>
                <label htmlFor="profile-name">Your name</label>
                <input
                  id="profile-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  maxLength={MAX_PROFILE_NAME_LENGTH + 10}
                  value={nameDraft}
                  onChange={(event) => {
                    setNameDraft(event.target.value)
                    setNameError(null)
                    setNameStatus(null)
                  }}
                  disabled={savingName}
                  aria-invalid={Boolean(nameError)}
                  aria-describedby={nameError ? 'profile-name-error' : nameStatus ? 'profile-name-status' : undefined}
                />
                {nameError && <span id="profile-name-error" className="profile-name-feedback is-error" role="alert">{nameError}</span>}
                {nameStatus && <span id="profile-name-status" className="profile-name-feedback" role="status">{nameStatus}</span>}
                <button type="submit" className="account-menu-action" disabled={savingName}>
                  {savingName ? 'Saving…' : userName ? 'Save name' : 'Add name'}
                </button>
              </form>
              <button type="button" className="account-menu-action" onClick={() => navigate('/change-password')}>
                <KeyRound size={15} aria-hidden="true" /> Change password
              </button>
            </div>
          </details>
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

      <ListsWorkspace userId={user.id} />
    </main>
  )
}

export default App

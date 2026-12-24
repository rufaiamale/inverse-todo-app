import { useState, type FormEvent } from 'react'
import { ListTodo, Moon, Sun } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import {
  MAX_PROFILE_NAME_LENGTH,
  validateAuthInput,
  validateProfileName,
  type AuthMode,
} from '../lib/auth'
import type { Theme } from '../hooks/useTheme'

interface AuthPageProps {
  mode: AuthMode
  onSwitchMode: (nextMode: AuthMode) => void
  theme: Theme
  onToggleTheme: () => void
  onForgotPassword: () => void
}

export function AuthPage({ mode, onSwitchMode, theme, onToggleTheme, onForgotPassword }: AuthPageProps) {
  const { signIn, signUp } = useAuth()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const isSignup = mode === 'signup'

  const handleModeChange = (nextMode: AuthMode) => {
    if (submitting || nextMode === mode) return
    setErrorMessage(null)
    setStatusMessage(null)
    onSwitchMode(nextMode)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    const validationError = validateAuthInput(email, password, mode)
    const nameError = isSignup ? validateProfileName(name) : null
    if (nameError || validationError) {
      setErrorMessage(nameError ?? validationError)
      setStatusMessage(null)
      return
    }

    setSubmitting(true)
    setErrorMessage(null)
    setStatusMessage(null)

    const result = isSignup
      ? await signUp(email, password, name)
      : await signIn(email, password)

    setSubmitting(false)

    if (result.error) {
      setErrorMessage(result.error)
      return
    }

    if (isSignup && result.needsEmailConfirmation) {
      setStatusMessage(
        'Account created. Check your email for a confirmation link, then sign in.',
      )
      setPassword('')
    }
  }

  return (
    <main className="auth-shell">
      <div className="auth-topbar">
        <div className="auth-brand">
          <span className="brand-mark">
            <ListTodo size={19} strokeWidth={2.2} />
          </span>
          <span>
            daymark<span className="brand-period">.</span>
          </span>
        </div>
        <button
          type="button"
          className="theme-toggle-btn"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
        </button>
      </div>

      <section className="auth-card" aria-labelledby="auth-heading">
        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={!isSignup}
            className={`auth-tab${!isSignup ? ' is-active' : ''}`}
            onClick={() => handleModeChange('login')}
            disabled={submitting}
          >
            Log in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isSignup}
            className={`auth-tab${isSignup ? ' is-active' : ''}`}
            onClick={() => handleModeChange('signup')}
            disabled={submitting}
          >
            Sign up
          </button>
        </div>

        <h1 id="auth-heading" className="auth-title">
          {isSignup ? 'Create your account' : 'Welcome back'}
        </h1>
        <p className="auth-subtitle">
          {isSignup
            ? 'Keep your lists synced across every device.'
            : 'Sign in to view and manage your lists.'}
        </p>

        {errorMessage && (
          <div id="auth-error" className="auth-alert is-error" role="alert">
            {errorMessage}
          </div>
        )}

        {statusMessage && (
          <div className="auth-alert is-success" role="status">
            {statusMessage}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {isSignup && (
            <div className="auth-field">
              <label htmlFor="auth-name">Name</label>
              <input
                id="auth-name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Your name"
                maxLength={MAX_PROFILE_NAME_LENGTH + 10}
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-invalid={Boolean(errorMessage)}
                aria-describedby={errorMessage ? 'auth-error' : undefined}
                disabled={submitting}
                required
              />
            </div>
          )}
          <div className="auth-field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(errorMessage)}
              aria-describedby={errorMessage ? 'auth-error' : undefined}
              disabled={submitting}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              placeholder={isSignup ? 'At least 6 characters' : 'Enter your password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(errorMessage)}
              aria-describedby={errorMessage ? 'auth-error' : undefined}
              disabled={submitting}
              required
            />
          </div>

          <button className="auth-submit" type="submit" disabled={submitting}>
            {submitting
              ? isSignup
                ? 'Creating account…'
                : 'Signing in…'
              : isSignup
                ? 'Create account'
                : 'Log in'}
          </button>
        </form>

        {!isSignup && (
          <p className="auth-switch auth-forgot">
            <button type="button" className="auth-link" onClick={onForgotPassword}>
              Forgot password?
            </button>
          </p>
        )}

        <p className="auth-switch">
          {isSignup ? 'Already have an account? ' : 'Need an account? '}
          <button
            type="button"
            className="auth-link"
            onClick={() => handleModeChange(isSignup ? 'login' : 'signup')}
            disabled={submitting}
          >
            {isSignup ? 'Log in' : 'Sign up'}
          </button>
        </p>
      </section>
    </main>
  )
}

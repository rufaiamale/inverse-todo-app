import { useState, type FormEvent } from 'react'
import { ArrowLeft, ListTodo, Moon, Sun } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { MIN_PASSWORD_LENGTH } from '../lib/auth'
import type { Theme } from '../hooks/useTheme'

interface ResetPasswordPageProps {
  recovery: boolean
  changePassword: boolean
  theme: Theme
  onToggleTheme: () => void
  onBackToLogin: () => void
  onComplete: () => void
}

export function ResetPasswordPage({
  recovery,
  changePassword,
  theme,
  onToggleTheme,
  onBackToLogin,
  onComplete,
}: ResetPasswordPageProps) {
  const { sendPasswordReset, updatePassword } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const isPasswordForm = recovery || changePassword

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    setErrorMessage(null)
    setStatusMessage(null)

    if (isPasswordForm) {
      if (password.length < MIN_PASSWORD_LENGTH) {
        setErrorMessage(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
        return
      }
      if (password !== confirmation) {
        setErrorMessage('Passwords do not match.')
        return
      }
      setSubmitting(true)
      const error = await updatePassword(password)
      setSubmitting(false)
      if (error) {
        setErrorMessage(error)
        return
      }
      onComplete()
      return
    }

    if (!email.trim()) {
      setErrorMessage('Please enter your email address.')
      return
    }
    setSubmitting(true)
    const redirectTo = `${window.location.origin}/reset-password`
    const error = await sendPasswordReset(email, redirectTo)
    setSubmitting(false)
    if (error) {
      setErrorMessage(error)
      return
    }
    setStatusMessage('If an account exists for that email, a password reset link is on its way.')
  }

  const heading = recovery
    ? 'Set a new password'
    : changePassword
      ? 'Change your password'
      : 'Reset your password'

  return (
    <main className="auth-shell">
      <div className="auth-topbar">
        <div className="auth-brand">
          <span className="brand-mark">
            <ListTodo size={19} strokeWidth={2.2} />
          </span>
          <span>daymark<span className="brand-period">.</span></span>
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

      <section className="auth-card" aria-labelledby="reset-heading">
        <h1 id="reset-heading" className="auth-title">{heading}</h1>
        <p className="auth-subtitle">
          {isPasswordForm
            ? 'Choose a new password for your Daymark account.'
            : 'Enter your account email and we’ll send a password reset link.'}
        </p>

        {errorMessage && <div className="auth-alert is-error" role="alert">{errorMessage}</div>}
        {statusMessage && <div className="auth-alert is-success" role="status">{statusMessage}</div>}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {isPasswordForm ? (
            <>
              <div className="auth-field">
                <label htmlFor="new-password">New password</label>
                <input
                  id="new-password"
                  name="new-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={submitting}
                  required
                />
              </div>
              <div className="auth-field">
                <label htmlFor="confirm-password">Confirm new password</label>
                <input
                  id="confirm-password"
                  name="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Enter the new password again"
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  disabled={submitting}
                  required
                />
              </div>
            </>
          ) : (
            <div className="auth-field">
              <label htmlFor="reset-email">Email</label>
              <input
                id="reset-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={submitting}
                required
              />
            </div>
          )}

          <button className="auth-submit" type="submit" disabled={submitting}>
            {submitting
              ? 'Please wait…'
              : isPasswordForm
                ? 'Save new password'
                : 'Send reset link'}
          </button>
        </form>

        <p className="auth-switch">
          <button type="button" className="auth-link" onClick={onBackToLogin}>
            <ArrowLeft size={13} aria-hidden="true" />
            {changePassword ? 'Back to dashboard' : 'Back to log in'}
          </button>
        </p>
      </section>
    </main>
  )
}

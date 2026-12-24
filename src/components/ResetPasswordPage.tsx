import { useState, type FormEvent } from 'react'
import { ArrowLeft, ListTodo, Moon, Sun } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import type { Theme } from '../hooks/useTheme'

interface ResetPasswordPageProps {
  recovery: boolean
  theme: Theme
  onToggleTheme: () => void
  onBackToLogin: () => void
  onComplete: () => void
}

export function ResetPasswordPage({ recovery, theme, onToggleTheme, onBackToLogin, onComplete }: ResetPasswordPageProps) {
  const { sendPasswordReset, updatePassword } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    setError(null)
    setStatus(null)

    if (!recovery) {
      const trimmedEmail = email.trim()
      if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setError('Enter a valid email address.')
        return
      }
      setBusy(true)
      const result = await sendPasswordReset(trimmedEmail, `${window.location.origin}/reset-password`)
      setBusy(false)
      if (result) setError(result)
      else setStatus('If an account exists for that email, a password reset link is on its way.')
      return
    }

    if (password.length < 6) {
      setError('Your password must be at least 6 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }
    setBusy(true)
    const result = await updatePassword(password)
    setBusy(false)
    if (result) setError(result)
    else {
      setStatus('Your password has been updated. You can now sign in.')
      setPassword('')
      setConfirmPassword('')
    }
  }

  return (
    <main className="auth-shell">
      <div className="auth-topbar">
        <div className="auth-brand"><span className="brand-mark"><ListTodo size={19} /></span><span>daymark<span className="brand-period">.</span></span></div>
        <button type="button" className="theme-toggle-btn" onClick={onToggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </div>
      <section className="auth-card" aria-labelledby="reset-heading">
        <button type="button" className="auth-link reset-back" onClick={onBackToLogin}><ArrowLeft size={14} /> Back to log in</button>
        <h1 id="reset-heading" className="auth-title">{recovery ? 'Set a new password' : 'Reset your password'}</h1>
        <p className="auth-subtitle">{recovery ? 'Choose a new password for your account.' : 'We’ll email you a secure link to choose a new password.'}</p>
        {error && <div id="reset-error" className="auth-alert is-error" role="alert">{error}</div>}
        {status && <div className="auth-alert is-success" role="status">{status}</div>}
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {!recovery ? (
            <div className="auth-field"><label htmlFor="reset-email">Email</label><input id="reset-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? 'reset-error' : undefined} disabled={busy} required /></div>
          ) : (
            <>
              <div className="auth-field"><label htmlFor="reset-password">New password</label><input id="reset-password" type="password" autoComplete="new-password" placeholder="At least 6 characters" value={password} onChange={(event) => setPassword(event.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? 'reset-error' : undefined} disabled={busy} required /></div>
              <div className="auth-field"><label htmlFor="confirm-password">Confirm new password</label><input id="confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} disabled={busy} required /></div>
            </>
          )}
          <button className="auth-submit" type="submit" disabled={busy || Boolean(status && recovery)}>{busy ? 'Please wait…' : recovery ? 'Update password' : 'Send reset link'}</button>
        </form>
        {status && !recovery && <button type="button" className="auth-link reset-return" onClick={onBackToLogin}>Return to log in</button>}
        {status && recovery && <button type="button" className="auth-link reset-return" onClick={onComplete}>Continue to Daymark</button>}
      </section>
    </main>
  )
}

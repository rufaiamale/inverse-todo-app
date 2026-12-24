import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthPage } from './AuthPage'

const authMocks = vi.hoisted(() => ({
  signIn: vi.fn(),
  signUp: vi.fn(),
}))

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => authMocks,
}))

describe('AuthPage', () => {
  beforeEach(() => {
    authMocks.signIn.mockResolvedValue({ error: null })
    authMocks.signUp.mockResolvedValue({ error: null })
  })

  it('shows the login form and forgot-password action', () => {
    render(
      <AuthPage mode="login" onSwitchMode={vi.fn()} onForgotPassword={vi.fn()} theme="light" onToggleTheme={vi.fn()} />,
    )
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Forgot password?' })).toBeInTheDocument()
  })

  it('shows inline validation before submitting empty credentials', () => {
    render(
      <AuthPage mode="login" onSwitchMode={vi.fn()} onForgotPassword={vi.fn()} theme="light" onToggleTheme={vi.fn()} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter your email address.')
    expect(authMocks.signIn).not.toHaveBeenCalled()
  })
})

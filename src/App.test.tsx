import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

const appMocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  updateName: vi.fn(),
  toggleTheme: vi.fn(),
  theme: 'dark' as 'dark' | 'light',
  authenticated: true,
}))

vi.mock('./hooks/useAuth', () => ({
  useAuth: () => ({
    session: appMocks.authenticated ? { user: { id: 'user-1' } } : null,
    user: appMocks.authenticated ? { id: 'user-1', email: 'person@example.test', user_metadata: { display_name: 'Person' } } : null,
    loading: false,
    isConfigured: true,
    signOut: appMocks.signOut,
    updateName: appMocks.updateName,
    isPasswordRecovery: false,
  }),
}))

vi.mock('./hooks/useTheme', () => ({
  useTheme: () => ({ theme: appMocks.theme, toggleTheme: appMocks.toggleTheme }),
}))

vi.mock('./components/ListsWorkspace', () => ({
  ListsWorkspace: () => <div>Workspace</div>,
}))

vi.mock('./lib/profilePhotos', () => ({
  createSignedProfilePhotoUrl: vi.fn().mockResolvedValue(null),
  removeProfilePhoto: vi.fn(),
  uploadProfilePhoto: vi.fn(),
}))

describe('App account controls', () => {
  beforeEach(() => {
    appMocks.signOut.mockReset().mockResolvedValue(null)
    appMocks.updateName.mockReset().mockResolvedValue(null)
    appMocks.toggleTheme.mockReset()
    appMocks.theme = 'dark'
    appMocks.authenticated = true
    window.history.replaceState(null, '', '/')
  })

  it('opens logout confirmation and cancel leaves the session signed in', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
    expect(screen.getByRole('dialog', { name: 'Log out of Inverse Tasks?' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(appMocks.signOut).not.toHaveBeenCalled()
    expect(screen.getByText('Workspace')).toBeInTheDocument()
  })

  it('closes the confirmation with Escape or backdrop without signing out', () => {
    const { rerender } = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
    const backdrop = document.querySelector('.logout-confirm-backdrop')!
    fireEvent.mouseDown(backdrop, { target: backdrop })
    rerender(<App />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(appMocks.signOut).not.toHaveBeenCalled()
  })

  it('does not reopen logout confirmation after signing out and signing in again', () => {
    const { rerender } = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
    appMocks.authenticated = false
    window.history.replaceState(null, '', '/login')
    rerender(<App />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    appMocks.authenticated = true
    window.history.replaceState(null, '', '/')
    rerender(<App />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('confirms logout and reports a sign-out failure', async () => {
    appMocks.signOut.mockResolvedValueOnce('Could not sign out.')
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
    fireEvent.click(screen.getByRole('dialog').querySelector('.logout-confirm-submit')!)
    await waitFor(() => expect(appMocks.signOut).toHaveBeenCalledTimes(1))
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not sign out.')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows the active theme and updates the control action label after a toggle', () => {
    const { rerender } = render(<App />)
    expect(screen.getByText('Dark mode')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Switch to light mode' })).toHaveAttribute('title', 'Switch to light mode')
    fireEvent.click(screen.getByRole('button', { name: 'Switch to light mode' }))
    expect(appMocks.toggleTheme).toHaveBeenCalledOnce()
    appMocks.theme = 'light'
    rerender(<App />)
    expect(screen.getByText('Light mode')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Switch to dark mode' })).toHaveAttribute('title', 'Switch to dark mode')
  })
})

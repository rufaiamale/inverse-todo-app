import type { AuthError } from '@supabase/supabase-js'

export type AuthMode = 'login' | 'signup'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const MIN_PASSWORD_LENGTH = 6
export const MAX_PROFILE_NAME_LENGTH = 80

export function validateProfileName(name: string): string | null {
  const trimmed = name.trim()
  if (!trimmed) return 'Please enter your name.'
  if (trimmed.length > MAX_PROFILE_NAME_LENGTH) {
    return `Name must be ${MAX_PROFILE_NAME_LENGTH} characters or fewer.`
  }
  return null
}

export function validateAuthInput(
  email: string,
  password: string,
  mode: AuthMode,
): string | null {
  const trimmedEmail = email.trim()

  if (!trimmedEmail) {
    return 'Please enter your email address.'
  }

  if (!EMAIL_PATTERN.test(trimmedEmail)) {
    return 'Please enter a valid email address.'
  }

  if (!password) {
    return 'Please enter your password.'
  }

  if (mode === 'signup' && password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  }

  return null
}

export function formatAuthError(error: AuthError | Error | unknown, mode: AuthMode): string {
  const message =
    error instanceof Error ? error.message : typeof error === 'string' ? error : ''
  const lower = message.toLowerCase()

  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please try again.'
  }

  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email address before signing in.'
  }

  if (
    lower.includes('user already registered') ||
    lower.includes('already been registered') ||
    lower.includes('already exists')
  ) {
    return 'An account with this email already exists. Try signing in instead.'
  }

  if (lower.includes('password should be at least')) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  }

  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts. Please wait a moment and try again.'
  }

  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Unable to reach the authentication service. Check your connection and try again.'
  }

  if (message) {
    return message
  }

  return mode === 'signup'
    ? 'Could not create your account. Please try again.'
    : 'Could not sign in. Please try again.'
}

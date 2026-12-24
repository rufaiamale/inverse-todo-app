import { describe, expect, it } from 'vitest'
import { formatAuthError, validateAuthInput } from './auth'

describe('validateAuthInput', () => {
  it('rejects a missing or malformed email', () => {
    expect(validateAuthInput('  ', 'secret1', 'login')).toBe('Please enter your email address.')
    expect(validateAuthInput('not-an-email', 'secret1', 'login')).toBe('Please enter a valid email address.')
  })

  it('requires a password and enforces the signup minimum', () => {
    expect(validateAuthInput('person@example.com', '', 'login')).toBe('Please enter your password.')
    expect(validateAuthInput('person@example.com', '12345', 'signup')).toBe('Password must be at least 6 characters.')
    expect(validateAuthInput('person@example.com', '12345', 'login')).toBeNull()
  })

  it('accepts trimmed valid signup input', () => {
    expect(validateAuthInput(' person@example.com ', '123456', 'signup')).toBeNull()
  })

  it('translates common sign-in errors', () => {
    expect(formatAuthError(new Error('Invalid login credentials'), 'login')).toBe(
      'Incorrect email or password. Please try again.',
    )
  })
})

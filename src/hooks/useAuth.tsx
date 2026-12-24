import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { formatAuthError } from '../lib/auth'

interface AuthResult {
  error: string | null
  needsEmailConfirmation?: boolean
}

interface AuthContextValue {
  session: Session | null
  user: User | null
  loading: boolean
  isConfigured: boolean
  signIn: (email: string, password: string) => Promise<AuthResult>
  signUp: (email: string, password: string, name: string) => Promise<AuthResult>
  updateName: (name: string) => Promise<string | null>
  signOut: () => Promise<string | null>
  sendPasswordReset: (email: string, redirectTo: string) => Promise<string | null>
  updatePassword: (password: string) => Promise<string | null>
  isPasswordRecovery: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured)
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false)

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }

    let active = true

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return
        if (!error) {
          setSession(data.session)
        }
        setLoading(false)
      })
      .catch(() => {
        if (!active) return
        setLoading(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      if (event === 'PASSWORD_RECOVERY') setIsPasswordRecovery(true)
      setLoading(false)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const signIn = async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase) {
      return { error: 'Supabase is not configured in this environment.' }
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (error) {
      return { error: formatAuthError(error, 'login') }
    }

    return { error: null }
  }

  const signUp = async (email: string, password: string, name: string): Promise<AuthResult> => {
    if (!supabase) {
      return { error: 'Supabase is not configured in this environment.' }
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { display_name: name.trim() } },
    })

    if (error) {
      return { error: formatAuthError(error, 'signup') }
    }

    // Supabase returns a user with an empty identities array when email
    // confirmation is enabled and an account with this email already exists.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        error: 'An account with this email already exists. Try signing in instead.',
      }
    }

    return {
      error: null,
      needsEmailConfirmation: !data.session,
    }
  }

  const updateName = async (name: string): Promise<string | null> => {
    if (!supabase) return 'Supabase is not configured in this environment.'
    const { data, error } = await supabase.auth.updateUser({
      data: { display_name: name.trim() },
    })
    if (error) return formatAuthError(error, 'login')
    setSession((current) => current ? { ...current, user: data.user } : current)
    return null
  }

  const signOut = async (): Promise<string | null> => {
    if (!supabase) {
      return 'Supabase is not configured in this environment.'
    }

    const { error } = await supabase.auth.signOut()
    if (error) {
      return formatAuthError(error, 'login')
    }

    return null
  }

  const sendPasswordReset = async (email: string, redirectTo: string): Promise<string | null> => {
    if (!supabase) return 'Supabase is not configured in this environment.'
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo })
    return error ? formatAuthError(error, 'login') : null
  }

  const updatePassword = async (password: string): Promise<string | null> => {
    if (!supabase) return 'Supabase is not configured in this environment.'
    const { error } = await supabase.auth.updateUser({ password })
    if (error) return formatAuthError(error, 'login')
    setIsPasswordRecovery(false)
    return null
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
        isConfigured: isSupabaseConfigured,
        signIn,
        signUp,
        updateName,
        signOut,
        sendPasswordReset,
        updatePassword,
        isPasswordRecovery,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return ctx
}

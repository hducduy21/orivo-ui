import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react'
import axios from 'axios'
import { isAccountCode, loginThrottleOf, type LogoutReason } from '../api/client'
import { authApi, type AuthResponse, type GooglePreferences, type SignupPreferences } from '../api/auth'
import type { CustomerCountry } from '../api/types'
import { errorCodeOf, fieldErrorsOf } from '../data/authRules'
import { consumeReturnTo } from './returnTo'
import { getSession, setSession, clearSession, type AuthSession } from './session'

type RegisterInput = { email: string; password: string; fullName: string; phone?: string; companyName?: string; privacyPolicyAccepted: boolean } & SignupPreferences

interface AuthContextValue {
  session: AuthSession | null
  login: (email: string, password: string) => Promise<{ success: boolean; message: string; throttledMinutes?: number | null; accountCode?: LogoutReason; code?: string }>
  register: (data: RegisterInput) => Promise<{ success: boolean; message: string; code?: string; fieldErrors?: Record<string, string> }>
  loginWithGoogle: (code: string, redirectUri: string, privacyPolicyAccepted: boolean, preferences?: GooglePreferences) => Promise<{ success: boolean; message: string; code?: string }>
  /** US-126: keeps the stored session in step with a saved (and therefore confirmed) country. */
  updateCountry: (country: CustomerCountry) => void
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function toSession(data: AuthResponse): AuthSession {
  return {
    token: data.token,
    refreshToken: data.refreshToken,
    userId: data.userId,
    email: data.email,
    fullName: data.fullName,
    role: data.role,
    country: data.country,
    countryConfirmed: data.countryConfirmed,
  }
}

function extractMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    return (err.response?.data as { message?: string })?.message ?? fallback
  }
  return fallback
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<AuthSession | null>(getSession)

  useEffect(() => {
    const handleForceLogout = () => setSessionState(null)
    window.addEventListener('auth:logout', handleForceLogout)
    return () => window.removeEventListener('auth:logout', handleForceLogout)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    try {
      const result = await authApi.login(email, password)
      if (result.success && result.data) {
        const s = toSession(result.data)
        setSession(s)
        setSessionState(s)
      }
      return { success: result.success, message: result.message }
    } catch (err) {
      const throttle = loginThrottleOf(err)
      const code = axios.isAxiosError(err) && err.response?.status === 403
        ? (err.response.data as { code?: unknown } | undefined)?.code
        : undefined
      return {
        success: false,
        message: extractMessage(err, 'Login failed. Please try again.'),
        code: errorCodeOf(err),
        ...(throttle ? { throttledMinutes: throttle.minutes } : {}),
        ...(isAccountCode(code) ? { accountCode: code } : {}),
      }
    }
  }, [])

  const register = useCallback(async (data: RegisterInput) => {
    try {
      const result = await authApi.register(data)
      if (result.success && result.data) {
        const s = toSession(result.data)
        setSession(s)
        setSessionState(s)
      }
      return { success: result.success, message: result.message }
    } catch (err) {
      return { success: false, message: extractMessage(err, 'Registration failed. Please try again.'), code: errorCodeOf(err), fieldErrors: fieldErrorsOf(err) }
    }
  }, [])

  const loginWithGoogle = useCallback(async (code: string, redirectUri: string, privacyPolicyAccepted: boolean, preferences?: GooglePreferences) => {
    try {
      const result = await authApi.googleAuth(code, redirectUri, privacyPolicyAccepted, preferences)
      if (result.success && result.data) {
        const s = toSession(result.data)
        setSession(s)
        setSessionState(s)
      }
      return { success: result.success, message: result.message }
    } catch (err) {
      return { success: false, message: extractMessage(err, 'Google authentication failed. Please try again.'), code: errorCodeOf(err) }
    }
  }, [])

  const updateCountry = useCallback((country: CustomerCountry) => {
    // Read from storage: the tokens there may be newer than the ones in state (refresh).
    const current = getSession()
    if (!current || (current.country === country && current.countryConfirmed !== false)) return
    const next = { ...current, country, countryConfirmed: true }
    setSession(next)
    setSessionState(next)
  }, [])

  const logout = useCallback(async () => {
    const current = getSession()
    if (current?.refreshToken) {
      await authApi.logout(current.refreshToken).catch(() => {})
    }
    clearSession()
    consumeReturnTo()
    setSessionState(null)
  }, [])

  return (
    <AuthContext.Provider value={{ session, login, register, loginWithGoogle, updateCountry, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components -- hook co-located with its provider; splitting would touch every importer (only dev fast-refresh is affected)
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

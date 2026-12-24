import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { userApi } from '../api/user'
import type { CustomerCountry } from '../api/types'
import { CountryModal } from '../components/CountryModal'
import type { TFn } from '../data/i18n'
import { useAuth } from './AuthContext'
import { CountryGateContext } from './countryGateContext'

/** Screens of a signed-in user; the public pages and the Google callback are left alone. */
const SIGNED_IN_PATHS = /^\/(app|admin|project-invite)(\/|$)/

export function CountryGate({ t, children }: { t: TFn; children: ReactNode }) {
  const { session, updateCountry, logout } = useAuth()
  const { pathname } = useLocation()
  const [requestedBy, setRequestedBy] = useState<string | null>(null)
  const waiters = useRef<((country: CustomerCountry | null) => void)[]>([])
  const userId = session?.userId

  const settle = useCallback((country: CustomerCountry | null) => {
    waiters.current.splice(0).forEach((resolve) => resolve(country))
  }, [])

  // Signed out meanwhile: nobody will answer.
  useEffect(() => {
    if (!userId) settle(null)
  }, [userId, settle])

  const requireCountry = useCallback(() => {
    if (!userId) return Promise.resolve(null)
    setRequestedBy(userId)
    return new Promise<CustomerCountry | null>((resolve) => waiters.current.push(resolve))
  }, [userId])

  const open =
    !!userId &&
    (requestedBy === userId ||
      (session?.countryConfirmed === false && SIGNED_IN_PATHS.test(pathname)))

  async function save(country: CustomerCountry) {
    const result = await userApi.confirmCountry(country)
    if (!result.success) throw new Error(result.message)
    updateCountry(country)
    setRequestedBy(null)
    settle(country)
  }

  async function signOut() {
    setRequestedBy(null)
    await logout()
  }

  return (
    <CountryGateContext.Provider value={requireCountry}>
      {children}
      {open && <CountryModal t={t} onSave={save} onSignOut={signOut} />}
    </CountryGateContext.Provider>
  )
}

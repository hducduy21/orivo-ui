import type { CustomerCountry } from '../api/types'

export interface AuthSession {
  token: string
  refreshToken: string
  userId: string
  email: string
  fullName: string
  role: 'ADMIN' | 'CUSTOMER'
  country?: CustomerCountry
  /** US-126: `false` until a Google account chooses its country; missing = confirmed. */
  countryConfirmed?: boolean
}

const KEY = 'orivo_session'

/** The country that may drive defaults: a provisional one does not. */
export function confirmedCountry(session: AuthSession | null): CustomerCountry | undefined {
  return session?.countryConfirmed === false ? undefined : session?.country
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim() !== ''
}

/**
 * BUG-066: a stored session is usable only with a refresh token. The access token may be
 * missing or expired (the route guard then refreshes before rendering), but a value like
 * `{"role":"ADMIN"}` is not a session. The role is UX only; the backend decides access.
 */
export function isStoredSession(v: unknown): v is AuthSession {
  if (!v || typeof v !== 'object') return false
  const s = v as Record<string, unknown>
  return (
    isNonEmptyString(s.refreshToken) &&
    (s.token === undefined || s.token === null || typeof s.token === 'string')
  )
}

/** `true` when the JWT `exp` has passed, `false` when it has not, `null` when not decodable. */
export function isJwtExpired(token: string): boolean | null {
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    const { exp } = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as {
      exp?: unknown
    }
    return typeof exp === 'number' ? exp * 1000 <= Date.now() : null
  } catch {
    return null
  }
}

/**
 * The access token can be sent as is: present and not past its `exp`. A token that is not a
 * decodable JWT is left to the server (its 401 triggers the normal refresh).
 */
export function hasUsableAccessToken(session: AuthSession): boolean {
  if (!isNonEmptyString(session.token)) return false
  return isJwtExpired(session.token) !== true
}

/** Returns the stored session, or `null` (and removes the entry) when it is malformed. */
export function getSession(): AuthSession | null {
  let raw: string | null
  try {
    raw = localStorage.getItem(KEY)
  } catch {
    return null
  }
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (isStoredSession(parsed)) return parsed
  } catch {
    // fall through: not JSON
  }
  clearSession()
  return null
}

export function setSession(session: AuthSession): void {
  localStorage.setItem(KEY, JSON.stringify(session))
}

export function clearSession(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // storage unavailable: nothing to clear
  }
}

/**
 * US-105: the invite page a visitor comes back to after registering or logging in. Kept in
 * `sessionStorage` so it survives screen switching, reloads and the Google round trip.
 */
const KEY = 'orivo_return_to'
export const RETURN_TO_TTL_MS = 30 * 60 * 1000

/** Allowlist: the invite page with its token in the fragment, nothing else. */
const ALLOWED = /^\/project-invite(#[A-Za-z0-9._~%=+-]*)?$/

export function saveReturnTo(path: string): void {
  if (!ALLOWED.test(path)) return
  sessionStorage.setItem(KEY, JSON.stringify({ path, expiresAt: Date.now() + RETURN_TO_TTL_MS }))
}

export function consumeReturnTo(): void {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // storage unavailable: nothing to remove
  }
}

/** The stored path, or `null` when there is none, it expired or it is not allowed. */
export function peekReturnTo(): string | null {
  try {
    const stored = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as {
      path?: unknown
      expiresAt?: unknown
    } | null
    if (
      stored &&
      typeof stored.path === 'string' &&
      typeof stored.expiresAt === 'number' &&
      stored.expiresAt > Date.now() &&
      ALLOWED.test(stored.path)
    )
      return stored.path
  } catch {
    /* malformed value: drop it */
  }
  consumeReturnTo()
  return null
}

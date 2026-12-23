const KEY = 'orivo_post_login'

/** Only same-app relative paths are accepted (no open redirect). */
export function safeAppPath(path: unknown): string | null {
  if (typeof path !== 'string') return null
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return null
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(path)) return null
  const pathname = path.split(/[?#]/)[0]
  if (
    pathname !== '/app' &&
    pathname !== '/admin' &&
    !pathname.startsWith('/app/') &&
    !pathname.startsWith('/admin/')
  )
    return null
  return path
}

/** Reads `state.from` (a Location set by ProtectedRoute) and returns a safe path or null. */
export function fromLocationState(state: unknown): string | null {
  if (!state || typeof state !== 'object' || !('from' in state)) return null
  const from = (state as { from: unknown }).from
  if (typeof from === 'string') return safeAppPath(from)
  if (from && typeof from === 'object') {
    const { pathname, search, hash } = from as {
      pathname?: unknown
      search?: unknown
      hash?: unknown
    }
    if (typeof pathname !== 'string') return null
    return safeAppPath(
      pathname +
        (typeof search === 'string' ? search : '') +
        (typeof hash === 'string' ? hash : ''),
    )
  }
  return null
}

/** Survives the Google OAuth round trip. */
export function savePostLoginPath(path: string | null): void {
  try {
    if (path) sessionStorage.setItem(KEY, path)
    else sessionStorage.removeItem(KEY)
  } catch {
    // storage unavailable: sign-in goes to the zone dashboard
  }
}

export function takePostLoginPath(): string | null {
  const p = safeAppPath(sessionStorage.getItem(KEY))
  sessionStorage.removeItem(KEY)
  return p
}

export function zoneHome(role: string | undefined): string {
  return role === 'ADMIN' ? '/admin' : '/app'
}

/** The `AdminRoute` paths (`/admin/*`, `/app/admin/*`); the router matches them case-insensitively. */
const ADMIN_ONLY = /^\/(app\/)?admin([/?#]|$)/i

/**
 * BUG-074: where to go after login. A remembered path the role may not view falls back to the
 * role's home instead of the access-denied page. UX only; `AdminRoute` still guards direct visits.
 */
export function postLoginTarget(from: string | null, role: string | undefined): string {
  return from && (role === 'ADMIN' || !ADMIN_ONLY.test(from)) ? from : zoneHome(role)
}

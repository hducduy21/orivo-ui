/** Real app route prefixes that must not be indexed (US-98-FE-2); US-100 robots.txt Disallow uses the same list. */
export const NOINDEX_PREFIXES = ['/app', '/admin', '/login', '/register', '/auth', '/project-invite'] as const

export function isNoindexPath(pathname: string): boolean {
  return NOINDEX_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

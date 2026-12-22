import { useSyncExternalStore } from 'react'

/** The one mobile breakpoint of the customer app; same width as the `compact:` variant in index.css. */
export const MOBILE_QUERY = '(max-width: 820px)'

function media(): MediaQueryList | null {
  return typeof window.matchMedia === 'function' ? window.matchMedia(MOBILE_QUERY) : null
}

function subscribe(onChange: () => void): () => void {
  const m = media()
  m?.addEventListener('change', onChange)
  return () => m?.removeEventListener('change', onChange)
}

/** True below the mobile breakpoint. Without `matchMedia` (tests, old engines) the desktop UI renders. */
export function useIsCompact(): boolean {
  return useSyncExternalStore(subscribe, () => media()?.matches ?? false, () => false)
}

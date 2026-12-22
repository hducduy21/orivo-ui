import { vi } from 'vitest'

/** Makes `useIsCompact` answer `compact` (jsdom has no `matchMedia`). Undo with `vi.unstubAllGlobals()`. */
export function stubCompact(compact = true) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: compact,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

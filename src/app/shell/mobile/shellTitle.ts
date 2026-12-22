import { createContext, useContext, useEffect } from 'react'

export const ShellTitleContext = createContext<((title: string | null) => void) | null>(null)

/** A sub-page names itself in the mobile top bar (project name, CR code). No effect on desktop. */
export function useShellTitle(title: string | null | undefined) {
  const set = useContext(ShellTitleContext)
  useEffect(() => {
    if (!set || !title) return
    set(title)
    return () => set(null)
  }, [set, title])
}

import { createContext, useContext, useEffect, useRef } from 'react'

export interface ShellHeader {
  setTitle: (title: string | null) => void
  /** Replaces the top bar's back navigation (e.g. to confirm before discarding a form). */
  setBack: (back: (() => void) | null) => void
}

export const ShellTitleContext = createContext<ShellHeader | null>(null)

/** A sub-page names itself in the mobile top bar (project name, CR code). No effect on desktop. */
export function useShellTitle(title: string | null | undefined) {
  const set = useContext(ShellTitleContext)?.setTitle
  useEffect(() => {
    if (!set || !title) return
    set(title)
    return () => set(null)
  }, [set, title])
}

/** Lets a sub-page handle the top bar's back button itself. */
export function useShellBack(onBack: () => void) {
  const set = useContext(ShellTitleContext)?.setBack
  const latest = useRef(onBack)
  useEffect(() => {
    latest.current = onBack
  })
  useEffect(() => {
    if (!set) return
    set(() => latest.current())
    return () => set(null)
  }, [set])
}

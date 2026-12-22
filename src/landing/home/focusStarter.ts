export const STARTER_ID = 'starter'

/** "Start a project": bring the starter card into view and move focus to it. */
export function focusStarter(): void {
  const el = document.getElementById(STARTER_ID)
  if (!el) return
  el.scrollIntoView?.({ block: 'center' })
  el.focus({ preventScroll: true })
}

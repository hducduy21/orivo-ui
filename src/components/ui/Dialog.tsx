import { useContext, useEffect, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from './cx'
import { useV2Dark } from './v2Context'
import { SheetContext } from './sheetContext'

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

/** Modal dialog: focus moves in, Tab is trapped, Escape closes, focus returns to the previously focused element. */
export function Dialog({
  open,
  onClose,
  title,
  labelledBy,
  children,
  className,
}: {
  open: boolean
  onClose: () => void
  title: string
  /** Id of the visible heading inside the dialog; it then names the dialog (`title` stays the fallback label). */
  labelledBy?: string
  children: ReactNode
  className?: string
}) {
  const box = useRef<HTMLDivElement>(null)
  // The portal leaves the themed .v2 root: mirror its dark class.
  const dark = useV2Dark()
  const sheet = useContext(SheetContext)
  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const first = box.current?.querySelector<HTMLElement>(FOCUSABLE)
    ;(first ?? box.current)?.focus()
    return () => previous?.focus()
  }, [open])
  if (!open) return null
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onClose()
      return
    }
    if (e.key !== 'Tab' || !box.current) return
    const items = Array.from(box.current.querySelectorAll<HTMLElement>(FOCUSABLE))
    if (items.length === 0) {
      e.preventDefault()
      return
    }
    const firstEl = items[0]
    const lastEl = items[items.length - 1]
    const active = document.activeElement
    if (e.shiftKey && (active === firstEl || active === box.current)) {
      e.preventDefault()
      lastEl.focus()
    } else if (!e.shiftKey && active === lastEl) {
      e.preventDefault()
      firstEl.focus()
    }
  }
  return createPortal(
    <div className={cx('v2 v2-overlay', dark && 'v2-dark', sheet && 'v2-sheet')} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : title}
        tabIndex={-1}
        className={cx('v2-dialog', className)}
        onKeyDown={onKeyDown}
      >
        {children}
      </div>
    </div>,
    document.body,
  )
}

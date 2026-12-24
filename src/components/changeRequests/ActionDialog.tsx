import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'

export const primaryButton =
  'cursor-pointer rounded-[7px] border-0 bg-(--blue-600) px-3.5 py-2 text-[13px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60'
export const secondaryButton =
  'cursor-pointer rounded-[7px] border border-(--app-border) bg-transparent px-3.5 py-2 text-[13px] font-semibold text-(--app-ink) disabled:cursor-not-allowed disabled:opacity-60'
export const dangerButton =
  'cursor-pointer rounded-[7px] border-0 bg-red-600 px-3.5 py-2 text-[13px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60'

const FOCUSABLE =
  'button:not(:disabled), textarea:not(:disabled), input:not(:disabled), select:not(:disabled), a[href]'

/** Modal confirmation: Escape dismisses, focus stays inside and returns to the opener. */
export function ActionDialog({
  title,
  onDismiss,
  children,
}: {
  title: string
  onDismiss: () => void
  children: ReactNode
}) {
  const id = useId()
  const panel = useRef<HTMLDivElement>(null)

  const dismiss = useRef(onDismiss)

  useEffect(() => {
    dismiss.current = onDismiss
  })

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const first =
      panel.current?.querySelector<HTMLElement>('[data-autofocus]') ??
      panel.current?.querySelector<HTMLElement>('textarea, button')
    first?.focus()

    // On the document: focus can fall to the body (a click on the backdrop, a disabled button).
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') dismiss.current()
      if (event.key !== 'Tab' || !panel.current) return
      // Filtered from '*' so the order is always the document order.
      const items = [...panel.current.querySelectorAll<HTMLElement>('*')].filter((el) =>
        el.matches(FOCUSABLE),
      )
      const index = items.indexOf(document.activeElement as HTMLElement)
      const edge = event.shiftKey ? 0 : items.length - 1
      if (index !== -1 && index !== edge) return
      event.preventDefault()
      items.at(event.shiftKey ? -1 : 0)?.focus()
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      opener?.focus()
    }
  }, [])

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4">
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        className="flex max-h-[90vh] w-full max-w-[460px] flex-col gap-3 overflow-y-auto rounded-2xl bg-(--app-surface) p-5 shadow-2xl"
      >
        <h2 id={id} className="m-0 text-base font-bold text-(--app-ink)">
          {title}
        </h2>
        {children}
      </div>
    </div>
  )
}

import { useEffect, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

export interface TabItem {
  id: string
  label: ReactNode
}

/** Roving-tabindex tablist (ArrowLeft/Right, Home, End). Panels are rendered by the caller with role=tabpanel. */
export function Tabs({
  items,
  value,
  onChange,
  label,
  idPrefix = 'tab',
}: {
  items: TabItem[]
  value: string
  onChange: (id: string) => void
  label: string
  idPrefix?: string
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const selectedIndex = items.findIndex((it) => it.id === value)
  // Keep the selected tab visible when the row scrolls (phones); never scrolls the page itself.
  useEffect(() => {
    const tab = refs.current[selectedIndex]
    const list = tab?.parentElement
    if (!tab || !list || list.scrollWidth <= list.clientWidth) return
    const box = list.getBoundingClientRect()
    const own = tab.getBoundingClientRect()
    if (own.left < box.left) list.scrollLeft -= box.left - own.left
    else if (own.right > box.right) list.scrollLeft += own.right - box.right
  }, [selectedIndex])
  const move = (to: number) => {
    const next = (to + items.length) % items.length
    onChange(items[next].id)
    refs.current[next]?.focus()
  }
  const onKeyDown = (e: KeyboardEvent, index: number) => {
    if (e.key === 'ArrowRight') move(index + 1)
    else if (e.key === 'ArrowLeft') move(index - 1)
    else if (e.key === 'Home') move(0)
    else if (e.key === 'End') move(items.length - 1)
    else return
    e.preventDefault()
  }
  return (
    <div role="tablist" aria-label={label} className="v2-tabs">
      {items.map((it, i) => {
        const selected = it.id === value
        return (
          <button
            key={it.id}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-${it.id}`}
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel-${it.id}`}
            tabIndex={selected ? 0 : -1}
            className="v2-tab"
            onClick={() => onChange(it.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {it.label}
          </button>
        )
      })}
    </div>
  )
}

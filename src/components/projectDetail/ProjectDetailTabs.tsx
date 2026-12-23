import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { TFn } from '../../data/i18n'
import { revealTab } from '../ui/scrollTab'
import { PROJECT_TABS, type ProjectTab } from './tabs'

interface Props {
  active: ProjectTab
  onSelect: (tab: ProjectTab) => void
  panels: Record<ProjectTab, ReactNode>
  t: TFn
  /** UI v2 look (customer screen); the default keeps the admin look. */
  v2?: boolean
  /** v2 only: a count shown after the tab name. */
  counts?: Partial<Record<ProjectTab, number>>
  /** Tabs that do not exist for this project. */
  hidden?: readonly ProjectTab[]
}

/** WAI-ARIA tabs. A panel is mounted on its first visit and then only hidden, so edits survive. */
export function ProjectDetailTabs({ active, onSelect, panels, t, v2, counts, hidden }: Props) {
  const id = useId()
  const tabs = PROJECT_TABS.filter((tab) => !hidden?.includes(tab))
  const buttons = useRef<Partial<Record<ProjectTab, HTMLButtonElement | null>>>({})
  const [visited, setVisited] = useState<ProjectTab[]>([active])
  if (!visited.includes(active)) setVisited([...visited, active])
  // Phones: the tab row scrolls sideways, keep the selected tab in view.
  useEffect(() => revealTab(buttons.current[active]), [active])

  function handleKey(e: KeyboardEvent) {
    const count = tabs.length
    const index = tabs.indexOf(active)
    const target = {
      ArrowRight: (index + 1) % count,
      ArrowLeft: (index - 1 + count) % count,
      Home: 0,
      End: count - 1,
    }[e.key]
    if (target === undefined) return
    e.preventDefault()
    const next = tabs[target]
    onSelect(next)
    buttons.current[next]?.focus()
  }

  return (
    <div className="min-w-0">
      <div
        role="tablist"
        aria-label={t('projectTabs.label')}
        className={
          v2
            ? 'v2-tabs mb-5 overflow-x-auto compact:mb-[18px]'
            : 'mb-[18px] flex gap-1 overflow-x-auto border-b border-(--app-border)'
        }
      >
        {tabs.map((tab) => (
          <button
            key={tab}
            ref={(el) => {
              buttons.current[tab] = el
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${tab}`}
            aria-selected={tab === active}
            aria-controls={`${id}-panel-${tab}`}
            tabIndex={tab === active ? 0 : -1}
            onClick={() => onSelect(tab)}
            onKeyDown={handleKey}
            className={
              v2
                ? 'v2-tab shrink-0'
                : `shrink-0 cursor-pointer border-0 border-b-2 border-solid bg-transparent px-4 py-2.5 text-[13.5px] font-semibold whitespace-nowrap -outline-offset-2 ${
                    tab === active
                      ? 'border-(--blue-600) text-(--app-ink)'
                      : 'border-transparent text-(--app-ink2)'
                  }`
            }
          >
            {v2 ? t(`projectDetail.tabs.${tab}`) : t(`projectTabs.${tab}`)}
            {v2 && counts?.[tab] !== undefined && (
              <span className="text-v2-xs font-semibold text-v2-ink3">{counts[tab]}</span>
            )}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab}
          role="tabpanel"
          id={`${id}-panel-${tab}`}
          aria-labelledby={`${id}-tab-${tab}`}
          hidden={tab !== active}
        >
          {visited.includes(tab) && panels[tab]}
        </div>
      ))}
    </div>
  )
}

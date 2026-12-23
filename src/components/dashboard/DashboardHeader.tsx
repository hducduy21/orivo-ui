import { Link } from 'react-router-dom'
import type { TFn } from '../../data/i18n'

function greetingKey(hour: number): string {
  if (hour < 12) return 'dashboard.greetMorning'
  if (hour < 18) return 'dashboard.greetAfternoon'
  return 'dashboard.greetEvening'
}

/** Date, greeting and "New project". Counts come from the loaded project and action data only. */
export function DashboardHeader({
  t,
  name,
  actionCount,
  activeCount,
  totalCount,
  now = new Date(),
}: {
  t: TFn
  name: string
  actionCount: number
  activeCount: number
  totalCount: number
  now?: Date
}) {
  const locale = t('notif.lang') === 'en' ? 'en-GB' : 'vi-VN'
  const date = now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })
  const greeting = t(greetingKey(now.getHours()))
  const parts: string[] = []
  if (actionCount > 0) parts.push(t('dashboard.waitingCount', { n: actionCount }))
  if (totalCount > 0) parts.push(t('dashboard.activeCount', { a: activeCount, n: totalCount }))

  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
      <div className="min-w-[260px] flex-1 compact:min-w-0">
        <div className="text-(--v2-ink3)">{date}</div>
        <h2 className="mt-1 text-[32px] leading-[1.12] font-bold tracking-[-0.03em] text-balance compact:text-[26px]">
          {name ? `${greeting}, ${name}.` : `${greeting}.`}
        </h2>
        {parts.length > 0 && <p className="mt-2 text-base text-(--v2-ink2)">{parts.join(' ')}</p>}
      </div>
      {/* Phones have "New project" in the bottom navigation. */}
      <Link to="/app/projects/new" className="v2-btn v2-btn-primary v2-hide-compact">
        <span aria-hidden="true">+</span>
        {t('nav.newProject')}
      </Link>
    </div>
  )
}

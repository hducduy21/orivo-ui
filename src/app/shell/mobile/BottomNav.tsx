import type { JSX } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { TFn } from '../../../data/i18n'
import { badgeText } from '../../../data/notificationBadge'
import { Ico } from '../../../components/shared'
import { activeNavKey } from '../navConfig'
import type { NavKey } from '../navConfig'

type ItemKey = Exclude<NavKey, 'settings'> | 'new'

const ITEMS: { key: ItemKey; to: string; label: string; icon: JSX.Element }[] = [
  { key: 'dashboard', to: '/app/dashboard', label: 'nav.dashboard', icon: <Ico.home /> },
  { key: 'projects', to: '/app/projects', label: 'nav.projects', icon: <Ico.folder /> },
  { key: 'new', to: '/app/projects/new', label: 'nav.newProject', icon: <Ico.plus /> },
  { key: 'payments', to: '/app/payments', label: 'nav.payments', icon: <Ico.card /> },
  { key: 'notifications', to: '/app/notifications', label: 'nav.notifications', icon: <Ico.bell /> },
]

/** Five-item bottom navigation of the phone layout; "New project" is the raised middle button. */
export function BottomNav({ t, unread }: { t: TFn; unread: number }) {
  const { pathname } = useLocation()
  const active = /^\/app\/projects\/new\/?$/.test(pathname) ? 'new' : activeNavKey(pathname)
  const badge = badgeText(unread)

  return (
    <nav aria-label={t('shell.mainNav')} className="v2-bnav">
      {ITEMS.map((item) => {
        const on = active === item.key
        const raised = item.key === 'new'
        return (
          <Link
            key={item.key}
            to={item.to}
            aria-current={on ? 'page' : undefined}
            className={`v2-bnav-item ${raised ? 'v2-bnav-raised' : ''}`}
          >
            <span className="v2-bnav-tile">
              {item.icon}
              {item.key === 'notifications' && badge && (
                <span data-testid="nav-unread-badge" className="v2-bnav-badge">
                  <span aria-hidden="true">{badge}</span>
                  <span className="sr-only">{t('notif.unread', { n: unread })}</span>
                </span>
              )}
            </span>
            <span className="v2-bnav-label">{t(item.label)}</span>
          </Link>
        )
      })}
    </nav>
  )
}

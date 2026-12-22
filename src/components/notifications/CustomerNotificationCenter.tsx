import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { NotificationResponse } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { notificationTarget } from '../../data/notificationTarget'
import { useNotificationList } from '../../hooks/useNotificationList'
import { useIsCompact } from '../../hooks/useIsCompact'
import { Button, Card, EmptyState, SkeletonBlock, Tabs } from '../ui'
import { reportMarkReadFailure } from './markReadFailure'
import { CustomerNotificationRow } from './CustomerNotificationRow'

type Filter = 'all' | 'unread'

/** Customer notifications page (UI v2): unread group on top, older under "earlier". Same behaviour as NotificationCenter. */
export function CustomerNotificationCenter({
  t,
  onChange,
}: {
  t: TFn
  /** Called after a successful mark-read, to refresh the badge. */
  onChange?: () => void
}) {
  const [filter, setFilter] = useState<Filter>('all')
  const navigate = useNavigate()
  const compact = useIsCompact()
  const { items, loading, failed, refetch, markError, markRead, markAllRead } =
    useNotificationList(onChange)

  if (loading) {
    return (
      <div className={compact ? 'v2-page' : undefined}>
        <Card padded>
          <SkeletonBlock lines={6} label={t('common.loading')} />
        </Card>
      </div>
    )
  }
  if (failed) {
    return (
      <div className={compact ? 'v2-page' : undefined}>
        <Card padded>
          <div role="alert" className="flex flex-col items-center gap-3 p-4 text-center">
            <span className="text-(--v2-ink2)">{t('notif.loadError')}</span>
            <Button variant="secondary" onClick={refetch}>
              {t('common.retry')}
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  const unreadItems = items.filter((n) => !n.read)
  const readItems = items.filter((n) => n.read)
  const unreadCount = unreadItems.length

  function open(n: NotificationResponse) {
    const to = notificationTarget(n, 'app')
    if (!n.read) void markRead(n.id, to ? reportMarkReadFailure : undefined)
    if (to) navigate(to)
  }

  const markAll = unreadCount > 0 && (
    <button
      type="button"
      onClick={() => void markAllRead()}
      className="inline-flex min-h-11 cursor-pointer items-center border-0 bg-transparent p-0 font-[inherit] font-semibold text-(--v2-bluetext) hover:underline"
    >
      {t('notif.markAllRead')}
    </button>
  )

  /** The unread group has no heading (the tab and the dot mark unread); older items sit under a heading. */
  function group(title: string | null, list: NotificationResponse[]) {
    if (list.length === 0) return null
    return (
      <Card>
        {title && (
          <h2 className="m-0 px-6 pt-4.5 pb-3.5 text-base font-bold compact:px-4">{title}</h2>
        )}
        <ul className="m-0 list-none p-0" aria-label={title ? undefined : t('notif.f_unread')}>
          {list.map((n) => (
            <li key={n.id}>
              <CustomerNotificationRow
                t={t}
                notification={n}
                onOpen={
                  !n.read || notificationTarget(n, 'app') !== null ? () => open(n) : undefined
                }
              />
            </li>
          ))}
        </ul>
      </Card>
    )
  }

  return (
    <div className="v2-page mx-auto flex w-full max-w-[920px] flex-col gap-6 compact:gap-[18px]">
      {compact && (
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <h2 className="m-0 text-[26px] font-bold tracking-tight">{t('nav.notifications')}</h2>
          {markAll}
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <Tabs
          idPrefix="notif"
          label={t('notif.filterLabel')}
          value={filter}
          onChange={(id) => setFilter(id as Filter)}
          items={[
            { id: 'all', label: t('notif.f_all') },
            {
              id: 'unread',
              label:
                unreadCount > 0 ? (
                  <>
                    {t('notif.f_unread')}
                    <span className="text-xs font-semibold text-(--v2-ink3)">{unreadCount}</span>
                  </>
                ) : (
                  t('notif.f_unread')
                ),
            },
          ]}
        />
        {!compact && markAll}
      </div>

      {markError && (
        <div role="alert" className="text-[13px] text-(--v2-redink)">
          {t(markError === 'all' ? 'notif.markAllError' : 'notif.markReadError')}
        </div>
      )}

      <div role="tabpanel" id={`notif-panel-${filter}`} aria-labelledby={`notif-${filter}`}>
        {(filter === 'unread' ? unreadCount : items.length) === 0 ? (
          <Card padded>
            <EmptyState
              title={t(
                filter === 'unread' ? 'notif.emptyUnreadTitle' : 'emptyStates.notificationsTitle',
              )}
              description={t(
                filter === 'unread' ? 'notif.emptyUnreadMsg' : 'emptyStates.notificationsMsg',
              )}
              action={
                filter === 'unread' ? undefined : (
                  <Link to="/app/projects/new" className="v2-btn v2-btn-primary">
                    {t('emptyStates.createProject')}
                  </Link>
                )
              }
            />
          </Card>
        ) : (
          <div className="flex flex-col gap-6 compact:gap-[18px]">
            {group(null, unreadItems)}
            {filter === 'all' && group(t('notif.groupEarlier'), readItems)}
          </div>
        )}
      </div>
    </div>
  )
}

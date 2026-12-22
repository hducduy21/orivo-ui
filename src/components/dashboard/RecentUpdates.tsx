import { Link } from 'react-router-dom'
import type { NotificationResponse } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { notificationText } from '../../data/notificationContent'
import { notificationTarget } from '../../data/notificationTarget'
import { relativeTime } from '../../data/utils'
import { Button } from '../ui'

/** "Recent updates": the latest notifications (read-only here, opening one goes to its target). */
export function RecentUpdates({
  t,
  notifications,
  failed,
  onRetry,
}: {
  t: TFn
  notifications: NotificationResponse[]
  failed: boolean
  onRetry: () => void
}) {
  return (
    <section aria-labelledby="dash-recent" className="v2-card">
      <div className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-1 px-6 py-3 compact:px-4">
        <h2 id="dash-recent" className="flex-1 text-lg font-bold tracking-[-0.02em]">
          {t('dash.recentUpdates')}
        </h2>
        <Link
          to="/app/notifications"
          className="inline-flex min-h-11 items-center font-semibold text-(--v2-bluetext) hover:underline"
        >
          {t('common.seeAll')}
        </Link>
      </div>
      {failed ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 border-t border-(--v2-line) p-6 text-center"
        >
          <span className="text-(--v2-ink2)">{t('notif.loadError')}</span>
          <Button variant="secondary" onClick={onRetry}>
            {t('common.retry')}
          </Button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="border-t border-(--v2-line) px-6 py-6 text-center text-(--v2-ink3)">
          {t('common.noNotifications')}
        </div>
      ) : (
        <ul className="m-0 list-none p-0">
          {notifications.slice(0, 3).map((n) => {
            const text = notificationText(n, t)
            const to = notificationTarget(n, 'app')
            const row = (
              <>
                <span className="min-w-0 flex-1 wrap-anywhere">
                  <b className="font-semibold">{text.title}</b>
                  <br />
                  <span className="text-[13px] text-(--v2-ink3)">{text.body}</span>
                </span>
                <span className="text-[13px] whitespace-nowrap text-(--v2-ink3)">
                  {relativeTime(n.createdAt, t)}
                </span>
              </>
            )
            const cls = 'flex items-start gap-4 border-t border-(--v2-line) px-6 py-4 compact:px-4 compact:py-3.5'
            return (
              <li key={n.id}>
                {to ? (
                  <Link to={to} className={`${cls} hover:bg-(--v2-bg)`}>
                    {row}
                  </Link>
                ) : (
                  <div className={cls}>{row}</div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

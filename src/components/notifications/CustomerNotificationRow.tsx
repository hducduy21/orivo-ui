import type { JSX } from 'react'
import type { NotificationKind, NotificationResponse } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { notificationText } from '../../data/notificationContent'
import { relativeTime } from '../../data/utils'
import { Ico } from '../shared'

const ICON_BY_KIND: Record<NotificationKind, JSX.Element> = {
  BUILD: <Ico.doc />,
  PAYMENT: <Ico.card />,
  UPLOAD: <Ico.upload />,
  GENERAL: <Ico.spark />,
}

const TONE_BY_KIND: Record<NotificationKind, string> = {
  BUILD: 'bg-(--v2-bluetint) text-(--v2-blueink)',
  PAYMENT: 'bg-(--v2-warntint) text-(--v2-warnink)',
  UPLOAD: 'bg-(--v2-viobg) text-(--v2-vioink)',
  GENERAL: 'bg-(--v2-fill) text-(--v2-ink2)',
}

/** One row of the customer (UI v2) notification list. Behaviour is owned by the caller. */
export function CustomerNotificationRow({
  t,
  notification: n,
  onOpen,
}: {
  t: TFn
  notification: NotificationResponse
  /** Absent when a click would do nothing (already read, nowhere to go). */
  onOpen?: () => void
}) {
  const unread = !n.read
  const { title, body } = notificationText(n, t)
  const tone = TONE_BY_KIND[n.kind] ?? TONE_BY_KIND.GENERAL
  const className =
    'flex w-full items-start gap-4 border-0 border-t border-solid border-(--v2-line) bg-transparent px-6 py-4 compact:gap-3 compact:px-4 compact:py-3.5 text-left font-[inherit] text-(--v2-ink)' +
    (onOpen ? ' cursor-pointer hover:bg-(--v2-bg)' : '')

  const content = (
    <>
      <span
        aria-hidden="true"
        className={`flex size-10 shrink-0 items-center justify-center rounded-full text-[18px] ${tone}`}
      >
        {ICON_BY_KIND[n.kind] ?? <Ico.bell />}
      </span>
      <span className="block min-w-0 flex-1 wrap-anywhere">
        <span className={`block ${unread ? 'font-bold' : 'font-medium'}`}>{title}</span>
        <span className="block text-(--v2-ink2)">{body}</span>
        {n.projectName && (
          <span className="block text-[13px] text-(--v2-ink3)">{n.projectName}</span>
        )}
      </span>
      <span className="shrink-0 whitespace-nowrap text-[13px] text-(--v2-ink3) compact:max-w-16 compact:text-right compact:text-xs compact:whitespace-normal">
        {relativeTime(n.createdAt, t)}
      </span>
      <span
        aria-hidden="true"
        className={`mt-1.5 size-2.5 shrink-0 rounded-full ${unread ? 'bg-(--v2-blue)' : 'bg-transparent'}`}
      />
      {unread && <span className="sr-only">{t('notif.f_unread')}</span>}
    </>
  )

  if (!onOpen) return <div className={className}>{content}</div>
  return (
    <button type="button" onClick={onOpen} className={className}>
      {content}
    </button>
  )
}

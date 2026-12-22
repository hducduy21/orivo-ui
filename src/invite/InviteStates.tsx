import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { TFn } from '../data/i18n'

type NoticeKind = 'notAvailable' | 'expired' | 'claimed' | 'throttled' | 'error'

const CLOCK = 'M12 2a10 10 0 100 20 10 10 0 000-20zM12 6v6l4 2'
const ICONS: Record<NoticeKind, string> = {
  notAvailable:
    'M10 13a5 5 0 007.5.5l3-3a5 5 0 00-7-7l-1.7 1.7M14 11a5 5 0 00-7.5-.5l-3 3a5 5 0 007 7l1.7-1.7',
  expired: CLOCK,
  throttled: CLOCK,
  claimed: 'M22 11.1V12a10 10 0 11-5.9-9.1M22 4L12 14l-3-3',
  error:
    'M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z',
}

/** A whole-page state: the link cannot show a project. */
export function InviteNotice({
  t,
  kind,
  text,
  children,
}: {
  t: TFn
  kind: NoticeKind
  text?: string
  children?: ReactNode
}) {
  return (
    <div className="inv-wrap inv-state">
      <div role="alert" className="inv-card inv-notice">
        <span className={`inv-icon ${kind}`} aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            width="28"
            height="28"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={ICONS[kind]} />
          </svg>
        </span>
        <h1>{t(`leads.invite.${kind}Title`)}</h1>
        <p>{text ?? t(`leads.invite.${kind}Text`)}</p>
        {children}
        <Link to="/" className="inv-home">
          {t('leads.invite.home')}
        </Link>
      </div>
    </div>
  )
}

export function InviteLoading({ t }: { t: TFn }) {
  return (
    <div role="status" className="inv-wrap inv-state">
      <span className="sr-only">{t('common.loading')}</span>
      {[0, 1, 2].map((i) => (
        <div key={i} className="inv-card inv-skeleton" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      ))}
    </div>
  )
}

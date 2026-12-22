import { Link } from 'react-router-dom'
import type { TFn } from '../../../data/i18n'
import type { Banner, BannerAction } from '../../../data/projectBanner'
import { Pill } from '../../ui'

/** Action banner of the stage card (US-78): yellow when the customer must act, neutral when Orivo works. */
export function ActionBanner({
  t,
  banner,
  title,
  desc,
  busy,
  onAction,
}: {
  t: TFn
  banner: Banner
  title: string
  desc: string
  busy: boolean
  onAction: (a: BannerAction) => void
}) {
  const tone = banner.needsAction
    ? 'border-(--v2-warnline) bg-(--v2-warnbg)'
    : 'border-(--v2-line) bg-(--v2-bg)'
  return (
    <div
      role="status"
      data-testid="action-banner"
      className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-solid px-[18px] py-4 compact:px-4 compact:py-3.5 ${tone}`}
    >
      <div className="min-w-[240px] flex-1 wrap-anywhere compact:min-w-0 compact:flex-[1_1_100%]">
        <div className="font-semibold">{title}</div>
        <div className="text-(--v2-ink2)">{desc}</div>
      </div>
      <Pill tone={banner.needsAction ? 'amber' : 'gray'}>
        {t(banner.needsAction ? 'projectDetail.badgeAction' : 'projectDetail.badgeWaiting')}
      </Pill>
      {banner.actions.map((a, i) =>
        a === 'pay' ? (
          <Link key={a} to="/app/payments" className="v2-btn v2-btn-solid">
            {t('projectDetail.action.pay')}
          </Link>
        ) : (
          <button
            key={a}
            type="button"
            disabled={busy}
            onClick={() => onAction(a)}
            className={`v2-btn ${i === 0 ? 'v2-btn-solid' : 'v2-btn-secondary'}`}
          >
            {t(`projectDetail.action.${a}`)}
          </button>
        ),
      )}
    </div>
  )
}

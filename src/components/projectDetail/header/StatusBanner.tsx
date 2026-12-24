import { Link } from 'react-router-dom'
import type { ProjectStatus, ProjectStatusInfo } from '../../../api/types'
import type { TFn } from '../../../data/i18n'
import { parseServerDate } from '../../../data/serverDate'
import { formatUiDate } from '../../../data/utils'
import { Pill } from '../../ui'

type Props = {
  t: TFn
  status: Exclude<ProjectStatus, 'ACTIVE'>
  /** Reason and date of the current status; shown for PAUSED and CANCELLED. */
  info?: ProjectStatusInfo | null
  /** US-141: issued period invoices stay payable after a cancel. */
  continuous?: boolean
}

/**
 * Banner of a project that is not running: green with "new project" when COMPLETED, gray without
 * actions when CANCELLED (US-91), yellow with the reason when PAUSED (US-124).
 */
export function StatusBanner({ t, status, info, continuous }: Props) {
  if (status === 'PAUSED') return <PausedBanner t={t} info={info} />
  const done = status === 'COMPLETED'
  const key = done ? 'completed' : 'cancelled'
  return (
    <div
      role="status"
      data-testid="status-banner"
      className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-solid px-[18px] py-4 compact:px-4 compact:py-3.5 ${
        done ? 'border-(--v2-okink) bg-(--v2-okbg)' : 'border-(--v2-line) bg-(--v2-bg)'
      }`}
    >
      <div className="min-w-[240px] flex-1 compact:min-w-0 compact:flex-[1_1_100%]">
        <div className="font-semibold">{t(`projectDetail.${key}.title`)}</div>
        {!done && info && (
          <>
            <div className="text-(--v2-ink2)">
              {t('projectCancel.bannerDate', {
                date: formatUiDate(parseServerDate(info.changedAt), t),
              })}
            </div>
            {info.reason && (
              <div className="my-1 wrap-anywhere whitespace-pre-wrap">{info.reason}</div>
            )}
          </>
        )}
        <div className="text-(--v2-ink2)">{t(`projectDetail.${key}.desc`)}</div>
        {!done && continuous && (
          <div className="text-(--v2-ink2)">{t('continuous.cancel.customerNote')}</div>
        )}
      </div>
      <Pill tone={done ? 'green' : 'gray'}>{t(`projectStatus.${status}`)}</Pill>
      {done && (
        <Link to="/app/projects/new" className="v2-btn v2-btn-solid">
          {t('projectDetail.completed.action')}
        </Link>
      )}
    </div>
  )
}

export function PausedBanner({ t, info }: { t: TFn; info?: ProjectStatusInfo | null }) {
  return (
    <div
      role="status"
      data-testid="status-banner"
      className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-solid border-(--v2-warnline) bg-(--v2-warnbg) px-[18px] py-4 compact:px-4 compact:py-3.5"
    >
      <div className="min-w-[240px] flex-1 wrap-anywhere compact:min-w-0 compact:flex-[1_1_100%]">
        <div className="font-semibold">{t('pause.bannerTitle')}</div>
        {info && (
          <>
            <div className="text-(--v2-ink2)">
              {t('pause.bannerDate', { date: formatUiDate(parseServerDate(info.changedAt), t) })}
            </div>
            {info.reason && <div className="my-1 whitespace-pre-wrap">{info.reason}</div>}
          </>
        )}
        <div className="text-(--v2-ink2)">{t('pause.customerBanner')}</div>
      </div>
      <Pill tone="amber">{t('projectStatus.PAUSED')}</Pill>
      <Link to="/app/payments" className="v2-btn v2-btn-secondary">
        {t('pause.goToPayments')}
      </Link>
    </div>
  )
}

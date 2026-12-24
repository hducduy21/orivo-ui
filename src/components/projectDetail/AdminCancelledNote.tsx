import type { ProjectStatusInfo } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { parseServerDate } from '../../data/serverDate'
import { formatUiDate } from '../../data/utils'

/** Admin banner of a cancelled project; no reason or date for one cancelled before US-125. */
export function AdminCancelledNote({
  info,
  t,
  continuous,
}: {
  info?: ProjectStatusInfo | null
  t: TFn
  continuous?: boolean
}) {
  return (
    <div
      role="status"
      data-testid="cancelled-note"
      className="mb-4 rounded-lg border border-red-600 bg-(--app-surface) px-3.5 py-2.5 text-[13px] text-(--app-ink)"
    >
      <div className="font-semibold">{t('projectCancel.bannerTitle')}</div>
      {info && (
        <>
          <div className="text-(--app-ink2)">
            {t('projectCancel.bannerDate', {
              date: formatUiDate(parseServerDate(info.changedAt), t),
            })}
          </div>
          {info.reason && (
            <div className="mt-1 wrap-anywhere whitespace-pre-wrap">{info.reason}</div>
          )}
        </>
      )}
      <div className="mt-1 text-(--app-ink2)">{t(continuous ? 'continuous.cancel.adminBanner' : 'projectCancel.adminBanner')}</div>
    </div>
  )
}

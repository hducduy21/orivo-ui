import type { ProjectStatusInfo } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { parseServerDate } from '../../data/serverDate'
import { formatUiDate } from '../../data/utils'

/** Admin banner of a paused project: why and since when (US-124). */
export function AdminPausedNote({ info, t }: { info?: ProjectStatusInfo | null; t: TFn }) {
  return (
    <div
      role="status"
      data-testid="paused-note"
      className="mb-4 rounded-lg border border-(--accent-amber) bg-(--app-surface) px-3.5 py-2.5 text-[13px] text-(--app-ink)"
    >
      <div className="font-semibold">{t('pause.bannerTitle')}</div>
      {info && (
        <>
          <div className="text-(--app-ink2)">
            {t('pause.bannerDate', { date: formatUiDate(parseServerDate(info.changedAt), t) })}
          </div>
          {info.reason && (
            <div className="mt-1 wrap-anywhere whitespace-pre-wrap">{info.reason}</div>
          )}
        </>
      )}
      <div className="mt-1 text-(--app-ink2)">{t('pause.adminBanner')}</div>
    </div>
  )
}

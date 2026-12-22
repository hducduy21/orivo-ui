import { Link } from 'react-router-dom'
import type { ProjectStatus } from '../../../api/types'
import type { TFn } from '../../../data/i18n'
import { Pill } from '../../ui'

/** Banner of a finished project (US-91): green with "new project" when COMPLETED, gray without actions when CANCELLED. */
export function StatusBanner({ t, status }: { t: TFn; status: Exclude<ProjectStatus, 'ACTIVE'> }) {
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
        <div className="text-(--v2-ink2)">{t(`projectDetail.${key}.desc`)}</div>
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

import { Link } from 'react-router-dom'
import type { ProjectDetailResponse } from '../../../api/types'
import type { TFn } from '../../../data/i18n'
import { canCreateChangeRequest } from '../../../data/changeRequest'
import { formatMoney } from '../../../data/money'
import { isContinuous, rateText, stageText } from '../../../data/continuous'
import { stageFromStep } from '../../../data/projectStep'
import { formatDate, getTypeLabel } from '../../../data/utils'
import { Button, Pill } from '../../ui'
import type { PillTone } from '../../ui'

const STAGE_TONE: Record<string, PillTone> = {
  REQUIREMENTS: 'violet',
  CONFIRM: 'amber',
  BUILD: 'blue',
  HANDOVER: 'green',
}

/** Project detail header (US-78): code, stage pill, order date, name, type and price, actions. */
export function ProjectHeader({
  t,
  project: p,
  onMessage,
}: {
  t: TFn
  project: ProjectDetailResponse
  onMessage: () => void
}) {
  const stage = stageFromStep(p.step)
  const active = p.status === 'ACTIVE'
  const subtitle =
    getTypeLabel(p.type, t) +
    (isContinuous(p)
      ? p.pointRate != null ? ' · ' + rateText(p.pointRate, p.currency, t) : ''
      : p.price != null ? ' · ' + formatMoney(p.price, p.currency) : '')
  return (
    <header className="mb-5 compact:mb-[18px] flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 compact:w-full">
        <div className="mb-1.5 flex flex-wrap items-center gap-2.5 text-[13px] text-(--v2-ink3)">
          <span className="font-mono tracking-[0.04em]">{p.code}</span>
          <Pill tone={active ? STAGE_TONE[stage] : p.status === 'PAUSED' ? 'amber' : 'gray'}>
            {!active
              ? t(`projectStatus.${p.status}`)
              : isContinuous(p)
                ? stageText(p.step, t)
                : t(`stage.${stage.toLowerCase()}`)}
          </Pill>
          <span>{t('projectDetail.ordered', { date: formatDate(p.createdAt) })}</span>
        </div>
        <h2 className="m-0 text-[28px] leading-[1.2] font-bold tracking-[-0.025em] wrap-anywhere">
          {p.name}
        </h2>
        <p className="mt-1 mb-0 text-(--v2-ink2)">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {p.status !== 'CANCELLED' && (
          <Button variant="secondary" onClick={onMessage}>
            {t('common.messageTeam')}
          </Button>
        )}
        {canCreateChangeRequest(p) && (
          <Link to={`/app/projects/${p.id}/change-requests/new`} className="v2-btn v2-btn-primary">
            {t('projectDetail.newCr')}
          </Link>
        )}
      </div>
    </header>
  )
}

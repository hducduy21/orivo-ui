import { Link } from 'react-router-dom'
import type { ProjectSummaryResponse } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { continuousStateText, continuousValue, isContinuous, stageKeysOf } from '../../data/continuous'
import { formatMoney } from '../../data/money'
import { displayProgress, stageFromStep } from '../../data/projectStep'
import { getTypeLabel, stageIndex } from '../../data/utils'
import { Pill, ProgressBar, Stepper } from '../ui'

/** Featured project: type and value, progress and the 4-step stage stepper. No loop text or handover date (G1, G2). */
export function FeaturedProject({ t, project }: { t: TFn; project: ProjectSummaryResponse }) {
  const current = stageIndex(stageFromStep(project.step))
  const continuous = isContinuous(project)
  const value = continuousValue(project, t)
  const subtitle = continuous
    ? [getTypeLabel(project.type, t), value.rate, value.billed, value.outstanding]
        .filter(Boolean)
        .join(', ')
    : getTypeLabel(project.type, t) +
      (project.price != null
        ? `, ${t('dashboard.value')} ${formatMoney(project.price, project.currency)}`
        : '')

  return (
    <section aria-label={project.name} className="v2-card v2-card-pad">
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-[220px] flex-1 wrap-anywhere compact:min-w-0 compact:flex-[1_1_100%]">
          <h2 className="text-[22px] leading-[1.3] font-bold tracking-[-0.02em]">{project.name}</h2>
          <div className="text-(--v2-ink3)">{subtitle}</div>
        </div>
        {project.status === 'PAUSED' && <Pill tone="amber">{t('projectStatus.PAUSED')}</Pill>}
        {project.status === 'CANCELLED' && <Pill tone="gray">{t('projectStatus.CANCELLED')}</Pill>}
        <Link to={`/app/projects/${project.id}`} className="v2-btn v2-btn-secondary">
          {t('common.openProject')}
        </Link>
      </div>
      <div className="mt-[22px] flex flex-wrap items-center gap-x-8 gap-y-5">
        <div className="min-w-[150px] flex-[0_1_170px]">
          {continuous ? (
            <div className="text-[22px] font-bold tracking-[-0.02em]">
              {continuousStateText(project, t)}
            </div>
          ) : (
          <>
          <div className="text-[30px] leading-[1.1] font-bold tracking-[-0.03em] text-(--v2-bluetext)">
            {Math.round(displayProgress(project))}%
          </div>
          <div className="mt-2.5">
            <ProgressBar value={displayProgress(project)} label={t('dashboard.progress')} />
          </div>
          </>
          )}
        </div>
        <div className="min-w-0 flex-[1_1_400px]">
          <Stepper
            steps={stageKeysOf(project).map((k) => t(`stage.${k}`))}
            current={continuous && project.status === 'COMPLETED' ? 3 : current}
            label={t('dashboard.stages')}
          />
        </div>
      </div>
    </section>
  )
}

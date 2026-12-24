import { Link } from 'react-router-dom'
import type { ProjectSummaryResponse } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { isContinuous, continuousStateText } from '../../data/continuous'
import { ContinuousValue } from '../ContinuousValue'
import { formatMoney } from '../../data/money'
import { displayProgress, stageFromStep } from '../../data/projectStep'
import { getTypeLabel, stageIndex } from '../../data/utils'
import { Pill, ProgressBar, type PillTone } from '../ui'

const STAGE_TONE: PillTone[] = ['violet', 'amber', 'blue', 'green']
const STAGE_KEYS = ['requirements', 'confirm', 'build', 'handover'] as const

/** "Other projects": stage, progress and value per row, each opening the project. */
export function OtherProjects({ t, projects }: { t: TFn; projects: ProjectSummaryResponse[] }) {
  if (projects.length === 0) return null
  return (
    <section aria-labelledby="dash-others" className="v2-card">
      <div className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-1 px-6 py-3 compact:px-4">
        <h2 id="dash-others" className="flex-1 text-lg font-bold tracking-[-0.02em]">
          {t('dash.otherProjects')}
        </h2>
        <Link
          to="/app/projects"
          className="inline-flex min-h-11 items-center font-semibold text-(--v2-bluetext) hover:underline"
        >
          {t('common.viewAll')}
        </Link>
      </div>
      <ul className="m-0 list-none p-0">
        {projects.map((p) => {
          const idx = stageIndex(stageFromStep(p.step))
          return (
            <li key={p.id}>
              <Link
                to={`/app/projects/${p.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-(--v2-line) px-6 py-4 compact:px-4 compact:py-3.5 hover:bg-(--v2-bg)"
              >
                <span className="min-w-[200px] flex-[1_1_200px] wrap-anywhere compact:min-w-0 compact:flex-[1_1_60%]">
                  <b className="block font-semibold">{p.name}</b>
                  <span className="text-[13px] text-(--v2-ink3)">
                    {p.code}, {getTypeLabel(p.type, t)}
                  </span>
                </span>
                <span className="flex-[0_0_92px] compact:flex-none">
                  <Pill
                    tone={
                      p.status === 'PAUSED'
                        ? 'amber'
                        : p.status === 'CANCELLED'
                          ? 'gray'
                          : STAGE_TONE[idx]
                    }
                  >
                    {p.status === 'PAUSED' || p.status === 'CANCELLED'
                      ? t(`projectStatus.${p.status}`)
                      : isContinuous(p)
                        ? continuousStateText(p, t)
                        : t(`stage.${STAGE_KEYS[idx]}`)}
                  </Pill>
                </span>
                {isContinuous(p) ? (
                  <span className="flex-[0_1_150px] compact:flex-[1_1_120px]" />
                ) : (
                  <span className="flex flex-[0_1_150px] items-center gap-2.5 compact:flex-[1_1_120px]">
                  <span className="flex-1">
                    <ProgressBar
                      value={displayProgress(p)}
                      label={`${p.name}: ${t('dashboard.progress')}`}
                    />
                  </span>
                  <span className="w-9 text-right text-[13px] font-semibold tabular-nums">
                    {Math.round(displayProgress(p))}%
                  </span>
                </span>
                )}
                <span className="flex-[0_0_130px] text-right tabular-nums compact:ml-auto compact:flex-none">
                  {isContinuous(p) ? (
                    <ContinuousValue project={p} pending={t('dashboard.awaitingQuote')} t={t} />
                  ) : p.price != null ? (
                    formatMoney(p.price, p.currency)
                  ) : (
                    t('dashboard.awaitingQuote')
                  )}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

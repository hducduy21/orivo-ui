import type { ContractDocument, ProjectDetailResponse } from '../../../api/types'
import type { TFn } from '../../../data/i18n'
import { formatMoney } from '../../../data/money'
import { continuousStateText, isContinuous, rateText, stageKeysOf } from '../../../data/continuous'
import { ownPaid, paidPercent } from '../../../data/projectBalance'
import { signedContracts } from '../../../data/projectBanner'
import { displayProgress, stageFromStep, projectStepLabel, addsToStageLabel } from '../../../data/projectStep'
import { stageIndex } from '../../../data/utils'
import { useIsCompact } from '../../../hooks/useIsCompact'
import { Avatar, ProgressBar, Stepper } from '../../ui'

function Metric({ label, value, id }: { label: string; value: string; id: string }) {
  return (
    <div className="min-w-[130px] flex-1 wrap-anywhere compact:min-w-0">
      <div className="text-xs font-semibold text-(--v2-ink3)">{label}</div>
      <div data-testid={id} className="mt-0.5 font-semibold tabular-nums">
        {value}
      </div>
    </div>
  )
}

/** Current-stage card (US-78; a continuous project has no percent or handover, US-141): percent, 4-step stepper, metrics row. No loop strip or handover date (G1, G2). */
export function StageCard({
  t,
  project: p,
  documents,
  children,
}: {
  t: TFn
  project: ProjectDetailResponse
  documents: ContractDocument[] | null
  children?: React.ReactNode
}) {
  const active = p.status === 'ACTIVE'
  const compact = useIsCompact()
  const continuous = isContinuous(p)
  const stageKeys = stageKeysOf(p)
  // COMPLETED: every step done; CANCELLED: none reached (US-91).
  const current =
    p.status === 'COMPLETED'
      ? stageKeys.length
      : p.status === 'CANCELLED'
        ? -1
        : stageIndex(stageFromStep(p.step))
  const money = (n: number | null | undefined) => (n != null ? formatMoney(n, p.currency) : '—')
  return (
    <section
      aria-label={t('dash.currentStage')}
      className="v2-card v2-card-pad mb-[18px] flex flex-col gap-[18px]"
    >
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        {p.status === 'CANCELLED' ? (
          // TrangThaiDuAn: a cancelled project shows its status, no progress (BUG-133).
          <div className="min-w-[150px] flex-[0_1_170px] text-[18px] font-semibold text-(--v2-ink2)">
            {t('projectStatus.CANCELLED')}
          </div>
        ) : continuous ? (
          <div className="min-w-[150px] flex-[0_1_170px] compact:flex-[1_1_100%]">
            <div className="text-xs font-semibold text-(--v2-ink3)">{t('dash.currentStage')}</div>
            <div data-testid="stage-name" className="text-[22px] font-bold tracking-[-0.02em]">
              {continuousStateText(p, t)}
            </div>
            {active && addsToStageLabel(p.step) && (
              <div className="mt-2 text-[13px] font-semibold">{projectStepLabel(p, t)}</div>
            )}
          </div>
        ) : (
          <div className="min-w-[150px] flex-[0_1_170px] compact:flex-[1_1_100%]">
            {compact && (
              <div className="mb-2">
                <div className="text-xs font-semibold text-(--v2-ink3)">{t('dash.currentStage')}</div>
                <div data-testid="stage-name" className="text-[22px] font-bold tracking-[-0.02em]">
                  {t(`stage.${stageFromStep(p.step).toLowerCase()}`)}
                </div>
              </div>
            )}
            <div className="text-[30px] leading-[1.1] font-bold tracking-[-0.03em] text-(--v2-bluetext)">
              {Math.round(displayProgress(p))}%
            </div>
            <div className="mt-2.5">
              <ProgressBar value={displayProgress(p)} label={t('dashboard.progress')} />
            </div>
            {active && addsToStageLabel(p.step) && (
              <div className="mt-2 text-[13px] font-semibold">{projectStepLabel(p, t)}</div>
            )}
          </div>
        )}
        <div className="min-w-0 flex-[1_1_400px] compact:flex-[1_1_100%]">
          <Stepper
            steps={stageKeys.map((k) => t(`stage.${k}`))}
            current={current}
            label={t('projectDetail.stagesLabel')}
          />
        </div>
        {p.leadName && (
          <div className="flex items-center gap-2.5">
            <Avatar name={p.leadName} size={32} />
            <div>
              <div className="font-semibold">{p.leadName}</div>
              <div className="text-xs text-(--v2-ink3)">{t('projectDetail.lead')}</div>
            </div>
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-3 border-t border-(--v2-line) pt-4 compact:grid compact:grid-cols-2 compact:gap-x-4">
        {continuous ? (
          <>
            <Metric id="metric-rate" label={t('continuous.rateLabel')} value={rateText(p.pointRate, p.currency, t)} />
            {p.billing && (
              <Metric id="metric-billed" label={t('period.billing.billed')} value={money(p.billing.billedAmount)} />
            )}
            <Metric id="metric-paid" label={t('projectDetail.metricPaid')} value={money(ownPaid(p))} />
            {p.billing && (
              <Metric id="metric-outstanding" label={t('period.billing.outstanding')} value={money(p.billing.outstandingAmount)} />
            )}
          </>
        ) : (
          <>
            <Metric id="metric-value" label={t('projectDetail.metricValue')} value={money(p.price)} />
            <Metric
              id="metric-paid"
              label={t('projectDetail.metricPaid')}
              value={`${money(ownPaid(p))} (${Math.round(paidPercent(p))}%)`}
            />
            <Metric
              id="metric-days"
              label={t('projectDetail.metricDays')}
              value={
                p.developmentDays != null ? t('projectDetail.daysUnit', { n: p.developmentDays }) : '—'
              }
            />
          </>
        )}
        <Metric
          id="metric-contracts"
          label={t('projectDetail.metricContracts')}
          value={String(signedContracts(documents))}
        />
      </div>
      {children}
    </section>
  )
}

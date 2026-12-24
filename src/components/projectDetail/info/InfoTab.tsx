import { useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ProjectDetailResponse } from '../../../api/types'
import type { TFn } from '../../../data/i18n'
import { depositOf, formatMoney } from '../../../data/money'
import { isContinuous, rateText } from '../../../data/continuous'
import { ownPaid, paidPercent } from '../../../data/projectBalance'
import { canDecidePrice, priceStateOf, stageFromStep } from '../../../data/projectStep'
import { relativeTime } from '../../../data/utils'
import { ActivityChanges } from '../../ActivityChanges'
import { activityText } from '../../../data/systemText'
import { EntitySummary } from '../../EntitySummary'
import { BillingSummary } from '../../invoices/BillingSummary'
import { ProjectSpecList } from '../../ProjectSpecList'
import { Ico } from '../../shared'
import { Avatar, Card, ProgressBar } from '../../ui'
import type { References } from './useReferences'
import { useScrollIntoView } from './useReferences'

interface Props {
  project: ProjectDetailResponse
  refs: References
  t: TFn
  /** US-124/125: no new files while the project is paused or cancelled. */
  uploadDisabled?: boolean
}

const H2 = 'm-0 text-base font-bold tracking-tight text-v2-ink'

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 rounded-v2-md border-[1.5px] border-dashed border-v2-line2 px-4 py-5 text-center text-v2-sm text-v2-ink3">
      {children}
    </p>
  )
}

/** The Info tab (US-79): description, specs, activity, links, payment, entity and files. */
export function InfoTab({ project: p, refs, t, uploadDisabled }: Props) {
  const stage = stageFromStep(p.step)
  const links = [
    {
      key: 'board',
      href: p.links?.boardLink,
      hint: t('detail.linkHint.board'),
      label: t('detail.goToBoard'),
      icon: <Ico.grid />,
    },
    {
      key: 'design',
      href: p.links?.designLink,
      hint: t('detail.linkHint.design'),
      label: t('detail.goToDesign'),
      icon: <Ico.external />,
    },
    {
      key: 'docs',
      href: p.links?.documentsLink,
      hint: t('detail.linkHint.docs'),
      label: t('detail.goToDocs'),
      icon: <Ico.doc />,
    },
    {
      key: 'repo',
      href: p.links?.repoLink,
      hint: t('detail.linkHint.repo'),
      label: t('detail.goToRepo'),
      icon: <Ico.code />,
    },
    {
      key: 'meeting',
      href: p.links?.meetingLink,
      hint: t('detail.linkHint.meeting'),
      label: t('detail.goToMeeting'),
      icon: <Ico.spark />,
    },
  ].filter((l): l is typeof l & { href: string } => !!l.href)
  // During Build the links are where the client follows progress, so they get a prominent panel.
  const highlightLinks = stage === 'BUILD' && links.length > 0
  const activity = p.recentActivity ?? []

  return (
    <div className="flex flex-wrap items-start gap-6 compact:gap-[18px]">
      <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-6 compact:flex-[1_1_100%] compact:gap-[18px]">
        {p.description && (
          <Card padded>
            <h3 className={`${H2} mb-2`}>{t('projectTabs.description')}</h3>
            <p className="m-0 text-v2-base leading-relaxed wrap-anywhere whitespace-pre-wrap text-v2-ink">
              {p.description}
            </p>
          </Card>
        )}

        {highlightLinks && (
          <Card padded>
            <h3 className={H2}>{t('detail.buildLinksTitle')}</h3>
            <p className="mt-1 mb-4 text-v2-sm text-v2-ink3">{t('detail.buildLinksSub')}</p>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
              {links.map((l) => (
                <a
                  key={l.key}
                  href={l.href}
                  target="_blank"
                  rel="noreferrer"
                  className="orivo-link-tile flex min-h-11 min-w-0 items-center gap-3 rounded-v2-md border border-v2-line bg-v2-surface p-3.5 no-underline"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-v2-sm bg-v2-blue-solid text-lg text-white">
                    {l.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-v2-base font-semibold text-v2-ink">{l.label}</span>
                    <span className="block truncate text-v2-xs text-v2-ink3">{l.hint}</span>
                  </span>
                </a>
              ))}
            </div>
          </Card>
        )}

        <ProjectSpecList v2 kind="featureSpecs" projectId={p.id} entries={p.featureSpecs} t={t} />
        <ProjectSpecList v2 kind="nonFunctional" projectId={p.id} entries={p.nonFunctional} t={t} />

        <Card>
          <div className="flex flex-wrap items-center gap-3 border-b border-v2-line px-6 py-[18px] compact:px-4">
            <h3 className={`${H2} flex-1 text-lg`}>{t('detail.activity')}</h3>
            <span className="text-v2-sm text-v2-ink3">{t('common.lastDays')}</span>
          </div>
          {activity.length === 0 ? (
            <div className="p-5">
              <Empty>{t('common.noActivity')}</Empty>
            </div>
          ) : (
            <ol className="m-0 list-none px-6 pt-2 pb-3 compact:px-4">
              {activity.map((a) => (
                <li key={a.id} className="flex gap-3.5 py-2.5">
                  <Avatar name={a.actorName} size={32} />
                  <div className="min-w-0 wrap-anywhere">
                    <div className="leading-snug text-v2-ink">
                      <span className="font-bold">{a.actorName}</span>{' '}
                      <span className="text-v2-ink2">{activityText(a.action, t, p.currency)}</span>
                    </div>
                    <ActivityChanges changes={a.changes} currency={p.currency ?? undefined} t={t} />
                    <div className="text-v2-xs text-v2-ink3">{relativeTime(a.createdAt, t)}</div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <aside className="flex min-w-0 max-w-full flex-[1_1_320px] flex-col gap-6 compact:flex-[1_1_100%] compact:gap-[18px]">
        <PaymentCard project={p} t={t} />
        <EntitySummary v2 project={p} t={t} />
        {links.length > 0 && !highlightLinks && (
          <Card padded>
            <h3 className={`${H2} mb-3.5`}>{t('detail.links')}</h3>
            <ul className="m-0 flex list-none flex-col p-0">
              {links.map((l) => (
                <li key={l.key}>
                  <a
                    href={l.href}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-h-11 items-center gap-3 py-1.5 no-underline"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-v2-sm bg-v2-blue-bg text-v2-blue">
                      {l.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-v2-sm font-semibold text-v2-ink">{l.label}</span>
                      <span className="block truncate text-v2-xs text-v2-ink3">{l.href}</span>
                    </span>
                    <Ico.external style={{ fontSize: 14 }} />
                  </a>
                </li>
              ))}
            </ul>
          </Card>
        )}
        <FilesCard refs={refs} t={t} uploadDisabled={uploadDisabled} />
      </aside>
    </div>
  )
}

function PaymentCard({ project: p, t }: { project: ProjectDetailResponse; t: TFn }) {
  const priceState = priceStateOf(p)
  const deposit = p.price != null ? depositOf(p.price, p.currency) : null
  // US-125: nothing is due on a cancelled project, so only what was paid is shown.
  const cancelled = p.status === 'CANCELLED'
  // US-137: a rate per point, no total price, deposit or balance.
  if (isContinuous(p))
    return (
      <Card padded>
        <h3 className={`${H2} mb-3.5`}>{t('detail.payment')}</h3>
        {!cancelled && priceState !== 'CONFIRMED' && (
          <p className="mt-0 mb-3.5 text-v2-sm leading-normal text-v2-ink">
            {t(`continuous.priceStatus.${priceState}`)}
          </p>
        )}
        <div className="text-v2-xs font-semibold tracking-wider text-v2-ink3 uppercase">
          {t('continuous.rateLabel')}
        </div>
        <div data-testid="point-rate" className="v2-num text-[22px] font-bold tracking-tight text-v2-ink">
          {rateText(p.pointRate, p.currency, t)}
        </div>
        <p className="mt-2 mb-0 text-v2-sm leading-normal text-v2-ink2">{t('continuous.billingRule')}</p>
        {p.billing && (
          <div className="mt-3 border-t border-v2-fill pt-2.5">
            <BillingSummary billing={p.billing} currency={p.currency ?? undefined} t={t} />
            {p.billing.invoiceCount > 0 && (
              <Link to="/app/payments" className="mt-2 inline-block text-v2-sm font-semibold text-v2-blue">
                {t('period.billing.view')}
              </Link>
            )}
          </div>
        )}
        {!p.billing && ownPaid(p) > 0 && (
          <div className="mt-3 flex justify-between gap-3 border-t border-v2-fill pt-2.5 text-v2-sm">
            <span className="text-v2-ink3">{t('projectDetail.metricPaid')}</span>
            <span className="v2-num font-semibold text-v2-ink">{formatMoney(ownPaid(p), p.currency)}</span>
          </div>
        )}
      </Card>
    )
  return (
    <Card padded>
      <h3 className={`${H2} mb-3.5`}>{t('detail.payment')}</h3>
      {!cancelled && priceState !== 'CONFIRMED' && (
        <div className="mb-4 rounded-v2-md border border-v2-line bg-v2-bg p-3.5">
          <div className="text-v2-sm leading-normal text-v2-ink">
            {t(`detail.priceStatus.${priceState}`)}
          </div>
          {canDecidePrice(p) && p.price != null && (
            <>
              <div className="mt-3 text-v2-xs font-semibold tracking-wider text-v2-ink3 uppercase">
                {t('detail.estimatedPrice')}
              </div>
              <div className="v2-num text-[22px] font-bold tracking-tight text-v2-ink">
                {formatMoney(p.price, p.currency)}
              </div>
            </>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="v2-num text-[26px] font-bold tracking-tight text-v2-ink">
          {formatMoney(ownPaid(p), p.currency)}
        </span>
        <span className="text-v2-sm text-v2-ink3">
          / {p.price != null ? formatMoney(p.price, p.currency) : '—'}
        </span>
      </div>
      {!!p.crPaid && (
        <div className="mt-2 flex justify-between gap-3 text-v2-sm">
          <span className="text-v2-ink3">{t('cr.paidTotal')}</span>
          <span className="v2-num font-semibold text-v2-ink">
            {formatMoney(p.crPaid, p.currency)}
          </span>
        </div>
      )}
      <div className="mt-2 flex justify-between gap-3 text-v2-sm">
        <span className="text-v2-ink3">{t('contractLock.days')}</span>
        <span data-testid="development-days" className="v2-num font-semibold text-v2-ink">
          {p.developmentDays ?? '—'}
        </span>
      </div>
      {!cancelled && (
        <>
          <div className="my-3">
            <ProgressBar value={paidPercent(p)} label={t('detail.payment')} />
          </div>
          <div className="flex items-center gap-2.5 border-t border-v2-fill py-2.5 text-v2-sm">
            <div className="flex flex-1 items-center gap-2.5">
              <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-v2-fill text-v2-ok">
                <Ico.check style={{ fontSize: 13 }} />
              </span>
              <span className="text-v2-ink">{t('detail.deposit')}</span>
            </div>
            <b className="v2-num">{deposit != null ? formatMoney(deposit, p.currency) : '—'}</b>
          </div>
          <div className="flex items-center gap-2.5 border-t border-v2-fill py-2.5 text-v2-sm">
            <div className="flex flex-1 items-center gap-2.5">
              <span className="size-[22px] shrink-0 rounded-full border-[1.5px] border-dashed border-v2-ink3" />
              <span className="text-v2-ink2">{t('detail.finalBalance')}</span>
            </div>
            <span className="v2-num text-v2-ink2">
              {p.price != null && deposit != null
                ? formatMoney(p.price - deposit, p.currency)
                : '—'}
            </span>
          </div>
        </>
      )}
    </Card>
  )
}

function FilesCard({
  refs,
  t,
  uploadDisabled,
}: {
  refs: References
  t: TFn
  uploadDisabled?: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const errorRef = useScrollIntoView(refs.uploadError)
  const list = refs.list ?? []
  return (
    <Card padded>
      <h3 className={`${H2} mb-3.5`}>{t('detail.filesRefs')}</h3>
      <input
        ref={input}
        type="file"
        multiple
        accept=".png,.jpg,.jpeg,.pdf"
        className="hidden"
        data-testid="reference-input"
        onChange={(e) => {
          void refs.add(e.target.files)
          e.target.value = ''
        }}
      />
      <button
        type="button"
        disabled={refs.uploading || uploadDisabled}
        onClick={() => input.current?.click()}
        className="flex min-h-11 w-full cursor-pointer flex-col items-center gap-1.5 rounded-v2-md border-[1.5px] border-dashed border-[#b8cbff] bg-v2-blue-bg px-3 py-5 font-semibold text-v2-blue disabled:cursor-default disabled:opacity-60"
      >
        <Ico.upload style={{ fontSize: 22 }} />
        {refs.uploading ? t('common.loading') : t('projectDetail.info.upload')}
      </button>
      {refs.uploadError && (
        <div ref={errorRef} role="alert" className="v2-error mt-3">
          {refs.uploadError}
        </div>
      )}
      <div className="mt-3">
        {refs.loading ? (
          <p className="m-0 p-3 text-center text-v2-sm text-v2-ink3">{t('common.loading')}</p>
        ) : list.length === 0 ? (
          <p className="m-0 p-3 text-center text-v2-sm text-v2-ink3">{t('common.noFiles')}</p>
        ) : (
          <ul className="m-0 flex list-none flex-col p-0">
            {list.map((f) => (
              <li
                key={f.id}
                className="flex items-center gap-3 border-t border-v2-fill py-2.5 first:border-t-0"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-v2-sm bg-v2-fill font-mono text-[10px] font-bold tracking-wider text-v2-ink2 uppercase">
                  {f.kind}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-v2-sm font-semibold text-v2-ink compact:whitespace-normal compact:wrap-anywhere">
                    {f.name}
                  </span>
                  {f.fileSize && (
                    <span className="block text-v2-xs text-v2-ink3">{f.fileSize}</span>
                  )}
                </span>
                <button
                  type="button"
                  disabled={refs.opening.has(f.id)}
                  onClick={() => void refs.open(f.id)}
                  aria-label={`${t('detail.openLink')}: ${f.name}`}
                  className="flex size-11 cursor-pointer items-center justify-center rounded-v2-sm border-0 bg-transparent text-v2-ink2 hover:bg-v2-fill disabled:cursor-default disabled:opacity-50"
                >
                  <Ico.external style={{ fontSize: 14 }} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  )
}

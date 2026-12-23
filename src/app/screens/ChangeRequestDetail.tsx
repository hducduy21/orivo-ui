import axios from 'axios'
import { Fragment, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { changeRequestsApi } from '../../api/changeRequests'
import type { ChangeRequestDetail } from '../../api/types'
import { AccessDenied } from '../../components/AccessDenied'
import { AdminWorkflowActions } from '../../components/changeRequests/AdminWorkflowActions'
import { AdminPricePanel } from '../../components/changeRequests/AdminPricePanel'
import { AppendixOrivoSign } from '../../components/changeRequests/AppendixOrivoSign'
import { AppendixGeneration } from '../../components/changeRequests/AppendixGeneration'
import { AppendixIdentity } from '../../components/changeRequests/AppendixIdentity'
import { AppendixSection } from '../../components/changeRequests/AppendixSection'
import { AppendixSignedInfo } from '../../components/changeRequests/AppendixSignedInfo'
import { ChangeRequestAttachments } from '../../components/changeRequests/ChangeRequestAttachments'
import { ChangeRequestStatusBadge } from '../../components/changeRequests/ChangeRequestStatusBadge'
import { CustomerCrView } from '../../components/changeRequests/CustomerCrView'
import { CrLifecycleActions } from '../../components/changeRequests/CrLifecycleActions'
import { LoadError } from '../../components/LoadError'
import { SkeletonBlock } from '../../components/ui'
import { Card, StagePipeline } from '../../components/shared'
import { isAccessDenied } from '../../data/accessDenied'
import { crActionError, isStaleCrError } from '../../data/changeRequestActions'
import type { TFn } from '../../data/i18n'
import { formatMoney } from '../../data/money'
import { isCrFrozen } from '../../data/projectPause'
import { stageFromStep, stepLabel } from '../../data/projectStep'
import { parseServerDate } from '../../data/serverDate'
import { formatUiDate, stageIndex } from '../../data/utils'
import { useAsync } from '../../hooks/useAsync'

/** The only cancel reason the server writes; shown translated. */
const WITHDRAWN = 'Withdrawn by customer'

type Props = {
  t: TFn
  area: 'app' | 'admin'
  /** Set inside the project's CR tab, which stays mounted while the URL has no CR id. */
  embedded?: { projectId: string; crId: string }
  onInvoicePaid?: () => void
}

export function ScreenChangeRequestDetail({ t, area, embedded, onInvoicePaid }: Props) {
  const params = useParams()
  const { projectId = '', crId = '' } = embedded ?? params
  const { data, loading, errorCause, refetch } = useAsync(() => changeRequestsApi.get(crId), [crId])
  // An action response replaces the loaded CR until the next load.
  const [updated, setUpdated] = useState<{
    base: ChangeRequestDetail | null
    cr: ChangeRequestDetail
  } | null>(null)
  // Kept above the action slot: a reload after the error may remove the panel that failed.
  const [failure, setFailure] = useState<{ crId: string; text: string } | null>(null)
  // `useAsync` keeps the previous result while loading: never show another CR's data.
  const latest = updated && updated.base === data ? updated.cr : data
  const cr = latest?.id === crId ? latest : null
  const project = `/${area}/projects/${projectId}`
  const list = `${project}?tab=change-requests`
  const page = embedded ? 'min-w-0' : 'rsp-page'
  const Title = embedded ? 'h2' : 'h1'
  const back = (
    <Link to={list} className="text-[13px] font-semibold text-(--blue-600) no-underline">
      {t('cr.detail.back')}
    </Link>
  )
  const notFound = (
    <div className={page}>
      {back}
      <Title className="mt-4 text-xl font-bold text-(--app-ink)">{t('cr.detail.notFound')}</Title>
    </div>
  )

  if (loading && !cr) {
    return (
      <div className="rsp-page">
        <SkeletonBlock lines={6} label={t('common.loading')} />
      </div>
    )
  }
  if (axios.isAxiosError(errorCause) && errorCause.response?.status === 404) return notFound
  if (isAccessDenied(errorCause)) return <AccessDenied t={t} />
  if (errorCause || !cr) {
    return (
      <div className={page}>
        {back}
        <LoadError t={t} message={t('cr.detail.loadError')} onRetry={refetch} />
      </div>
    )
  }
  if (cr.projectId !== projectId) return notFound

  const date = (iso: string) => formatUiDate(parseServerDate(iso), t)
  const actionsAllowed = cr.status === 'ACTIVE' && !isCrFrozen(cr)

  const actions = {
    t,
    reloading: loading,
    onReload: refetch,
    onStart: () => setFailure(null),
    onUpdated: (next: ChangeRequestDetail) => {
      setUpdated({ base: data, cr: next })
      // The appendix is generated after the action commits: the response can be one step behind.
      if (next.step === 'CONFIRM_CONTRACT_GENERATING') refetch()
    },
    onError: (err: unknown) => {
      setFailure({ crId, text: crActionError(err, t) })
      if (isStaleCrError(err)) refetch()
    },
  }

  if (area === 'app') {
    return (
      <CustomerCrView
        cr={cr}
        t={t}
        actions={actions}
        actionsAllowed={actionsAllowed}
        failure={failure?.crId === crId ? failure.text : null}
        embedded={Boolean(embedded)}
        back={back}
        createdAt={t('cr.detail.created', { date: date(cr.createdAt) })}
        notes={
          <>
            {cr.projectCancelled && (
              <div
                role="note"
                className="rounded-v2-md border border-v2-line bg-v2-warn/10 px-4 py-3 text-v2-ink"
              >
                {t('cr.detail.frozen')}
              </div>
            )}
            {cr.projectStatus === 'PAUSED' && (
              <div
                role="note"
                className="rounded-v2-md border border-v2-line bg-v2-warn/10 px-4 py-3 text-v2-ink"
              >
                {t('pause.crNote')}
              </div>
            )}
            {cr.status === 'REJECTED' && (
              <ClosedNote
                title={t('cr.detail.rejectionReason')}
                reason={cr.rejectionReason}
                date={cr.rejectedAt ? date(cr.rejectedAt) : null}
              />
            )}
            {cr.status === 'CANCELLED' && (
              <ClosedNote
                title={t('cr.detail.cancelReason')}
                reason={cr.cancelReason === WITHDRAWN ? t('cr.detail.withdrawn') : cr.cancelReason}
                date={cr.cancelledAt ? date(cr.cancelledAt) : null}
              />
            )}
            {cr.status === 'COMPLETED' && cr.completedAt && (
              <div className="v2-card v2-card-pad font-semibold">
                {t('cr.detail.completed', { date: date(cr.completedAt) })}
              </div>
            )}
          </>
        }
        showCreateNew={cr.status !== 'ACTIVE' && !isCrFrozen(cr)}
        createNewHref={list}
        onRefresh={refetch}
        onInvoicePaid={() => {
          refetch()
          onInvoicePaid?.()
        }}
      />
    )
  }

  return (
    <div className={page}>
      {back}
      <header className="mt-3 mb-5">
        <div className="mb-1.5 flex flex-wrap items-center gap-2.5 text-[12px] text-(--app-ink2)">
          <span className="font-mono text-(--app-ink3)">{cr.code}</span>
          <ChangeRequestStatusBadge cr={cr} t={t} />
          <span>{t('cr.detail.created', { date: date(cr.createdAt) })}</span>
        </div>
        <Title className="orivo-display m-0 text-[26px] font-bold wrap-anywhere text-(--app-ink)">
          {cr.title}
        </Title>
        <p className="mt-1 mb-0 text-[13px] wrap-anywhere text-(--app-ink2)">
          {[cr.projectCode, cr.projectName].filter(Boolean).join(' · ')}
        </p>
      </header>

      <CrStageCard cr={cr} t={t} />

      {cr.projectCancelled && (
        <div
          role="note"
          className="mb-4 rounded-lg border border-(--accent-amber) bg-(--app-surface) px-3.5 py-2.5 text-[13px] text-(--app-ink)"
        >
          {t('cr.detail.frozen')}
        </div>
      )}
      {cr.projectStatus === 'PAUSED' && (
        <div
          role="note"
          className="mb-4 rounded-lg border border-(--accent-amber) bg-(--app-surface) px-3.5 py-2.5 text-[13px] text-(--app-ink)"
        >
          {t('pause.crNote')}
        </div>
      )}
      {cr.status === 'REJECTED' && (
        <ClosedNote
          title={t('cr.detail.rejectionReason')}
          reason={cr.rejectionReason}
          date={cr.rejectedAt ? date(cr.rejectedAt) : null}
        />
      )}
      {cr.status === 'CANCELLED' && (
        <ClosedNote
          title={t('cr.detail.cancelReason')}
          reason={cr.cancelReason === WITHDRAWN ? t('cr.detail.withdrawn') : cr.cancelReason}
          date={cr.cancelledAt ? date(cr.cancelledAt) : null}
        />
      )}

      {cr.status === 'COMPLETED' && cr.completedAt && (
        <div className="mb-4 rounded-lg border border-(--app-border) bg-(--app-surface) px-3.5 py-2.5 text-[13px] font-semibold text-(--app-ink)">
          {t('cr.detail.completed', { date: date(cr.completedAt) })}
        </div>
      )}

      <div className="flex flex-col gap-4">
        {/* Action panels of US-25..30 go here; `refetch` reloads the CR after an action. */}
        {failure?.crId === crId && (
          <div
            role="alert"
            className="rounded-lg border border-red-600 bg-(--app-surface) px-3.5 py-2.5 text-[13px] text-red-600"
          >
            {failure.text}
          </div>
        )}
        {actionsAllowed && (
          <div data-testid="cr-actions" className="flex flex-col gap-4 empty:hidden">
            <Fragment key={cr.id}>
              <AdminPricePanel cr={cr} {...actions} />
              <AdminWorkflowActions cr={cr} {...actions} />
              <CrLifecycleActions cr={cr} {...actions} />
              <AppendixGeneration cr={cr} {...actions} admin onRefresh={refetch} />
            </Fragment>
          </div>
        )}

        {/* Sibling keys must differ: duplicates leave stale copies of a block (BUG-089). */}
        {<AppendixIdentity key={`identity-${cr.id}`} cr={cr} {...actions} />}
        {<AppendixOrivoSign key={`orivo-${cr.id}`} cr={cr} {...actions} />}
        <AppendixSignedInfo
          cr={cr}
          t={t}
          area={area}
          onInvoicePaid={() => {
            refetch()
            onInvoicePaid?.()
          }}
        />

        {cr.appendixAvailable && <AppendixSection key={appendixVersion(cr)} cr={cr} t={t} />}

        <Card pad={20}>
          <h2 className="mt-0 mb-2 text-sm font-semibold text-(--app-ink)">
            {t('cr.form.description')}
          </h2>
          <p className="m-0 text-[14px] leading-relaxed wrap-anywhere whitespace-pre-wrap text-(--app-ink)">
            {cr.description}
          </p>
        </Card>

        <Card pad={20}>
          <h2 className="mt-0 mb-3 text-sm font-semibold text-(--app-ink)">
            {t('cr.detail.cost')}
          </h2>
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13.5px] tabular-nums">
            <dt className="text-(--app-ink2)">{t('cr.detail.price')}</dt>
            <dd className="m-0 text-right font-semibold text-(--app-ink)">
              {cr.price == null ? t('cr.notPriced') : formatMoney(cr.price, cr.currency)}
            </dd>
            <dt className="text-(--app-ink2)">{t('cr.deposit')}</dt>
            <dd className="m-0 text-right text-(--app-ink)">
              {formatMoney(cr.deposit, cr.currency)}
            </dd>
          </dl>
        </Card>

        <ChangeRequestAttachments
          key={`files-${cr.id}`}
          crId={cr.id}
          attachments={cr.attachments}
          t={t}
        />
      </div>
    </div>
  )
}

/** The CR's own stage, in the style of the project's (US-64). */
function CrStageCard({ cr, t }: { cr: ChangeRequestDetail; t: TFn }) {
  // A rejected CR stops where it is, like a cancelled one.
  const status = cr.status === 'REJECTED' ? 'CANCELLED' : cr.status
  return (
    <Card pad={20} style={{ marginBottom: 16 }}>
      <section aria-label={t('dash.currentStage')}>
        <h2 className="m-0 text-sm font-semibold text-(--app-ink)">{t('dash.currentStage')}</h2>
        <p className="mt-1 mb-4 text-[13px] text-(--app-ink2)">{stepLabel(cr.step, t)}</p>
        <StagePipeline stage={stageIndex(stageFromStep(cr.step))} status={status} t={t} />
      </section>
    </Card>
  )
}

/** Changes whenever the stored PDF is rewritten, so the viewer fetches it again. */
function appendixVersion(cr: ChangeRequestDetail) {
  return [cr.id, cr.appendixGeneratedAt, cr.customerSignedAt, cr.orivoSignedAt].join('|')
}

function ClosedNote({
  title,
  reason,
  date,
}: {
  title: string
  reason?: string | null
  date: string | null
}) {
  return (
    <div className="mb-4 rounded-lg border border-(--app-border) bg-(--app-surface) px-3.5 py-2.5 text-[13px]">
      <div className="font-semibold text-(--app-ink)">
        {title}
        {date ? ` · ${date}` : ''}
      </div>
      <div className="mt-1 wrap-anywhere whitespace-pre-wrap text-(--app-ink2)">
        {reason || '—'}
      </div>
    </div>
  )
}

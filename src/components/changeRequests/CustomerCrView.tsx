import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { changeRequestsApi } from '../../api/changeRequests'
import type { ChangeRequestDetail } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { appendixWaitingStep, canSignAppendix } from '../../data/changeRequestActions'
import { formatMoney } from '../../data/money'
import { stageFromStep, stepLabel } from '../../data/projectStep'
import { stageIndex } from '../../data/utils'
import { usePdfBlob } from '../../hooks/usePdfBlob'
import { useIsCompact } from '../../hooks/useIsCompact'
import { useShellTitle } from '../../app/shell/mobile/shellTitle'
import { DownloadPdfButton } from '../DownloadPdfButton'
import { PdfViewer } from '../PdfViewer'
import { Card, Pill, Stepper, type PillTone } from '../ui'
import { AppendixGeneration } from './AppendixGeneration'
import { AppendixSignedInfo } from './AppendixSignedInfo'
import { AppendixSignSuccess } from './AppendixSignSuccess'
import { AppendixSigning } from './AppendixSigning'
import { ChangeRequestAttachments } from './ChangeRequestAttachments'
import { CustomerPriceReview } from './CustomerPriceReview'
import { WithdrawAction } from './WithdrawAction'
import type { CrActionProps } from './useCrAction'

const DOWNLOAD_CODES = ['APPENDIX_NOT_FOUND', 'CHANGE_REQUEST_NOT_FOUND', 'FORBIDDEN_ACCESS']
const STAGES = ['requirements', 'confirm', 'build', 'handover']
const H2 = 'm-0 text-lg font-bold tracking-[-0.02em]'

type Props = {
  cr: ChangeRequestDetail
  t: TFn
  actions: Omit<CrActionProps, 'cr'>
  actionsAllowed: boolean
  /** Visible error of the last failed action. */
  failure: string | null
  /** Heading level of the title: h2 inside the project's CR tab. */
  embedded: boolean
  back: ReactNode
  createdAt: string
  /** Notes (frozen, rejected, cancelled, completed) shown under the stepper. */
  notes: ReactNode
  showCreateNew: boolean
  createNewHref: string
  onRefresh: () => void
  onInvoicePaid: () => void
}

function pillOf(cr: ChangeRequestDetail, t: TFn): { tone: PillTone; text: string } {
  if (cr.status !== 'ACTIVE') {
    const tone = { COMPLETED: 'green', REJECTED: 'red', CANCELLED: 'gray' } as const
    return { tone: tone[cr.status], text: t(`cr.status.${cr.status}`) }
  }
  if (cr.projectStatus === 'PAUSED') return { tone: 'amber', text: t('projectStatus.PAUSED') }
  const mine = cr.step === 'CONFIRM_PRICE_WAITING_CONFIRMATION' || canSignAppendix(cr)
  return { tone: mine ? 'amber' : 'blue', text: stepLabel(appendixWaitingStep(cr) ?? cr.step, t) }
}

/** Customer view of a change request (UI v2): header, stepper, state panel and summary cards. */
export function CustomerCrView(props: Props) {
  const { cr, t, actionsAllowed, embedded } = props
  // BUG-127: the signing card is replaced by a success panel once the owner signed in this view.
  const [signedId, setSignedId] = useState<string | null>(null)
  const compact = useIsCompact()
  useShellTitle(cr.code)
  const Title = 'h2'
  const pill = pillOf(cr, t)
  const stage = stageIndex(stageFromStep(cr.step))
  const projectLink = `/app/projects/${cr.projectId}`
  const signing = actionsAllowed && canSignAppendix(cr)
  const waitingStep = actionsAllowed ? appendixWaitingStep(cr) : null
  const fullySigned = Boolean(cr.orivoSignedAt)

  const top = (
    <>
      {props.failure && (
        <div role="alert" className="v2-error rounded-v2-md border border-v2-red px-4 py-3">
          {props.failure}
        </div>
      )}
      {actionsAllowed && (
        <div data-testid="cr-actions" className="flex flex-col gap-4 empty:hidden">
          <CustomerPriceReview cr={cr} {...props.actions} />
          <AppendixGeneration
            cr={cr}
            {...props.actions}
            admin={false}
            v2
            onRefresh={props.onRefresh}
          />
        </div>
      )}
      {fullySigned && (
        <Card padded className="flex flex-wrap items-center justify-between gap-3">
          <p className="m-0 font-semibold">{t('changeRequest.signedStarted')}</p>
          <Link
            to={`${projectLink}?tab=progress`}
            className="text-v2-sm font-semibold text-v2-blue no-underline hover:underline"
          >
            {t('changeRequest.viewProgress')}
          </Link>
        </Card>
      )}
      <AppendixSignedInfo cr={cr} t={t} area="app" onInvoicePaid={props.onInvoicePaid} />
      {waitingStep && (
        <div role="status" className="v2-card v2-card-pad font-semibold">
          {t(`step.${waitingStep}`)}
        </div>
      )}
    </>
  )

  const cost = (
    <Card padded>
      <h2 className={`${H2} mb-3.5`}>{t('cr.detail.cost')}</h2>
      <dl className="v2-num m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
        <dt className="text-v2-ink3">{t('cr.detail.price')}</dt>
        <dd className="m-0 text-right font-bold">
          {cr.price == null ? t('cr.notPriced') : formatMoney(cr.price, cr.currency)}
        </dd>
        <dt className="text-v2-ink3">{t('cr.deposit')}</dt>
        <dd className="m-0 text-right font-medium">{formatMoney(cr.deposit, cr.currency)}</dd>
      </dl>
    </Card>
  )
  const rest = (
    <>
      <Card padded>
        <h2 className={`${H2} mb-3.5`}>{t('cr.form.description')}</h2>
        <p className="m-0 leading-relaxed wrap-anywhere whitespace-pre-wrap text-v2-ink2">
          {cr.description}
        </p>
      </Card>
      <ChangeRequestAttachments
        key={`files-${cr.id}`}
        crId={cr.id}
        attachments={cr.attachments}
        t={t}
        v2
      />
    </>
  )

  const layout = cr.appendixAvailable ? (
    <AppendixLayout
      key={[cr.id, cr.appendixGeneratedAt, cr.customerSignedAt, cr.orivoSignedAt].join('|')}
      cr={cr}
      t={t}
      actions={props.actions}
      signing={signing}
      justSigned={signedId === cr.id}
      onSigned={() => setSignedId(cr.id)}
      top={top}
      cost={cost}
      rest={rest}
    />
  ) : (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-4 empty:hidden">{top}</div>
      <aside className="flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-start-1">
        {cost}
        {rest}
      </aside>
    </div>
  )

  return (
    <div
      className={
        embedded
          ? 'min-w-0'
          : 'mx-auto w-full max-w-[1280px] px-8 pt-8 pb-14 compact:px-4 compact:pt-5'
      }
    >
      <div className="flex flex-col gap-5">
        {!compact && <div>{props.back}</div>}
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3.5">
          <div className="min-w-0 flex-[1_1_360px]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-v2-sm text-v2-ink3">
              <span className="v2-mono">{cr.code}</span>
              <Pill tone={pill.tone}>{pill.text}</Pill>
              <span>{props.createdAt}</span>
            </div>
            <Title className="m-0 mt-1 text-[32px] leading-[1.12] font-bold tracking-[-0.03em] text-balance wrap-anywhere compact:text-[26px]">
              {cr.title}
            </Title>
            <p className="mt-1.5 mb-0 text-v2-ink2 wrap-anywhere">
              {t('changeRequest.ofProject')}{' '}
              <Link
                to={projectLink}
                className="font-semibold text-v2-blue no-underline hover:underline compact:inline-block compact:min-h-11 compact:py-3"
              >
                {[cr.projectCode, cr.projectName].filter(Boolean).join(' · ')}
              </Link>
            </p>
          </div>
          {actionsAllowed && <WithdrawAction cr={cr} {...props.actions} />}
        </div>

        <Card className="px-5 py-4">
          <section aria-label={t('dash.currentStage')}>
            <p className="m-0 mb-3 text-v2-sm text-v2-ink2">
              {stepLabel(appendixWaitingStep(cr) ?? cr.step, t)}
            </p>
            <Stepper
              label={t('changeRequest.stepperLabel')}
              steps={STAGES.map((s) => t(`stage.${s}`))}
              current={stage}
            />
          </section>
        </Card>

        {props.notes}
        {props.showCreateNew && (
          <p className="m-0">
            <Link
              to={props.createNewHref}
              className="text-v2-sm font-semibold text-v2-blue no-underline hover:underline"
            >
              {t('cr.actions.createNew')}
            </Link>
          </p>
        )}
        {layout}
      </div>
    </div>
  )
}

/** Appendix PDF with the signing card beside it while the owner has to sign (US-28). */
function AppendixLayout({
  cr,
  t,
  actions,
  signing,
  justSigned,
  onSigned,
  top,
  cost,
  rest,
}: {
  cr: ChangeRequestDetail
  t: TFn
  actions: Omit<CrActionProps, 'cr'>
  signing: boolean
  justSigned: boolean
  onSigned: () => void
  top: ReactNode
  cost: ReactNode
  rest: ReactNode
}) {
  const { pdf, reload } = usePdfBlob(cr.id, changeRequestsApi.appendix)
  const compact = useIsCompact()
  const fileName = `${cr.projectCode}-${cr.code}-appendix.pdf`

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-4">
        {top}
        <Card padded>
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <h2 className={H2}>{t('cr.appendix.title')}</h2>
            <DownloadPdfButton
              load={() => changeRequestsApi.downloadAppendix(cr.id)}
              fallbackName={fileName}
              label={t('cr.appendix.download')}
              loadingLabel={t('cr.appendix.downloading')}
              errorText={(code) =>
                t(
                  `cr.appendix.downloadErrors.${code && DOWNLOAD_CODES.includes(code) ? code : 'generic'}`,
                )
              }
            />
          </div>
          <section aria-label={t('cr.appendix.title')} className="min-w-0">
            <PdfViewer
              pdf={pdf}
              onRetry={reload}
              t={t}
              title={t('cr.appendix.title')}
              notFound={t('cr.appendix.notFound')}
              error={t('cr.appendix.error')}
              fileName={fileName}
            />
          </section>
        </Card>
      </div>
      <aside className="flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-start-1">
        {justSigned ? (
          <>
            <Card padded>
              <AppendixSignSuccess cr={cr} t={t} />
            </Card>
            {/* Phones keep price and deposit in every step. */}
            {compact && cost}
          </>
        ) : signing ? (
          <Card padded>
            <h2 className={`${H2} mb-4`}>{t('cr.sign.title')}</h2>
            <dl className="v2-num m-0 mb-5 border-b border-v2-line pb-3">
              <div className="flex justify-between gap-4 py-2">
                <dt className="text-v2-ink3">{t('changeRequest.confirmedPrice')}</dt>
                <dd className="m-0 text-right font-bold">
                  {cr.price == null ? '—' : formatMoney(cr.price, cr.currency)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2">
                <dt className="text-v2-ink3">{t('cr.deposit')}</dt>
                <dd className="m-0 text-right font-medium">
                  {formatMoney(cr.deposit, cr.currency)}
                </dd>
              </div>
            </dl>
            <AppendixSigning
              cr={cr}
              {...actions}
              viewable={pdf.status === 'ready'}
              onSigned={onSigned}
            />
          </Card>
        ) : (
          cost
        )}
        {rest}
      </aside>
    </div>
  )
}

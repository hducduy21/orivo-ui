import { useState } from 'react'
import { userApi } from '../../api/user'
import type { ContractInfo, ProjectDetailResponse, CustomerCountry } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { isContractCustomerSigned } from '../../data/identityVerification'
import { initialSigner } from '../../data/signerInfo'
import { useAsync } from '../../hooks/useAsync'
import { useContractPdf } from '../../hooks/useContractPdf'
import { LoadError } from '../LoadError'
import { PdfViewer } from '../PdfViewer'
import { ContractPdfPane } from '../sign/ContractPdfPane'
import { SignSuccessPanel } from '../sign/SignSuccessPanel'
import { SignerInfoPanel } from '../SignerInfoPanel'
import { SigningControls } from '../SigningControls'

interface Props {
  projectId: string
  /** Null until loaded. */
  project: ProjectDetailResponse | null
  isOwner: boolean
  t: TFn
  /** The project moved on: reload it. */
  onChanged: () => void
  /** UI v2 two-step signing layout (customer screen); the default keeps the compact layout. */
  layout?: 'default' | 'sign'
}

/** Contract PDF; the owner also gets the signer and signing panel while a signature is awaited. */
export function ContractWorkspace({
  projectId,
  project: p,
  isOwner,
  t,
  onChanged,
  layout = 'default',
}: Props) {
  const { pdf, reload } = useContractPdf(projectId)
  const [stale, setStale] = useState('')
  const [signed, setSigned] = useState(false)
  const sign = layout === 'sign'
  const customerSigned = !!p && isContractCustomerSigned(p)
  const showPanel =
    isOwner &&
    p?.status === 'ACTIVE' &&
    !customerSigned &&
    (p.step === 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN' ||
      p.step === 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION') &&
    pdf.status !== 'notFound'
  // Signed by the customer: nothing to edit, only say what is awaited.
  const waitingStep =
    isOwner &&
    p?.status === 'ACTIVE' &&
    (p.step === 'CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN' ||
      (customerSigned && p.step === 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION'))
      ? p.step
      : null

  function refresh(message: string) {
    setStale(message)
    reload()
    onChanged()
  }

  if (sign)
    return (
      <div className="flex min-w-0 flex-col gap-4">
        {stale && (
          <div role="alert" className="v2-error">
            {stale}
          </div>
        )}
        {!signed && waitingStep && (
          <div
            role="status"
            className="rounded-v2-sm border border-v2-line bg-v2-surface px-4 py-3 text-v2-base font-semibold"
          >
            {t(`step.${waitingStep}`)}
          </div>
        )}
        <div className="flex flex-wrap items-start gap-6 compact:gap-[18px]">
          <section aria-label={t('contractView.title')} className="min-w-0 flex-[999_1_520px] compact:flex-[1_1_100%]">
            <ContractPdfPane
              pdf={pdf}
              onRetry={reload}
              t={t}
              title={t('contractView.title')}
              notFound={t('contractView.notFound')}
              error={t('contractView.pdfError')}
              fileName="contract.pdf"
              number={p?.contract?.number}
            />
          </section>
          {(showPanel || signed) && (
            <section className="v2-card v2-card-pad min-w-0 flex-[1_1_380px] compact:flex-[1_1_100%]">
              {signed ? (
                <SignSuccessPanel
                  t={t}
                  projectId={projectId}
                  price={p?.price}
                  currency={p?.currency}
                  continuous={p?.contractType === 'CONTINUOUS'}
                />
              ) : (
                <OwnerPanel
                  country={p?.country}
                  projectId={projectId}
                  contract={p?.contract}
                  awaiting={p?.step === 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION'}
                  verified={!!p?.identityVerifiedAt}
                  t={t}
                  onRegenerated={() => refresh('')}
                  onSigned={() => {
                    setSigned(true)
                    refresh('')
                  }}
                  onStale={refresh}
                />
              )}
            </section>
          )}
        </div>
      </div>
    )

  return (
    <div className="min-w-0">
      {stale && (
        <div role="alert" className="mb-4 text-[13px] text-red-600">
          {stale}
        </div>
      )}
      {waitingStep && (
        <div
          role="status"
          className="mb-4 rounded-lg border border-(--app-border) bg-(--app-bg) px-4 py-3 text-sm font-semibold text-(--app-ink)"
        >
          {t(`step.${waitingStep}`)}
        </div>
      )}
      <div
        className={`grid items-start gap-[18px] ${showPanel ? 'lg:grid-cols-[minmax(0,1fr)_340px]' : ''}`}
      >
        <section aria-label={t('contractView.title')} className="min-w-0">
          <PdfViewer
            pdf={pdf}
            onRetry={reload}
            t={t}
            title={t('contractView.title')}
            notFound={t('contractView.notFound')}
            error={t('contractView.pdfError')}
            fileName="contract.pdf"
          />
        </section>
        {showPanel && (
          <OwnerPanel
            country={p.country}
            projectId={projectId}
            contract={p.contract}
            awaiting={p.step === 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION'}
            verified={!!p.identityVerifiedAt}
            t={t}
            onRegenerated={() => refresh('')}
            onSigned={() => refresh('')}
            onStale={refresh}
          />
        )}
      </div>
    </div>
  )
}

type OwnerPanelProps = {
  projectId: string
  /** The project's country; the profile's when the project has none. */
  country?: CustomerCountry
  contract: ContractInfo | null | undefined
  awaiting: boolean
  verified: boolean
  t: TFn
  onRegenerated: () => void
  onSigned: () => void
  onStale: (message: string) => void
}

/** Loads the own profile first, so the form is prefilled once and never overwritten. */
function OwnerPanel({ onSigned, country, ...props }: OwnerPanelProps) {
  const profile = useAsync(userApi.profile)
  const signerCountry = country ?? profile.data?.country
  if (profile.data)
    return (
      <SignerInfoPanel
        {...props}
        global={signerCountry === 'GLOBAL'}
        initial={initialSigner(props.contract, profile.data, signerCountry)}
      >
        {(ready) => (
          <SigningControls
            projectId={props.projectId}
            ready={ready}
            t={props.t}
            onSigned={onSigned}
            onStale={props.onStale}
          />
        )}
      </SignerInfoPanel>
    )
  if (profile.error)
    return (
      <LoadError
        t={props.t}
        message={props.t('contractView.profileError')}
        onRetry={profile.refetch}
      />
    )
  return (
    <div role="status" className="p-5 text-sm text-(--app-ink2)">
      {props.t('common.loading')}
    </div>
  )
}

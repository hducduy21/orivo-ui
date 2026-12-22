import { useState } from 'react'
import { userApi } from '../../api/user'
import type { ContractInfo, ProjectDetailResponse } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { prefillSigner } from '../../data/signerInfo'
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
  const showPanel =
    isOwner &&
    p?.status === 'ACTIVE' &&
    p.step === 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN' &&
    pdf.status !== 'notFound'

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
        {isOwner &&
          !signed &&
          p?.status === 'ACTIVE' &&
          p.step === 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION' && (
            <div
              role="status"
              className="rounded-v2-sm border border-v2-line bg-v2-surface px-4 py-3 text-v2-base font-semibold"
            >
              {t(`step.${p.step}`)}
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
                />
              ) : (
                <OwnerPanel
                  projectId={projectId}
                  contract={p?.contract}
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
      {isOwner &&
        p?.status === 'ACTIVE' &&
        p.step === 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION' && (
          <div
            role="status"
            className="mb-4 rounded-lg border border-(--app-border) bg-(--app-bg) px-4 py-3 text-sm font-semibold text-(--app-ink)"
          >
            {t(`step.${p.step}`)}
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
            projectId={projectId}
            contract={p.contract}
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
  contract: ContractInfo | null | undefined
  t: TFn
  onRegenerated: () => void
  onSigned: () => void
  onStale: (message: string) => void
}

/** Loads the own profile first, so the form is prefilled once and never overwritten. */
function OwnerPanel({ onSigned, ...props }: OwnerPanelProps) {
  const profile = useAsync(userApi.profile)
  if (profile.data)
    return (
      <SignerInfoPanel {...props} initial={prefillSigner(profile.data)}>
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

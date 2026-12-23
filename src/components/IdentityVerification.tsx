import { useState } from 'react'
import type {
  IdentityVerification as VerificationRecord,
  IdentityVerificationRequest,
} from '../api/types'
import type { TFn } from '../data/i18n'
import { formatVerifiedTime, type VerifyFailure } from '../data/identityVerification'
import { IdentityVerifyDialog } from './IdentityVerifyDialog'

interface Props {
  t: TFn
  /** The action is offered: the document waits for verification and may be acted on. */
  awaiting: boolean
  verifiedAt: string | null | undefined
  /** Method, note and verifier (admin responses). */
  record?: VerificationRecord | null
  documentRevision: number
  /** Blocks the button while the record is being loaded again. */
  disabled?: boolean
  /** Sends the verification; resolves to the failure, or null. */
  onVerify: (request: IdentityVerificationRequest) => Promise<VerifyFailure | null>
}

/** "Verify identity" action that turns into the record (project contract US-116, CR appendix US-117). */
export function IdentityVerification({
  t,
  awaiting,
  verifiedAt,
  record,
  documentRevision,
  disabled,
  onVerify,
}: Props) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')

  // BUG-075: the refetched record may no longer be awaiting; the error stays visible.
  // BUG-084: after later steps the verification stays visible as an audit trail.
  const verified = verifiedAt ? (
    <VerifiedRecord time={verifiedAt} record={record} t={t} />
  ) : null

  return (
    <>
      {verified}
      {awaiting && !verifiedAt && (
        <div className="flex flex-col gap-2">
          <p className="m-0 text-[12.5px] text-(--app-ink2)">{t('contractView.identity.helper')}</p>
          <button
            type="button"
            onClick={() => {
              setError('')
              setOpen(true)
            }}
            disabled={disabled}
            className="cursor-pointer self-start rounded-[7px] border-0 bg-(--blue-600) px-3 py-2 text-[13px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--blue-600) disabled:cursor-default disabled:opacity-60"
          >
            {t('contractView.identity.button')}
          </button>
        </div>
      )}
      {error && !verifiedAt && (
        <div role="alert" className="text-[12.5px] text-red-600">
          {error}
        </div>
      )}
      {open && (
        <IdentityVerifyDialog
          t={t}
          documentRevision={documentRevision}
          onSubmit={onVerify}
          onClose={(failure) => {
            setError(failure ?? '')
            setOpen(false)
          }}
        />
      )}
    </>
  )
}

function VerifiedRecord({
  time,
  record,
  t,
}: {
  time: string
  record: VerificationRecord | null | undefined
  t: TFn
}) {
  const unknown = t('contractView.identity.notRecorded')
  return (
    <div className="flex min-w-0 flex-col items-start gap-2">
      <div
        role="status"
        className="rounded-full border border-emerald-600 px-3 py-1 text-[12.5px] font-semibold text-emerald-700"
      >
        {t('contractView.identity.verifiedAt', { time: formatVerifiedTime(time) })}
      </div>
      {record && (
        <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-[12.5px]">
          <dt className="text-(--app-ink3)">{t('contractView.identity.method')}</dt>
          <dd className="m-0 text-(--app-ink)">
            {record.method ? t(`contractView.identity.methods.${record.method}`) : unknown}
          </dd>
          <dt className="text-(--app-ink3)">{t('contractView.identity.note')}</dt>
          <dd className="m-0 wrap-anywhere whitespace-pre-wrap text-(--app-ink)">
            {record.note || unknown}
          </dd>
          <dt className="text-(--app-ink3)">{t('contractView.identity.verifiedBy')}</dt>
          <dd className="m-0 wrap-anywhere text-(--app-ink)">{record.verifiedByName || unknown}</dd>
        </dl>
      )}
    </div>
  )
}

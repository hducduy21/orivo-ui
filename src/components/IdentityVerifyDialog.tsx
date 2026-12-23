import { useId, useRef, useState } from 'react'
import type { IdentityVerificationMethod, IdentityVerificationRequest } from '../api/types'
import { textLength } from '../data/changeRequest'
import type { TFn } from '../data/i18n'
import {
  VERIFY_METHODS,
  VERIFY_NOTE_MAX,
  validateVerification,
  type VerifyFailure,
  type VerifyFieldErrors,
} from '../data/identityVerification'
import { ActionDialog, primaryButton, secondaryButton } from './changeRequests/ActionDialog'

interface Props {
  t: TFn
  /** Revision of the document the admin is looking at when the dialog opens. */
  documentRevision: number
  onSubmit: (request: IdentityVerificationRequest) => Promise<VerifyFailure | null>
  /** Closes the dialog; `error` is shown on the page. */
  onClose: (error?: string) => void
}

const control =
  'box-border w-full rounded-lg border border-(--app-border) bg-(--app-bg) px-3 py-2 text-[13.5px] text-(--app-ink) aria-invalid:border-red-600'
const label = 'mb-1 block text-[12px] font-semibold text-(--app-ink2)'

/** How the identity was verified: method and note (US-116, CR appendix US-117). */
export function IdentityVerifyDialog({ t, documentRevision, onSubmit, onClose }: Props) {
  const id = useId()
  const [revision] = useState(documentRevision)
  const [method, setMethod] = useState<IdentityVerificationMethod | ''>('')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<VerifyFieldErrors>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const inFlight = useRef(false)
  const length = textLength(note)

  async function submit() {
    if (inFlight.current) return
    const found = validateVerification({ method, note }, t)
    setErrors(found)
    if (!method || found.method || found.note) return
    inFlight.current = true
    setBusy(true)
    setError('')
    const failure = await onSubmit({ method, note: note.trim(), documentRevision: revision })
    inFlight.current = false
    if (!failure) return onClose()
    if (failure.stale) return onClose(failure.error)
    setErrors(failure.fieldErrors ?? {})
    setError(failure.error ?? '')
    setBusy(false)
  }

  const fieldError = (name: keyof VerifyFieldErrors) =>
    errors[name] && (
      <div id={`${id}-${name}-error`} role="alert" className="mt-1 text-[12.5px] text-red-600">
        {errors[name]}
      </div>
    )

  return (
    <ActionDialog
      title={t('contractView.identity.dialogTitle')}
      onDismiss={() => {
        if (!inFlight.current) onClose()
      }}
    >
      <form
        noValidate
        className="flex flex-col gap-3 text-left"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <p className="m-0 text-[13px] text-(--app-ink2)">{t('contractView.identity.helper')}</p>
        <div>
          <label htmlFor={`${id}-method`} className={label}>
            {t('contractView.identity.method')} *
          </label>
          <select
            id={`${id}-method`}
            required
            disabled={busy}
            value={method}
            onChange={(e) => {
              setMethod(e.target.value as IdentityVerificationMethod | '')
              setErrors((prev) => ({ ...prev, method: undefined }))
            }}
            aria-invalid={!!errors.method}
            aria-describedby={errors.method ? `${id}-method-error` : undefined}
            className={control}
          >
            <option value="">{t('contractView.identity.methodPlaceholder')}</option>
            {VERIFY_METHODS.map((value) => (
              <option key={value} value={value}>
                {t(`contractView.identity.methods.${value}`)}
              </option>
            ))}
          </select>
          {fieldError('method')}
        </div>
        <div>
          <label htmlFor={`${id}-note`} className={label}>
            {t('contractView.identity.note')} *
          </label>
          <textarea
            id={`${id}-note`}
            rows={4}
            required
            disabled={busy}
            value={note}
            onChange={(e) => {
              setNote(e.target.value)
              setErrors((prev) => ({ ...prev, note: undefined }))
            }}
            aria-invalid={!!errors.note}
            aria-describedby={`${id}-count${errors.note ? ` ${id}-note-error` : ''}`}
            className={control}
          />
          <div id={`${id}-count`} className="text-right text-[11.5px] text-(--app-ink3)">
            {length}/{VERIFY_NOTE_MAX}
          </div>
          {fieldError('note')}
        </div>
        {error && (
          <div role="alert" className="text-[12.5px] text-red-600">
            {error}
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className={secondaryButton}
            disabled={busy}
            onClick={() => onClose()}
          >
            {t('contractView.identity.dismiss')}
          </button>
          <button type="submit" className={primaryButton} disabled={busy} aria-busy={busy}>
            {busy ? t('contractView.identity.submitting') : t('contractView.identity.confirm')}
          </button>
        </div>
      </form>
    </ActionDialog>
  )
}

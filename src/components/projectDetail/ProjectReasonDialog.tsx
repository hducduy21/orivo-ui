import axios from 'axios'
import { useId, useState, type ReactNode } from 'react'
import { errorCodeOf, fieldErrorsOf } from '../../data/authRules'
import { textLength } from '../../data/changeRequest'
import type { TFn } from '../../data/i18n'
import { lifecycleErrorText } from '../../data/lifecycle'
import { STATUS_REASON_MAX } from '../../data/projectPause'
import { ActionDialog, primaryButton, secondaryButton } from '../changeRequests/ActionDialog'

interface Props {
  title: string
  body: string
  submitLabel: string
  submitClass?: string
  /** Shown under the body, e.g. a warning about what the action affects. */
  children?: ReactNode
  /** Blocks submitting while the dialog still loads what the admin has to know. */
  submitDisabled?: boolean
  t: TFn
  /** Sends the trimmed reason; rejects when the server refuses. */
  onSubmit: (reason: string) => Promise<unknown>
  onDone: () => void
  /** A refusal that is not about the reason: the dialog closes and the page shows it. */
  onError: (err: unknown) => void
  onDismiss: () => void
}

/** A 4xx answer other than timeout or rate limit: sending the same request again cannot help. */
function isRefusal(err: unknown): boolean {
  const status = axios.isAxiosError(err) ? err.response?.status : undefined
  return status !== undefined && status < 500 && status !== 408 && status !== 429
}

/** Confirmation of a project status action that needs a reason the customer sees (US-124). */
export function ProjectReasonDialog({
  title,
  body,
  submitLabel,
  submitClass = primaryButton,
  children,
  submitDisabled = false,
  t,
  onSubmit,
  onDone,
  onError,
  onDismiss,
}: Props) {
  const id = useId()
  const [reason, setReason] = useState('')
  const [touched, setTouched] = useState(false)
  const [serverError, setServerError] = useState('')
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)

  const length = textLength(reason)
  const invalid =
    length === 0
      ? t('pause.reasonRequired')
      : length > STATUS_REASON_MAX
        ? t('pause.reasonTooLong')
        : ''
  const shownError = serverError || (touched || length > STATUS_REASON_MAX ? invalid : '')

  async function submit() {
    setTouched(true)
    if (invalid || busy || submitDisabled) return
    setBusy(true)
    setFailure('')
    try {
      await onSubmit(reason.trim())
      onDone()
    } catch (err) {
      const field = errorCodeOf(err) === 'VALIDATION_ERROR' ? fieldErrorsOf(err).reason : undefined
      if (field) {
        setServerError(
          t(field.includes('at most') ? 'pause.reasonTooLong' : 'pause.reasonRequired'),
        )
      } else if (isRefusal(err)) {
        return onError(err)
      } else {
        // Server or network failure: keep the typed reason so it can be sent again.
        setFailure(lifecycleErrorText(err, t))
      }
      setBusy(false)
    }
  }

  return (
    <ActionDialog title={title} onDismiss={() => !busy && onDismiss()}>
      <form
        noValidate
        className="flex flex-col gap-3 text-left"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <p className="m-0 text-[13px] text-(--app-ink2)">{body}</p>
        {children}
        <div>
          <label htmlFor={id} className="mb-1 block text-[12px] font-semibold text-(--app-ink2)">
            {t('pause.reason')} *
          </label>
          <textarea
            id={id}
            rows={4}
            required
            value={reason}
            onChange={(e) => {
              setReason(e.target.value)
              setServerError('')
            }}
            aria-invalid={!!shownError}
            aria-describedby={`${id}-count${shownError ? ` ${id}-error` : ''}`}
            className="box-border w-full rounded-lg border border-(--app-border) bg-(--app-bg) px-3 py-2 text-[13.5px] text-(--app-ink) aria-invalid:border-red-600"
          />
          <div id={`${id}-count`} className="text-right text-[11.5px] text-(--app-ink3)">
            {length}/{STATUS_REASON_MAX}
          </div>
          {shownError && (
            <div id={`${id}-error`} role="alert" className="text-[12.5px] text-red-600">
              {shownError}
            </div>
          )}
        </div>
        {failure && (
          <div role="alert" className="text-[12.5px] text-red-600">
            {failure}
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className={secondaryButton} disabled={busy} onClick={onDismiss}>
            {t('pause.back')}
          </button>
          <button type="submit" className={submitClass} disabled={busy || submitDisabled}>
            {busy ? t('pause.working') : submitLabel}
          </button>
        </div>
      </form>
    </ActionDialog>
  )
}

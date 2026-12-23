import { useId, useRef, useState } from 'react'
import { adminApi } from '../../api/admin'
import type { InvoiceStatus } from '../../api/types'
import { errorCodeOf } from '../../data/authRules'
import type { TFn } from '../../data/i18n'
import { ActionDialog, dangerButton, secondaryButton } from '../changeRequests/ActionDialog'

const MAX_REASON = 1000

interface Props {
  invoice: { id: string; invoiceNumber: string; status: InvoiceStatus }
  /** Reload the invoices: after success, or when the invoice is no longer waiting. */
  onChanged: () => void
  t: TFn
}

/** Admin "Not received" of a reported transfer (US-133), with a required reason. */
export function RejectTransferButton({ invoice, onChanged, t }: Props) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [failure, setFailure] = useState<'changed' | 'error' | null>(null)
  const inFlight = useRef(false)

  if (invoice.status !== 'AWAITING_CONFIRMATION') return null

  function dismiss() {
    if (inFlight.current) return
    setOpen(false)
    if (failure === 'changed') onChanged()
    setFailure(null)
    setFieldError(null)
    setReason('')
  }

  async function submit() {
    if (inFlight.current) return
    const value = reason.trim()
    if (!value || value.length > MAX_REASON) {
      setFieldError(t(`swift.admin.${value ? 'reasonTooLong' : 'reasonRequired'}`))
      return
    }
    inFlight.current = true
    setBusy(true)
    setFailure(null)
    setFieldError(null)
    try {
      await adminApi.rejectTransfer(invoice.id, value)
      setOpen(false)
      setReason('')
      onChanged()
    } catch (err) {
      const code = errorCodeOf(err)
      if (code === 'VALIDATION_ERROR') setFieldError(t('swift.admin.reasonRequired'))
      else setFailure(code === 'TRANSFER_NOT_REPORTED' ? 'changed' : 'error')
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={secondaryButton}>
        {t('swift.admin.notReceived')}
      </button>
      {open && (
        <ActionDialog
          title={t('swift.admin.rejectTitle', { n: invoice.invoiceNumber })}
          onDismiss={dismiss}
        >
          <p className="m-0 text-left text-[13px] text-(--app-ink2)">
            {t('swift.admin.rejectText')}
          </p>
          <div className="flex flex-col gap-1.5 text-left">
            <label htmlFor={id} className="text-[13px] font-semibold text-(--app-ink)">
              {t('swift.admin.reason')}
            </label>
            <textarea
              id={id}
              rows={4}
              maxLength={MAX_REASON}
              required
              value={reason}
              disabled={busy || failure === 'changed'}
              onChange={(e) => setReason(e.target.value)}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? `${id}-err` : undefined}
              className="w-full rounded-lg border border-(--app-border) bg-(--app-surface) px-3 py-2 font-[inherit] text-sm text-(--app-ink)"
            />
            {fieldError && (
              <span id={`${id}-err`} role="alert" className="text-[13px] text-red-600">
                {fieldError}
              </span>
            )}
          </div>
          {failure && (
            <div role="alert" className="text-left text-[13px] text-red-600">
              {t(`swift.admin.${failure}`)}
            </div>
          )}
          <div className="flex justify-end gap-2">
            {failure === 'changed' ? (
              <button type="button" className={secondaryButton} onClick={dismiss}>
                {t('swift.admin.close')}
              </button>
            ) : (
              <>
                <button type="button" className={secondaryButton} disabled={busy} onClick={dismiss}>
                  {t('swift.admin.cancel')}
                </button>
                <button
                  type="button"
                  className={dangerButton}
                  disabled={busy}
                  onClick={() => void submit()}
                >
                  {t(busy ? 'swift.admin.submitting' : 'swift.admin.submit')}
                </button>
              </>
            )}
          </div>
        </ActionDialog>
      )}
    </>
  )
}

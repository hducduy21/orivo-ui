import { useId, useRef, useState } from 'react'
import { adminApi } from '../../api/admin'
import type { InvoiceKind, InvoiceStatus } from '../../api/types'
import { errorCodeOf } from '../../data/authRules'
import type { TFn } from '../../data/i18n'
import { isOpenInvoice } from '../../data/invoiceStatus'
import { ActionDialog, dangerButton, secondaryButton } from '../changeRequests/ActionDialog'

const MAX_REASON = 1000

/** Refusals that sending again cannot fix: the invoice has to be read again. */
const FINAL_ERRORS = [
  'INVOICE_NOT_VOIDABLE',
  'PAYMENT_ALREADY_PROCESSED',
  'INVOICE_CANCELLED',
  'TRANSFER_AWAITING_CONFIRMATION',
]

interface Props {
  invoice: { id: string; invoiceNumber: string; kind: InvoiceKind; status: InvoiceStatus }
  /** Reload the invoices: after success, or when the invoice can no longer be voided. */
  onChanged: () => void
  t: TFn
}

/** Admin "Void" of an unpaid period invoice (US-140), with a required reason. */
export function VoidInvoiceButton({ invoice, onChanged, t }: Props) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const inFlight = useRef(false)

  if (invoice.kind !== 'PERIOD' || !isOpenInvoice(invoice)) return null

  const final = failure !== null && failure !== 'generic'

  function dismiss() {
    if (inFlight.current) return
    setOpen(false)
    if (final) onChanged()
    setFailure(null)
    setFieldError(null)
    setReason('')
  }

  async function submit() {
    if (inFlight.current) return
    const value = reason.trim()
    if (!value || value.length > MAX_REASON) {
      setFieldError(t(`period.void.${value ? 'reasonTooLong' : 'reasonRequired'}`))
      return
    }
    inFlight.current = true
    setBusy(true)
    setFailure(null)
    setFieldError(null)
    try {
      await adminApi.voidInvoice(invoice.id, value)
      setOpen(false)
      setReason('')
      onChanged()
    } catch (err) {
      const code = errorCodeOf(err)
      if (code === 'VALIDATION_ERROR') setFieldError(t('period.void.reasonRequired'))
      else setFailure(code && FINAL_ERRORS.includes(code) ? code : 'generic')
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label={`${t('period.void.button')} ${invoice.invoiceNumber}`}
        onClick={() => setOpen(true)}
        className={secondaryButton}
      >
        {t('period.void.button')}
      </button>
      {open && (
        <ActionDialog
          title={t('period.void.title', { invoice: invoice.invoiceNumber })}
          onDismiss={dismiss}
        >
          <p className="m-0 text-left text-[13px] text-(--app-ink2)">{t('period.void.text')}</p>
          <div className="flex flex-col gap-1.5 text-left">
            <label htmlFor={id} className="text-[13px] font-semibold text-(--app-ink)">
              {t('period.void.reason')}
            </label>
            <textarea
              id={id}
              rows={4}
              maxLength={MAX_REASON}
              required
              value={reason}
              disabled={busy || final}
              onChange={(e) => setReason(e.target.value)}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? `${id}-err` : undefined}
              className="box-border w-full rounded-lg border border-(--app-border) bg-(--app-surface) px-3 py-2 font-[inherit] text-sm text-(--app-ink)"
            />
            {fieldError && (
              <span id={`${id}-err`} role="alert" className="text-[13px] text-red-600">
                {fieldError}
              </span>
            )}
          </div>
          {failure && (
            <div role="alert" className="text-left text-[13px] text-red-600">
              {t(`period.void.errors.${failure}`)}
            </div>
          )}
          <div className="flex justify-end gap-2">
            {final ? (
              <button type="button" className={secondaryButton} onClick={dismiss}>
                {t('period.void.close')}
              </button>
            ) : (
              <>
                <button type="button" className={secondaryButton} disabled={busy} onClick={dismiss}>
                  {t('period.void.cancel')}
                </button>
                <button
                  type="button"
                  className={dangerButton}
                  disabled={busy}
                  onClick={() => void submit()}
                >
                  {t(busy ? 'period.void.working' : 'period.void.submit')}
                </button>
              </>
            )}
          </div>
        </ActionDialog>
      )}
    </>
  )
}

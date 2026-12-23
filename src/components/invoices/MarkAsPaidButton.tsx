import axios from 'axios'
import { useRef, useState } from 'react'
import { adminApi } from '../../api/admin'
import type { InvoiceSettlement, InvoiceStatus } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { errorCodeOf } from '../../data/authRules'
import { canMarkAsPaid } from '../../data/invoiceStatus'
import { formatMoney } from '../../data/money'
import { formatUiDateTime } from '../../data/utils'
import { ActionDialog, primaryButton, secondaryButton } from '../changeRequests/ActionDialog'

interface Props {
  invoice: {
    id: string
    invoiceNumber: string
    amount: number
    status: InvoiceStatus
    transferReportedAt?: string | null
    settlement?: InvoiceSettlement | null
  }
  currency: string | null | undefined
  project: string
  customer?: string | null
  /** Reload the invoices and totals: after success, or when the invoice was already paid. */
  onChanged: () => void
  t: TFn
}

function isAlreadyPaid(err: unknown): boolean {
  return axios.isAxiosError(err) && err.response?.status === 409
}

/** Admin "Mark as paid" for a payment received outside the app (US-68). Nothing for PAID rows, or CANCELLED ones without a reported transfer. */
export function MarkAsPaidButton({ invoice, currency, project, customer, onChanged, t }: Props) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<'already' | 'cancelled' | 'error' | null>(null)
  const inFlight = useRef(false)

  if (!canMarkAsPaid(invoice)) return null
  const { transferReportedAt, settlement } = invoice

  function dismiss() {
    if (inFlight.current) return
    setOpen(false)
    // Reload only now: a paid row loses this button, and the message with it.
    if (failure && failure !== 'error') onChanged()
    setFailure(null)
  }

  async function confirm() {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setFailure(null)
    try {
      await adminApi.confirmPayment(invoice.id)
      setOpen(false)
      onChanged()
    } catch (err) {
      if (errorCodeOf(err) === 'INVOICE_CANCELLED') setFailure('cancelled')
      else setFailure(isAlreadyPaid(err) ? 'already' : 'error')
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  const rows = [
    [t('invoicePaid.project'), project],
    [t('invoicePaid.customer'), customer],
    [t('invoicePaid.amount'), formatMoney(invoice.amount, currency)],
  ]
  if (transferReportedAt) {
    if (settlement)
      rows.push([t('swift.pay.amount'), formatMoney(settlement.amount, settlement.currency)])
    rows.push([t('invoicePaid.swift'), formatUiDateTime(transferReportedAt, t)])
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="cursor-pointer rounded-md border-0 bg-(--blue-600) px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-white"
      >
        {t('invoicePaid.action')}
      </button>
      {open && (
        <ActionDialog
          title={t('invoicePaid.title', { n: invoice.invoiceNumber })}
          onDismiss={dismiss}
        >
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-left text-[13.5px] text-(--app-ink)">
            {rows.map(([label, value]) =>
              value ? (
                <div key={label} className="contents">
                  <dt className="text-(--app-ink2)">{label}</dt>
                  <dd className="m-0 text-right wrap-anywhere">{value}</dd>
                </div>
              ) : null,
            )}
          </dl>
          <p className="m-0 text-left text-[13px] text-(--app-ink2)">
            {t(transferReportedAt ? 'swift.admin.confirmWarning' : 'invoicePaid.warning')}
          </p>
          {failure && (
            <div role="alert" className="text-left text-[13px] text-red-600">
              {t(
                failure === 'cancelled'
                  ? 'projectCancel.invoiceCancelled'
                  : `invoicePaid.${failure}`,
              )}
            </div>
          )}
          <div className="flex justify-end gap-2">
            {failure === 'already' || failure === 'cancelled' ? (
              <button type="button" className={secondaryButton} onClick={dismiss}>
                {t('invoicePaid.close')}
              </button>
            ) : (
              <>
                <button type="button" className={secondaryButton} disabled={busy} onClick={dismiss}>
                  {t('invoicePaid.cancel')}
                </button>
                <button
                  type="button"
                  className={primaryButton}
                  disabled={busy}
                  onClick={() => void confirm()}
                >
                  {busy ? t('invoicePaid.submitting') : t('invoicePaid.action')}
                </button>
              </>
            )}
          </div>
        </ActionDialog>
      )}
    </>
  )
}

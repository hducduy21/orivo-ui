import type { InvoiceResponse, InvoiceStatus } from '../api/types'

/** Still owed: can be paid or marked as paid. PAID and CANCELLED invoices cannot. */
export function isOpenInvoice({ status }: { status: InvoiceStatus }): boolean {
  return status === 'PENDING' || status === 'OVERDUE'
}

/** Money not received yet, including a reported transfer waiting for confirmation (US-132). */
export function isUnpaidInvoice(invoice: { status: InvoiceStatus }): boolean {
  return isOpenInvoice(invoice) || invoice.status === 'AWAITING_CONFIRMATION'
}

/** An admin can also record the money of a cancelled invoice whose transfer was reported. */
export function canMarkAsPaid(invoice: {
  status: InvoiceStatus
  transferReportedAt?: string | null
}): boolean {
  return (
    isUnpaidInvoice(invoice) || (invoice.status === 'CANCELLED' && !!invoice.transferReportedAt)
  )
}

/** Label key of a status, under `pay.*` and `admin.payments.*`. */
export const INVOICE_STATUS_KEYS: Record<InvoiceStatus, string> = {
  PENDING: 'statusPending',
  PAID: 'statusPaid',
  OVERDUE: 'statusOverdue',
  CANCELLED: 'statusCancelled',
  AWAITING_CONFIRMATION: 'statusAwaiting',
}

/** Why the last reported transfer was returned, while the invoice can be paid again (US-133). */
export function returnReason(invoice: InvoiceResponse | undefined): string | null {
  return invoice && isOpenInvoice(invoice) ? (invoice.transferRejectionReason ?? null) : null
}

/** A payment that arrived for a cancelled invoice: an admin has to refund it (US-125). */
export function isPaidAfterCancel({ status, cancelledAt }: InvoiceResponse): boolean {
  return status === 'PAID' && !!cancelledAt
}

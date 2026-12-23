import type { InvoiceResponse, InvoiceStatus } from '../api/types'

/** Still owed: can be paid or marked as paid. PAID and CANCELLED invoices cannot. */
export function isOpenInvoice({ status }: { status: InvoiceStatus }): boolean {
  return status === 'PENDING' || status === 'OVERDUE'
}

/** A payment that arrived for a cancelled invoice: an admin has to refund it (US-125). */
export function isPaidAfterCancel({ status, cancelledAt }: InvoiceResponse): boolean {
  return status === 'PAID' && !!cancelledAt
}

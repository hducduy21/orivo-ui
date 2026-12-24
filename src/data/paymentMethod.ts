import type { InvoiceResponse } from '../api/types'
import type { TFn } from './i18n'

/** How a PAID invoice was paid; null for unpaid ones. Legacy admin confirmations stored no method. */
export function paidMethodLabel(
  invoice: Pick<InvoiceResponse, 'status' | 'paymentMethod'>,
  t: TFn,
): string | null {
  if (invoice.status !== 'PAID') return null
  if (invoice.paymentMethod === 'MANUAL') return t('invoicePaid.manual')
  if (invoice.paymentMethod === null) return t('invoicePaid.legacy')
  if (invoice.paymentMethod === 'PAYOS_QR') return t('invoicePaid.payos')
  if (invoice.paymentMethod === 'SWIFT') return t('invoicePaid.swift')
  // Legacy rows may hold free text.
  return invoice.paymentMethod
}

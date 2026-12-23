import type { InvoiceResponse } from '../api/types'
import type { TFn } from './i18n'

/** PayOS is offered only when the server quotes it (US-131): not for GLOBAL or legacy currencies. */
export function canPayByPayOs(invoice: Pick<InvoiceResponse, 'settlement'> | undefined): boolean {
  return invoice?.settlement?.method === 'PAYOS_QR'
}

/** Refusals of `POST /api/invoices/{id}/payos` that trying again cannot fix. */
const FINAL_PAY_ERRORS = [
  'PAYMENT_METHOD_NOT_AVAILABLE',
  'PAYMENT_CURRENCY_NOT_SUPPORTED',
  'PAYMENT_AMOUNT_OUT_OF_RANGE',
  'TRANSFER_AWAITING_CONFIRMATION',
]

export function finalPayErrorText(code: string | undefined, t: TFn): string | null {
  return code && FINAL_PAY_ERRORS.includes(code) ? t(`pay.errors.${code}`) : null
}

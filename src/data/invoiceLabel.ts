import type { InvoiceResponse } from '../api/types'

/** The type label of an invoice, with the CR code for a Change Request deposit ("Deposit · CR-01"). */
export function invoiceTypeLabel(
  { changeRequestCode }: Pick<InvoiceResponse, 'changeRequestCode'>,
  label: string,
  crLabel: string,
): string {
  return changeRequestCode ? `${crLabel} · ${changeRequestCode}` : label
}

/** Key of an invoice kind under `pay.*` and `admin.payments.*`. */
export function invoiceKindKey(kind: string): 'typeDeposit' | 'typeFinal' | 'typePeriod' {
  if (kind === 'DEPOSIT') return 'typeDeposit'
  return kind === 'PERIOD' ? 'typePeriod' : 'typeFinal'
}

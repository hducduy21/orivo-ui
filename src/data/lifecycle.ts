import axios from 'axios'
import type { ProjectDetailResponse } from '../api/types'
import type { TFn } from './i18n'
import { currencyOf, formatMoney } from './money'
import { isPausedError } from './projectPause'

/** Days the customer has to pay the project balance invoice (contract clause 4.1b). */
export const PROJECT_BALANCE_DUE_DAYS = 3

/** Line about the balance invoice in the "move to handover" confirmation; null when nothing is billed. */
export function handoverInvoiceText(
  p: Pick<ProjectDetailResponse, 'projectBalance' | 'currency' | 'budgetCurrency'>,
  t: TFn,
): string | null {
  const balance = p.projectBalance
  if (!balance || balance.issued || balance.amount == null || balance.amount <= 0) return null
  return t('lifecycle.handoverInvoice', {
    amount: formatMoney(balance.amount, currencyOf(p.currency ?? p.budgetCurrency)),
    days: PROJECT_BALANCE_DUE_DAYS,
  })
}

const KNOWN_CODES = [
  'INVALID_STEP',
  'PROJECT_NOT_ACTIVE',
  'INVALID_PROJECT_STATUS',
  'BALANCE_INVOICE_EXISTS',
  'PROJECT_PRICE_MISSING',
  'NO_BALANCE_DUE',
  'FINAL_BALANCE_NOT_ISSUED',
  'TRANSFER_NOT_CONFIRMED',
  'PROJECT_INVOICES_NOT_PAID',
  'PROJECT_NOT_FOUND',
  'FORBIDDEN_ACCESS',
]

/** Localized error by backend `code`; never the raw message. */
export function lifecycleErrorText(err: unknown, t: TFn): string {
  if (isPausedError(err)) return t('pause.errorPaused')
  const code = axios.isAxiosError<{ code?: string }>(err) ? err.response?.data?.code : undefined
  return t(`lifecycle.errors.${code && KNOWN_CODES.includes(code) ? code : 'generic'}`)
}

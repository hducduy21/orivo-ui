import type { ChangeRequestDetail } from '../api/types'
import { errorCodeOf } from './authRules'
import type { TFn } from './i18n'
import { hasInvalidDecimals } from './money'

/** Client mirror of the step guards of the CR actions (SD-epic-4 §3); the server is authoritative. */
export const CR_REASON_MAX = 1000

export function canStartAnalysis({ step }: Pick<ChangeRequestDetail, 'step'>): boolean {
  return step === 'REQUIREMENT_ANALYSIS'
}

/** Only before the first price is sent. */
export function canReject({ step }: Pick<ChangeRequestDetail, 'step'>): boolean {
  return step === 'REQUIREMENT_ANALYSIS' || step === 'CONFIRM_PRICE_ESTIMATING'
}

/** Until the appendix is signed by both parties; the status guard is applied by the caller. */
export function canWithdraw({ step }: Pick<ChangeRequestDetail, 'step'>): boolean {
  return step !== 'CONFIRM_CONTRACT_SIGNED' && step !== 'BUILD' && step !== 'HANDOVER'
}

/** The lifecycle moves after signing (US-65); the status guard is applied by the caller. */
export function canMoveToHandover({ step }: Pick<ChangeRequestDetail, 'step'>): boolean {
  return step === 'BUILD'
}

export function canCompleteCr({ step }: Pick<ChangeRequestDetail, 'step'>): boolean {
  return step === 'HANDOVER'
}

export function canCancelCr({ step }: Pick<ChangeRequestDetail, 'step'>): boolean {
  return step === 'BUILD' || step === 'HANDOVER'
}

type AppendixSigningState = Pick<ChangeRequestDetail, 'step' | 'identityVerifiedAt'>

/** The owner signs only after an admin verified the identity for this appendix (US-117). */
export function canSignAppendix({ step, identityVerifiedAt }: AppendixSigningState): boolean {
  return step === 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN' && !!identityVerifiedAt
}

/** The step the owner waits on before or after signing, or null when nothing is awaited. */
export function appendixWaitingStep({
  step,
  identityVerifiedAt,
}: AppendixSigningState):
  | 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION'
  | 'CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN'
  | null {
  if (step === 'CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN') return step
  if (step === 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION') return step
  // An appendix from before the verify-first order: unsigned and not verified.
  return step === 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN' && !identityVerifiedAt
    ? 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION'
    : null
}

/** What completing the CR invoices: price minus deposit, to two decimals. */
export function crBalance({ price, deposit }: Pick<ChangeRequestDetail, 'price' | 'deposit'>) {
  return Math.max(0, Math.round(((price ?? 0) - deposit) * 100) / 100)
}

/** The price is confirmed but the appendix PDF is not there yet. */
export function isAwaitingAppendix({ step }: Pick<ChangeRequestDetail, 'step'>): boolean {
  return step === 'CONFIRM_PRICE_CONFIRMED' || step === 'CONFIRM_CONTRACT_GENERATING'
}

export const CR_PRICE_MAX = 9999999999.99

export type CrPriceError = 'PRICE_NOT_POSITIVE' | 'PRICE_OUT_OF_RANGE' | 'INVALID_DEPOSIT'

/** The first problem with the typed amounts (server order), or null. */
export function crPriceError(
  price: number | undefined,
  deposit: number,
  currency: string | null | undefined,
): CrPriceError | 'PRICE_DECIMALS_NOT_ALLOWED' | 'INVALID_AMOUNT' | null {
  if (Number.isNaN(price) || Number.isNaN(deposit)) return 'INVALID_AMOUNT'
  if (price === undefined) return 'PRICE_NOT_POSITIVE'
  if (hasInvalidDecimals(price, currency) || hasInvalidDecimals(deposit, currency))
    return 'PRICE_DECIMALS_NOT_ALLOWED'
  if (price <= 0) return 'PRICE_NOT_POSITIVE'
  if (price > CR_PRICE_MAX) return 'PRICE_OUT_OF_RANGE'
  if (deposit < 0 || deposit > price) return 'INVALID_DEPOSIT'
  return null
}

const ACTION_CODES = [
  'PRICE_NOT_POSITIVE',
  'PRICE_OUT_OF_RANGE',
  'PRICE_DECIMALS_NOT_ALLOWED',
  'INVALID_DEPOSIT',
  'PRICE_ALREADY_CONFIRMED',
  'PRICE_NOT_AWAITING_CONFIRMATION',
  'PRICE_CHANGED',
  'INVALID_PRICE_CONFIRMATION_STATUS',
  'VALIDATION_ERROR',
  'INVALID_STEP',
  'CHANGE_REQUEST_CLOSED',
  'PROJECT_CANCELLED',
  'APPENDIX_TEMPLATE_MISSING',
  'CONTRACT_GENERATION_FAILED',
  'IDENTITY_NOT_VERIFIED',
  'DOCUMENT_CHANGED',
]

/** These mean the CR changed since it was loaded: reload it. */
const STALE_CODES = [
  'PROJECT_PAUSED',
  'INVALID_STEP',
  'CHANGE_REQUEST_CLOSED',
  'PROJECT_CANCELLED',
  'PRICE_ALREADY_CONFIRMED',
  'PRICE_NOT_AWAITING_CONFIRMATION',
  'PRICE_CHANGED',
  'IDENTITY_NOT_VERIFIED',
  'DOCUMENT_CHANGED',
]

/** Localized message for a failed CR action, by `code`; the backend text is never shown. */
export function crActionError(err: unknown, t: TFn): string {
  const code = errorCodeOf(err)
  if (code === 'PROJECT_PAUSED') return t('pause.errorPaused')
  return t(`cr.actions.errors.${code && ACTION_CODES.includes(code) ? code : 'generic'}`)
}

export function isStaleCrError(err: unknown): boolean {
  const code = errorCodeOf(err)
  return !!code && STALE_CODES.includes(code)
}

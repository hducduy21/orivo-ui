import type {
  IdentityVerificationMethod,
  ProjectDetailResponse,
} from '../api/types'
import { errorCodeOf, fieldErrorsOf } from './authRules'
import { textLength } from './changeRequest'
import type { TFn } from './i18n'
import { parseServerDate } from './serverDate'

type IdentityProject = Pick<ProjectDetailResponse, 'status' | 'step' | 'identityVerifiedAt'>

export const VERIFY_METHODS: readonly IdentityVerificationMethod[] = [
  'VIDEO_CALL',
  'IN_PERSON',
  'PHONE_CALL',
  'OTHER',
]
export const VERIFY_NOTE_MAX = 1000

/** The identity-verification action exists only while the contract awaits it, on an active project. */
export function isAwaitingIdentityVerification({ status, step }: IdentityProject): boolean {
  return status === 'ACTIVE' && step === 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION'
}

/** The customer's signature is in the contract (the place of signing is stored with it). */
export function isContractCustomerSigned({
  contract,
}: Pick<ProjectDetailResponse, 'contract'>): boolean {
  return !!contract?.signPlace
}

/** Local date and time of the verification (server value is UTC). */
export function formatVerifiedTime(iso: string): string {
  return parseServerDate(iso).toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export type VerifyFieldErrors = Partial<Record<'method' | 'note', string>>

export type VerifyFailure = {
  error?: string
  fieldErrors?: VerifyFieldErrors
  /** The record changed: close the dialog, it is reloaded. */
  stale?: boolean
}

/** Client mirror of the server rules; messages are localized. */
export function validateVerification(
  { method, note }: { method: string; note: string },
  t: TFn,
): VerifyFieldErrors {
  const errors: VerifyFieldErrors = {}
  const length = textLength(note)
  if (!method) errors.method = t('contractView.identity.methodRequired')
  if (length === 0) errors.note = t('contractView.identity.noteRequired')
  else if (length > VERIFY_NOTE_MAX) errors.note = t('contractView.identity.noteTooLong')
  return errors
}

/** `data.fieldErrors` of a 400 VALIDATION_ERROR, localized; null when it is not about the form. */
export function verifyFieldErrors(err: unknown, t: TFn): VerifyFieldErrors | null {
  if (errorCodeOf(err) !== 'VALIDATION_ERROR') return null
  const server = fieldErrorsOf(err)
  const errors: VerifyFieldErrors = {}
  if (server.method) errors.method = t('contractView.identity.methodRequired')
  if (server.note)
    errors.note = t(
      server.note.includes('at most')
        ? 'contractView.identity.noteTooLong'
        : 'contractView.identity.noteRequired',
    )
  return errors.method || errors.note ? errors : null
}

const KNOWN_CODES = [
  'INVALID_STEP',
  'PROJECT_NOT_ACTIVE',
  'FORBIDDEN_ACCESS',
  'PROJECT_NOT_FOUND',
  'DOCUMENT_CHANGED',
  'SIGNER_INFO_REQUIRED',
]

const STALE_CODES = [
  'INVALID_STEP',
  'PROJECT_NOT_ACTIVE',
  'PROJECT_PAUSED',
  'DOCUMENT_CHANGED',
  'SIGNER_INFO_REQUIRED',
]

/** After these the project is probably stale and should be reloaded. */
export function isStaleIdentityCode(code: string | undefined): boolean {
  return !!code && STALE_CODES.includes(code)
}

/** Localized error by backend `code`; never the raw message. */
export function identityErrorText(code: string | undefined, t: TFn): string {
  if (code === 'PROJECT_PAUSED') return t('pause.errorPaused')
  const known = code && KNOWN_CODES.includes(code) ? code : 'generic'
  return t(`contractView.identity.errors.${known}`)
}

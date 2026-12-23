import type { ProjectDetailResponse } from '../api/types'
import type { TFn } from './i18n'
import { parseServerDate } from './serverDate'

type IdentityProject = Pick<
  ProjectDetailResponse,
  'status' | 'step' | 'identityVerifiedAt'
>

/** The identity-verification action exists only while the contract awaits it, on an active project. */
export function isAwaitingIdentityVerification({ status, step }: IdentityProject): boolean {
  return status === 'ACTIVE' && step === 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION'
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

const KNOWN_CODES = ['INVALID_STEP', 'PROJECT_NOT_ACTIVE', 'FORBIDDEN_ACCESS', 'PROJECT_NOT_FOUND']

/** Localized error by backend `code`; never the raw message. */
export function identityErrorText(code: string | undefined, t: TFn): string {
  if (code === 'PROJECT_PAUSED') return t('pause.errorPaused')
  const known = code && KNOWN_CODES.includes(code) ? code : 'generic'
  return t(`contractView.identity.errors.${known}`)
}

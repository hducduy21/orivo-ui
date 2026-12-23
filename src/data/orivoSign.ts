import type { ProjectDetailResponse } from '../api/types'
import type { TFn } from './i18n'
import { isContractCustomerSigned } from './identityVerification'

type OrivoProject = Pick<
  ProjectDetailResponse,
  'status' | 'step' | 'identityVerifiedAt' | 'contract'
>

/**
 * The Orivo panel exists once the customer has signed (US-116). A contract signed before that
 * release is still at the identity step: verify first, then sign here.
 */
export function showOrivoSignPanel(project: OrivoProject): boolean {
  if (project.status !== 'ACTIVE') return false
  if (project.step === 'CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN') return true
  return (
    project.step === 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION' &&
    isContractCustomerSigned(project)
  )
}

/** Signing is allowed only once an admin verified the customer's identity (US-22). */
export function orivoSignEnabled(project: OrivoProject): boolean {
  return showOrivoSignPanel(project) && !!project.identityVerifiedAt
}

const KNOWN_CODES = [
  'INVALID_SIGNATURE',
  'IDENTITY_NOT_VERIFIED',
  'INVALID_STEP',
  'PROJECT_NOT_ACTIVE',
  'CONTRACT_NOT_FOUND',
  'SIGN_PLACEHOLDER_NOT_FOUND',
  'CONTRACT_SIGNING_FAILED',
]

/** Localized message by backend `code`; never the raw message. */
export function orivoSignErrorText(code: string | undefined, t: TFn): string {
  if (code === 'PROJECT_PAUSED') return t('pause.errorPaused')
  const known = code && KNOWN_CODES.includes(code) ? code : 'generic'
  return t(`contractView.orivoSign.errors.${known}`)
}

/** Codes after which the project is probably stale and should be reloaded. */
export function isStaleOrivoSignCode(code: string | undefined): boolean {
  return (
    code === 'INVALID_STEP' ||
    code === 'PROJECT_NOT_ACTIVE' ||
    code === 'PROJECT_PAUSED' ||
    code === 'IDENTITY_NOT_VERIFIED'
  )
}

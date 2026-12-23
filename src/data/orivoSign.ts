import type { ProjectDetailResponse } from '../api/types'
import type { TFn } from './i18n'

type OrivoProject = Pick<ProjectDetailResponse, 'status' | 'step' | 'identityVerifiedAt'>

/** The Orivo panel exists only while the contract awaits identity verification on an active project. */
export function showOrivoSignPanel({ status, step }: OrivoProject): boolean {
  return status === 'ACTIVE' && step === 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION'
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

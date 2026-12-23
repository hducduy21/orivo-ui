import axios from 'axios'
import { projectsApi } from '../api/projects'
import type { CustomerSignRequest } from '../api/types'
import { errorCodeOf } from '../data/authRules'
import type { TFn } from '../data/i18n'
import { serverFieldErrors } from '../data/projectSpecs'
import { codeErrorOf } from '../data/signCode'
import { SigningForm, type SignOutcome } from './SigningForm'

const INVALID_STEP = "This action is not allowed at the project's current step"
const NOT_ACTIVE = 'The project is not active'
const PAUSED = 'The project is paused'
const NOT_VERIFIED = "The customer's identity has not been verified yet"
/** Refusals of a code request that mean the project moved on. */
const STALE_CODES: Record<string, string> = {
  INVALID_STEP: 'contractView.sign.errorInvalidStep',
  PROJECT_NOT_ACTIVE: 'contractView.errorNotActive',
  PROJECT_PAUSED: 'pause.errorPaused',
  IDENTITY_NOT_VERIFIED: 'contractView.sign.errorNotVerified',
  SIGNER_INFO_REQUIRED: 'contractView.sign.errorSignerInfo',
  CONTRACT_NOT_FOUND: 'contractView.notFound',
}
/** Signature refusals are matched by the exact server message. */
const ERRORS: Record<string, string> = {
  [INVALID_STEP]: 'contractView.sign.errorInvalidStep',
  [NOT_ACTIVE]: 'contractView.errorNotActive',
  [PAUSED]: 'pause.errorPaused',
  [NOT_VERIFIED]: 'contractView.sign.errorNotVerified',
  'Signer information must be submitted and the contract regenerated before signing':
    'contractView.sign.errorSignerInfo',
  'The signature is invalid or the agreement was not accepted': 'contractView.sign.errorSignature',
  'The place of signing is invalid or cannot be printed': 'contractView.sign.errorPlace',
  'A signing placeholder is missing in the contract PDF': 'contractView.sign.errorPlaceholder',
  'Failed to apply the signature to the contract': 'contractView.sign.errorFailed',
  'Contract not found': 'contractView.notFound',
}

type Props = {
  projectId: string
  /** False while the signer information is not in the contract PDF. */
  ready: boolean
  t: TFn
  onSigned: () => void
  /** The project moved on (wrong step / not active); an empty message only reloads. */
  onStale: (message: string) => void
}

/** Contract signing, rendered inside the signer information form. */
export function SigningControls({ projectId, ready, t, onSigned, onStale }: Props) {
  async function submit(request: CustomerSignRequest): Promise<SignOutcome> {
    try {
      const result = await projectsApi.customerSign(projectId, request)
      if (result.success) {
        onSigned()
        return { ok: true }
      }
      return { ok: false, error: result.message || t('common.saveFailed') }
    } catch (err) {
      const codeError = codeErrorOf(err)
      if (codeError) return { ok: false, codeError }
      const message = axios.isAxiosError<{ message?: string }>(err)
        ? (err.response?.data?.message ?? '')
        : ''
      const text = ERRORS[message] ? t(ERRORS[message]) : message || t('common.saveFailed')
      const fieldErrors = serverFieldErrors(err)
      if ([INVALID_STEP, NOT_ACTIVE, PAUSED, NOT_VERIFIED].includes(message)) {
        onStale(text)
        return { ok: false, fieldErrors }
      }
      return { ok: false, error: text, fieldErrors }
    }
  }

  async function requestCode() {
    const { data } = await projectsApi.requestSignCode(projectId)
    if (!data) throw new Error('No signing code')
    return data
  }

  function refused(err: unknown): boolean {
    const code = errorCodeOf(err)
    const key = code ? STALE_CODES[code] : undefined
    if (key) onStale(t(key))
    return !!key
  }

  return (
    <SigningForm
      ready={ready}
      title={t('contractView.sign.title')}
      agreeLabel={t('contractView.sign.agree')}
      lockedHint={t('contractView.sign.locked')}
      submitLabel={t('sign.submitContract')}
      hideTitle
      t={t}
      onRequestCode={requestCode}
      onRequestRefused={refused}
      onReload={() => onStale('')}
      onSubmit={submit}
    />
  )
}

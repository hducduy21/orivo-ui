import { changeRequestsApi } from '../../api/changeRequests'
import { errorCodeOf } from '../../data/authRules'
import { isStaleCrError } from '../../data/changeRequestActions'
import { OrivoSigning } from '../OrivoSigning'
import { Card } from '../shared'
import { isCrFrozen } from '../../data/projectPause'
import type { CrActionProps } from './useCrAction'

const KNOWN_CODES = [
  'INVALID_SIGNATURE',
  'SIGN_PLACEHOLDER_NOT_FOUND',
  'APPENDIX_NOT_FOUND',
  'CONTRACT_SIGNING_FAILED',
]

/** Admin: sign the CR appendix for Orivo once the owner has signed it (US-30, US-117). */
export function AppendixOrivoSign(props: CrActionProps) {
  const { cr, t, reloading, onStart, onUpdated, onError } = props
  const awaiting =
    cr.status === 'ACTIVE' &&
    !isCrFrozen(cr) &&
    (cr.step === 'CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN' ||
      // Signed by the owner before the verify-first order: verify, then sign here.
      (cr.step === 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION' && !!cr.customerSignedAt))
  if (!awaiting) return null

  const failureText = (code?: string) =>
    t(`cr.orivoSign.errors.${code && KNOWN_CODES.includes(code) ? code : 'generic'}`)

  async function sign(signatureImage: string) {
    onStart()
    try {
      const { data } = await changeRequestsApi.orivoSign(cr.id, { signatureImage })
      if (!data) return failureText()
      onUpdated(data)
      return null
    } catch (err) {
      // The CR moved on: the screen shows the reason and reloads it.
      if (!isStaleCrError(err)) return failureText(errorCodeOf(err))
      onError(err)
      return null
    }
  }

  return (
    <Card pad={20}>
      <OrivoSigning t={t} verified={!!cr.identityVerifiedAt} locked={reloading} onSign={sign} />
    </Card>
  )
}

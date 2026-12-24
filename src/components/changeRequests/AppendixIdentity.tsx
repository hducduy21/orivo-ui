import { changeRequestsApi } from '../../api/changeRequests'
import type { IdentityVerificationRequest } from '../../api/types'
import { crActionError, isStaleCrError } from '../../data/changeRequestActions'
import { verifyFieldErrors } from '../../data/identityVerification'
import { isCrFrozen } from '../../data/projectPause'
import { IdentityVerification } from '../IdentityVerification'
import type { CrActionProps } from './useCrAction'

/** Admin: record how the owner's identity was verified, before the owner signs the appendix (US-117). */
export function AppendixIdentity(props: CrActionProps) {
  const { cr, t, reloading, onStart, onUpdated, onError } = props
  const awaiting =
    cr.status === 'ACTIVE' &&
    !isCrFrozen(cr) &&
    cr.step === 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION'

  async function verify(request: IdentityVerificationRequest) {
    onStart()
    try {
      const { data } = await changeRequestsApi.verifyIdentity(cr.id, request)
      if (!data?.identityVerifiedAt) return { error: t('cr.actions.errors.generic') }
      onUpdated(data)
      return null
    } catch (err) {
      const fieldErrors = verifyFieldErrors(err, t)
      if (fieldErrors) return { fieldErrors }
      if (!isStaleCrError(err)) return { error: crActionError(err, t) }
      // The CR moved on: the screen shows the reason and reloads it.
      onError(err)
      return { stale: true }
    }
  }

  return (
    <IdentityVerification
      t={t}
      awaiting={awaiting}
      verifiedAt={cr.identityVerifiedAt}
      record={cr.identityVerification}
      documentRevision={cr.appendixRevision ?? 0}
      disabled={reloading}
      onVerify={verify}
    />
  )
}

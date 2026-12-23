import { changeRequestsApi } from '../../api/changeRequests'
import { crActionError, isStaleCrError } from '../../data/changeRequestActions'
import { IdentityVerification } from '../IdentityVerification'
import { isCrFrozen } from '../../data/projectPause'
import type { CrActionProps } from './useCrAction'

/** Admin: record that the owner's identity was verified outside the system (US-29). */
export function AppendixIdentity(props: CrActionProps) {
  const { cr, t, reloading, onStart, onUpdated, onError } = props
  const awaiting =
    cr.status === 'ACTIVE' &&
    !isCrFrozen(cr) &&
    cr.step === 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION'

  async function verify() {
    onStart()
    try {
      const { data } = await changeRequestsApi.verifyIdentity(cr.id)
      if (!data?.identityVerifiedAt) return t('cr.actions.errors.generic')
      onUpdated(data)
      return null
    } catch (err) {
      // The CR moved on: the screen shows the reason and reloads, which removes the button.
      if (!isStaleCrError(err)) return crActionError(err, t)
      onError(err)
      return null
    }
  }

  return (
    <IdentityVerification
      t={t}
      awaiting={awaiting}
      verifiedAt={cr.identityVerifiedAt}
      disabled={reloading}
      onVerify={verify}
    />
  )
}

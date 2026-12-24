import { adminApi } from '../api/admin'
import type { IdentityVerificationRequest, ProjectDetailResponse } from '../api/types'
import { errorCodeOf } from '../data/authRules'
import type { TFn } from '../data/i18n'
import {
  identityErrorText,
  isAwaitingIdentityVerification,
  isStaleIdentityCode,
  verifyFieldErrors,
} from '../data/identityVerification'
import { IdentityVerification } from './IdentityVerification'

interface Props {
  project: ProjectDetailResponse
  t: TFn
  /** Called with the refreshed project from the response, or with nothing after a failure that may mean a stale page. */
  onUpdated: (project?: ProjectDetailResponse) => void
}

/** Admin block (US-116): record how the customer's identity was verified, before the customer signs. */
export function VerifyIdentityBlock({ project, t, onUpdated }: Props) {
  async function verify(request: IdentityVerificationRequest) {
    try {
      const response = await adminApi.verifyIdentity(project.id, request)
      if (!response.success || !response.data?.identityVerifiedAt)
        return { error: identityErrorText(undefined, t) }
      onUpdated(response.data)
      return null
    } catch (err) {
      const fieldErrors = verifyFieldErrors(err, t)
      if (fieldErrors) return { fieldErrors }
      const code = errorCodeOf(err)
      const stale = isStaleIdentityCode(code)
      if (stale) onUpdated()
      return { error: identityErrorText(code, t), stale }
    }
  }

  return (
    <IdentityVerification
      t={t}
      awaiting={isAwaitingIdentityVerification(project)}
      verifiedAt={project.identityVerifiedAt}
      record={project.identityVerification}
      documentRevision={project.contract?.revision ?? 0}
      onVerify={verify}
    />
  )
}

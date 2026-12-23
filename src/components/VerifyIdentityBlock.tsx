import axios from 'axios'
import { adminApi } from '../api/admin'
import type { ProjectDetailResponse } from '../api/types'
import type { TFn } from '../data/i18n'
import { identityErrorText, isAwaitingIdentityVerification } from '../data/identityVerification'
import { IdentityVerification } from './IdentityVerification'

interface Props {
  project: ProjectDetailResponse
  t: TFn
  /** Called with the refreshed project from the response, or with nothing after a failure that may mean a stale step. */
  onUpdated: (project?: ProjectDetailResponse) => void
}

/** Admin block (US-22): confirm that the customer's identity was verified outside the system. */
export function VerifyIdentityBlock({ project, t, onUpdated }: Props) {
  async function verify() {
    try {
      const response = await adminApi.verifyIdentity(project.id)
      if (!response.success || !response.data?.identityVerifiedAt)
        return identityErrorText(undefined, t)
      onUpdated(response.data)
      return null
    } catch (err) {
      const code = axios.isAxiosError<{ code?: string }>(err) ? err.response?.data?.code : undefined
      if (code === 'INVALID_STEP' || code === 'PROJECT_NOT_ACTIVE' || code === 'PROJECT_PAUSED')
        onUpdated()
      return identityErrorText(code, t)
    }
  }

  return (
    <IdentityVerification
      t={t}
      awaiting={isAwaitingIdentityVerification(project)}
      verifiedAt={project.identityVerifiedAt}
      onVerify={verify}
    />
  )
}

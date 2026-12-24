import type { ProjectStatus } from '../api/types'
import { errorCodeOf } from './authRules'

export const STATUS_REASON_MAX = 1000

export function isPaused(p: { status: ProjectStatus }): boolean {
  return p.status === 'PAUSED'
}

/** A change request takes no action while its project is cancelled or paused. */
export function isCrFrozen(cr: { projectCancelled: boolean; projectStatus?: ProjectStatus }) {
  return cr.projectCancelled || cr.projectStatus === 'PAUSED'
}

export function isPausedError(err: unknown): boolean {
  return errorCodeOf(err) === 'PROJECT_PAUSED'
}

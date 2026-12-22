import type { ProjectLeadStatus } from '../api/types'

/** `CLAIMED` and `CANCELLED` are final: every admin write answers 409. */
export function isLeadClosed(status: ProjectLeadStatus): boolean {
  return status === 'CLAIMED' || status === 'CANCELLED'
}

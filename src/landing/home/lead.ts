import type { CustomerCountry, ProjectTimeline, ProjectType } from '../../api/types'
import { isValidAccountPhone, isValidEmail } from '../../data/authRules'

/** What the starter card hands to `onSubmit` (SD-epic-11 design §2). */
export interface LeadSubmission {
  type: ProjectType
  description: string
  timeline: ProjectTimeline
  email: string
  phone: string
  /** US-127: the server derives the lead currency from it. */
  country: CustomerCountry
  /** Honeypot: real visitors leave it empty (US-107). */
  referralNote: string
}

export const LEAD_DESCRIPTION_MAX = 10000

export type LeadField = 'type' | 'description' | 'email' | 'phone'

/** Card step (0 product, 1 description, 2 contact) that holds a field. */
export const STEP_OF_FIELD: Record<string, 0 | 1 | 2> = {
  type: 0,
  description: 1,
  timeline: 1,
  email: 2,
  phone: 2,
}

export function invalidLeadFields(
  step: 0 | 1 | 2,
  v: { type: ProjectType | null; description: string; email: string; phone: string },
): LeadField[] {
  if (step === 0) return v.type ? [] : ['type']
  if (step === 1) {
    const d = v.description.trim()
    return d && v.description.length <= LEAD_DESCRIPTION_MAX ? [] : ['description']
  }
  const out: LeadField[] = []
  if (!isValidEmail(v.email) || v.email.trim().length > 255) out.push('email')
  if (!isValidAccountPhone(v.phone.trim())) out.push('phone')
  return out
}

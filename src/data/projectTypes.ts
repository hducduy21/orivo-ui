import type { ProjectType } from '../api/types'

/** Types offered for new projects and leads, in display order. `SHEET_APP` is retired. */
export const SELECTABLE_PROJECT_TYPES: ProjectType[] = [
  'WEBSITE',
  'MOBILE_APP',
  'BUSINESS_SITE',
  'TOOLS',
  'BOT',
  'OTHER',
]

/** Options of an edit form: a saved retired type stays selectable so editing never changes it. */
export function projectTypeOptions(saved?: ProjectType | '' | null): ProjectType[] {
  return !saved || SELECTABLE_PROJECT_TYPES.includes(saved)
    ? SELECTABLE_PROJECT_TYPES
    : [...SELECTABLE_PROJECT_TYPES, saved]
}

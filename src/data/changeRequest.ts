import type { ProjectContractType } from '../api/types'
import type { ChangeRequestStatus, ProjectStep, ProjectStatus } from '../api/types'
import { errorCodeOf, fieldErrorsOf } from './authRules'
import type { TFn } from './i18n'

/** Client mirror of `POST /api/projects/{id}/change-requests` (US-24); the server is authoritative. */
export const CR_TITLE_MAX = 255
export const CR_DESCRIPTION_MAX = 10000
export const CR_FILES_MAX = 10
export const CR_FILE_SIZE_MAX = 20 * 1024 * 1024
export const CR_FILE_TYPES: readonly string[] = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'application/pdf',
]
export const CR_FILE_ACCEPT = '.png,.jpg,.jpeg,.pdf'

export function canCreateChangeRequest(project: {
  step: ProjectStep
  status: ProjectStatus
  contractType?: ProjectContractType | null
}): boolean {
  // US-141: continuous development changes priorities through the backlog.
  if (project.contractType === 'CONTINUOUS') return false
  return (
    (project.step === 'BUILD' || project.step === 'HANDOVER') &&
    (project.status === 'ACTIVE' || project.status === 'COMPLETED')
  )
}

/** Length as the server counts it: trimmed, in code points. */
export function textLength(value: string): number {
  return [...value.trim()].length
}

export interface ChangeRequestFieldErrors {
  title?: string
  description?: string
}

export function validateChangeRequestText(
  title: string,
  description: string,
  t: TFn,
): ChangeRequestFieldErrors {
  const errors: ChangeRequestFieldErrors = {}
  if (textLength(title) === 0) errors.title = t('cr.errors.titleRequired')
  else if (textLength(title) > CR_TITLE_MAX) errors.title = t('cr.errors.titleTooLong')
  if (textLength(description) === 0) errors.description = t('cr.errors.descriptionRequired')
  else if (textLength(description) > CR_DESCRIPTION_MAX)
    errors.description = t('cr.errors.descriptionTooLong')
  return errors
}

/** The first problem with the chosen files (server order), or null. */
export function changeRequestFilesError(files: readonly File[], t: TFn): string | null {
  if (files.some((f) => f.size === 0)) return t('cr.errors.NO_FILES_PROVIDED')
  if (files.length > CR_FILES_MAX) return t('cr.errors.TOO_MANY_FILES')
  for (const file of files) {
    if (file.size > CR_FILE_SIZE_MAX) return t('cr.errors.FILE_TOO_LARGE')
    if (!CR_FILE_TYPES.includes(file.type)) return t('cr.errors.INVALID_FILE_TYPE')
  }
  return null
}

export interface RejectedFile {
  name: string
  message: string
}

/**
 * BUG-118: validates a pick file by file. Valid files are accepted (in order, up to the limit of
 * CR_FILES_MAX in total with the ones already chosen); each invalid file gets its own message
 * (empty, over 20 MB, wrong type, or no room left) and the rest of the pick is kept.
 */
export function splitPickedFiles(
  existing: readonly File[],
  incoming: readonly File[],
  t: TFn,
): { accepted: File[]; rejected: RejectedFile[] } {
  const accepted: File[] = []
  const rejected: RejectedFile[] = []
  for (const file of incoming) {
    let message: string | null = null
    if (file.size === 0) message = t('cr.errors.NO_FILES_PROVIDED')
    else if (file.size > CR_FILE_SIZE_MAX) message = t('cr.errors.FILE_TOO_LARGE')
    else if (!CR_FILE_TYPES.includes(file.type)) message = t('cr.errors.INVALID_FILE_TYPE')
    else if (existing.length + accepted.length >= CR_FILES_MAX) message = t('cr.errors.TOO_MANY_FILES')
    if (message) rejected.push({ name: file.name, message })
    else accepted.push(file)
  }
  return { accepted, rejected }
}

const FILE_CODES = ['NO_FILES_PROVIDED', 'TOO_MANY_FILES', 'FILE_TOO_LARGE', 'INVALID_FILE_TYPE']
const FORM_CODES = [
  'CHANGE_REQUEST_NOT_ALLOWED',
  'PROJECT_CANCELLED',
  'FILE_UPLOAD_FAILED',
  'PROJECT_NOT_FOUND',
  'FORBIDDEN_ACCESS',
]

export interface ChangeRequestSubmitErrors extends ChangeRequestFieldErrors {
  files?: string
  form?: string
}

/** Localized messages for a failed create, by `code`; the backend text is never shown. */
export function changeRequestSubmitErrors(err: unknown, t: TFn): ChangeRequestSubmitErrors {
  const code = errorCodeOf(err)
  if (code === 'PROJECT_PAUSED') return { form: t('pause.errorPaused') }
  if (code === 'VALIDATION_ERROR') {
    const fields = fieldErrorsOf(err)
    const errors: ChangeRequestSubmitErrors = {}
    if (fields.title) errors.title = t('cr.errors.titleInvalid')
    if (fields.description) errors.description = t('cr.errors.descriptionInvalid')
    if (errors.title || errors.description) return errors
  }
  if (code && FILE_CODES.includes(code)) return { files: t(`cr.errors.${code}`) }
  if (code && FORM_CODES.includes(code)) return { form: t(`cr.errors.${code}`) }
  return { form: t('cr.errors.generic') }
}

export const CR_STATUS_COLOR: Record<ChangeRequestStatus, string> = {
  ACTIVE: 'var(--blue-600)',
  REJECTED: 'var(--accent-amber)',
  CANCELLED: 'var(--app-ink3)',
  COMPLETED: 'var(--status-completed)',
}

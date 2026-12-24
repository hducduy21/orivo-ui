import { errorCodeOf } from './authRules'
import type { TFn } from './i18n'

/**
 * Error codes of the avatar and reference uploads with a localized message under `uploadErrors.*`
 * (BUG-076/077). The backend `message` is English and is never shown; unknown codes or no response
 * use the generic text.
 */
const AVATAR_CODES = ['INVALID_AVATAR_FILE_TYPE', 'AVATAR_TOO_LARGE', 'NO_FILES_PROVIDED', 'FILE_UPLOAD_FAILED'] as const
const REFERENCE_CODES = ['INVALID_FILE_TYPE', 'FILE_TOO_LARGE', 'NO_FILES_PROVIDED', 'FILE_UPLOAD_FAILED'] as const

export function avatarUploadErrorMessage(err: unknown, t: TFn): string {
  const code = errorCodeOf(err)
  return code && (AVATAR_CODES as readonly string[]).includes(code)
    ? t(`uploadErrors.avatar.${code}`)
    : t('uploadErrors.avatar.generic')
}

export function referenceUploadErrorMessage(err: unknown, t: TFn): string {
  const code = errorCodeOf(err)
  if (code === 'PROJECT_PAUSED') return t('pause.errorPaused')
  return code && (REFERENCE_CODES as readonly string[]).includes(code)
    ? t(`uploadErrors.reference.${code}`)
    : t('uploadErrors.reference.generic')
}

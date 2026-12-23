import axios from 'axios'
import type { ProgressFieldError } from '../api/types'
import type { TFn } from './i18n'

export const PROGRESS_MAX_BYTES = 2 * 1024 * 1024

export interface UploadFailure {
  text: string
  /** Entries of `INVALID_PROGRESS_DATA`, by JSON path. */
  errors: ProgressFieldError[]
}

type Rule = [RegExp, string, (m: RegExpMatchArray) => Record<string, string | number>]

const none = () => ({})

/**
 * The backend sends fixed English texts per path (`ProgressValidationErrorResponse.message`, never the
 * value). Matched here to localized texts (BUG-092); an unknown text falls back to a generic localized
 * one rather than showing raw English in the Vietnamese UI.
 */
const MESSAGE_RULES: Rule[] = [
  [
    /not valid JSON.*?line (\d+).*?column (\d+)/i,
    'notJsonAt',
    (m) => ({ line: m[1], column: m[2] }),
  ],
  [/not valid JSON/i, 'notJson', none],
  [/UTF-?8/i, 'notUtf8', none],
  [/NUL|U\+0000/, 'nul', none],
  [/^(is )?required$|must not be (null|missing)/i, 'required', none],
  [/not be blank|must not be empty/i, 'blank', none],
  [/^must be one of (.+)$/i, 'oneOf', (m) => ({ values: m[1] })],
  [/^must be (\d+)$/i, 'mustBe', (m) => ({ value: m[1] })],
  [/at most (\d+) characters/i, 'maxLength', (m) => ({ n: m[1] })],
  [/at most (\d+) (entries|items|tasks|epics)/i, 'maxEntries', (m) => ({ n: m[1] })],
  [/unknown|not allowed|unexpected|unrecognized/i, 'unknown', none],
  [/YYYY-MM-DD|valid date/i, 'date', none],
  [/on or after|not be before|before start/i, 'dateOrder', none],
  [/integer|between 0 and 100|0\.\.100/i, 'points', none],
  [/duplicate|unique|already used/i, 'duplicate', none],
  [/CR-|change request/i, 'crCode', none],
  [/epic/i, 'epicMissing', none],
  [/must be an? object/i, 'typeObject', none],
  [/must be an? array/i, 'typeArray', none],
  [/must be an? string|must be text/i, 'typeString', none],
  [/must be an? (number|integer)/i, 'typeNumber', none],
]

export function progressErrorText(message: string, t: TFn): string {
  const text = message.trim()
  for (const [re, key, params] of MESSAGE_RULES) {
    const m = text.match(re)
    if (m) return t(`progressUpload.msg.${key}`, params(m))
  }
  return t('progressUpload.msg.other')
}

const KNOWN = ['NO_FILES_PROVIDED', 'FILE_TOO_LARGE', 'PROJECT_CANCELLED']

export function fileCheck(file: File, t: TFn): UploadFailure | null {
  if (file.size === 0) {
    return { text: t('progressUpload.errors.NO_FILES_PROVIDED'), errors: [] }
  }
  if (file.size > PROGRESS_MAX_BYTES) {
    return { text: t('progressUpload.errors.FILE_TOO_LARGE'), errors: [] }
  }
  return null
}

export function uploadFailure(err: unknown, t: TFn): UploadFailure {
  const body = axios.isAxiosError(err)
    ? (err.response?.data as
        | { code?: string; data?: { errors?: ProgressFieldError[] } | null }
        | undefined)
    : undefined
  if (body?.code === 'INVALID_PROGRESS_DATA') {
    return {
      text: t('progressUpload.invalid'),
      errors: (body.data?.errors ?? []).map((e) => ({
        ...e,
        message: progressErrorText(e.message, t),
      })),
    }
  }
  if (body?.code === 'PROJECT_PAUSED') return { text: t('pause.errorPaused'), errors: [] }
  const code = body?.code && KNOWN.includes(body.code) ? body.code : 'generic'
  return { text: t(`progressUpload.errors.${code}`), errors: [] }
}

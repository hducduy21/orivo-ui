import axios from 'axios'
import { errorCodeOf } from './authRules'
import type { TFn } from './i18n'
import { parseServerDate } from './serverDate'

/** The emailed code that confirms a signature (US-119, US-120). The code is never stored or logged. */
export const SIGN_CODE_LENGTH = 6
export const RESEND_SECONDS = 60

/** The typed code without white space, so a pasted "048 213" works. Nothing else is dropped. */
export function normalizeCode(value: string): string {
  return value.replace(/\s/g, '')
}

/** What is wrong with the typed code; `incomplete` is only a matter of typing on. */
export function codeInputProblem(value: string): 'digits' | 'tooLong' | 'incomplete' | null {
  const code = normalizeCode(value)
  if (/\D/.test(code)) return 'digits'
  if (code.length > SIGN_CODE_LENGTH) return 'tooLong'
  return code.length < SIGN_CODE_LENGTH ? 'incomplete' : null
}

export type CodeError = { code: string; attemptsLeft?: number }

type ErrorData = { attemptsLeft?: unknown; fieldErrors?: Record<string, string> }

const SUBMIT_CODES = ['SIGN_CODE_INVALID', 'SIGN_CODE_EXPIRED', 'SIGN_CODE_VOID']

/** The refusal of a signature that is about the code itself, or null for any other failure. */
export function codeErrorOf(err: unknown): CodeError | null {
  if (!axios.isAxiosError<{ data?: ErrorData }>(err)) return null
  const code = errorCodeOf(err)
  const data = err.response?.data?.data
  if (data?.fieldErrors?.otpCode) return { code: 'SIGN_CODE_INVALID' }
  if (!code || !SUBMIT_CODES.includes(code)) return null
  const left = data?.attemptsLeft
  return { code, attemptsLeft: typeof left === 'number' ? left : undefined }
}

/** True when the code can no longer be used and a new one is needed. */
export function isDeadCode({ code, attemptsLeft }: CodeError): boolean {
  return code !== 'SIGN_CODE_INVALID' || attemptsLeft === 0
}

export function codeErrorText({ code, attemptsLeft }: CodeError, t: TFn): string {
  if (code !== 'SIGN_CODE_INVALID') return t(`signCode.errors.${code}`)
  if (attemptsLeft === 0) return t('signCode.errors.noAttempts')
  if (attemptsLeft === undefined) return t('signCode.errors.SIGN_CODE_INVALID')
  return t('signCode.errors.attempts', { n: attemptsLeft })
}

/** The `Retry-After` header of a 429, in seconds. */
export function retryAfterOf(err: unknown): number | undefined {
  if (!axios.isAxiosError(err)) return undefined
  const value = Number(err.response?.headers?.['retry-after'])
  return Number.isFinite(value) && value > 0 ? Math.ceil(value) : undefined
}

const REQUEST_CODES = [
  'MAIL_NOT_AVAILABLE',
  'SIGN_CODE_SEND_FAILED',
  'SIGN_CODE_VOID',
  'DOCUMENT_CHANGED',
]

/** Why no code was sent; the backend text is never shown. */
export function requestErrorText(err: unknown, t: TFn): string {
  const code = errorCodeOf(err)
  if (code === 'TOO_MANY_REQUESTS') {
    const seconds = retryAfterOf(err)
    return seconds
      ? t('signCode.errors.tooManyWait', { n: Math.ceil(seconds / 60) })
      : t('signCode.errors.tooMany')
  }
  return t(`signCode.errors.${code && REQUEST_CODES.includes(code) ? code : 'send'}`)
}

/** Epoch ms from which a new code may be asked for, given the seconds still to wait. */
export function resendTime(seconds: number = RESEND_SECONDS): number {
  return Date.now() + seconds * 1000
}

export function isCoolingDown(resendAt: number): boolean {
  return resendAt > Date.now()
}

/** Seconds before a new code may be asked for; a skewed client clock cannot stretch it. */
export function resendSeconds(resendAvailableAt: string, now = Date.now()): number {
  const seconds = Math.ceil((parseServerDate(resendAvailableAt).getTime() - now) / 1000)
  return seconds > 0 ? Math.min(seconds, RESEND_SECONDS) : RESEND_SECONDS
}

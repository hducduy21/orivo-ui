import { describe, expect, it } from 'vitest'
import {
  codeErrorOf,
  codeInputProblem,
  isDeadCode,
  normalizeCode,
  resendSeconds,
  retryAfterOf,
} from './signCode'

const failure = (code: string, data: unknown = null, headers: Record<string, string> = {}) => ({
  isAxiosError: true,
  response: { headers, data: { code, data } },
})

describe('signCode', () => {
  it('drops only white space and names what is wrong with the rest (BUG-153)', () => {
    expect(normalizeCode(' 048 213 ')).toBe('048213')
    expect(codeInputProblem(' 048 213 ')).toBeNull()
    expect(normalizeCode('048213-9')).toBe('048213-9')
    expect(codeInputProblem('048-213')).toBe('digits')
    expect(codeInputProblem('0482139')).toBe('tooLong')
    expect(codeInputProblem('')).toBe('incomplete')
  })

  it('reads code refusals and leaves other failures alone', () => {
    expect(codeErrorOf(failure('SIGN_CODE_INVALID', { attemptsLeft: 2 }))).toEqual({
      code: 'SIGN_CODE_INVALID',
      attemptsLeft: 2,
    })
    expect(codeErrorOf(failure('VALIDATION_ERROR', { fieldErrors: { otpCode: 'x' } }))?.code).toBe(
      'SIGN_CODE_INVALID',
    )
    expect(codeErrorOf(failure('INVALID_STEP'))).toBeNull()
    expect(codeErrorOf(new Error('offline'))).toBeNull()
    expect(isDeadCode({ code: 'SIGN_CODE_INVALID', attemptsLeft: 1 })).toBe(false)
    expect(isDeadCode({ code: 'SIGN_CODE_INVALID', attemptsLeft: 0 })).toBe(true)
    expect(isDeadCode({ code: 'SIGN_CODE_EXPIRED' })).toBe(true)
  })

  it('takes the wait from Retry-After and from the resend time, at most 60 s', () => {
    expect(retryAfterOf(failure('SIGN_CODE_COOLDOWN', null, { 'retry-after': '42' }))).toBe(42)
    expect(retryAfterOf(failure('SIGN_CODE_COOLDOWN'))).toBeUndefined()
    const now = Date.parse('2026-12-23T00:00:00Z')
    expect(resendSeconds('2026-12-23T00:00:30Z', now)).toBe(30)
    expect(resendSeconds('2026-12-23T01:00:00Z', now)).toBe(60)
    expect(resendSeconds('2026-12-22T00:00:00Z', now)).toBe(60)
  })
})

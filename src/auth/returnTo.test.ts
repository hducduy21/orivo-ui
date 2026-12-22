import { afterEach, describe, expect, it, vi } from 'vitest'
import { RETURN_TO_TTL_MS, consumeReturnTo, peekReturnTo, saveReturnTo } from './returnTo'

afterEach(() => {
  sessionStorage.clear()
  vi.useRealTimers()
})

describe('returnTo', () => {
  it('keeps the invite path with its token until consumed', () => {
    saveReturnTo('/project-invite#ab_C-1')
    expect(peekReturnTo()).toBe('/project-invite#ab_C-1')
    expect(peekReturnTo()).toBe('/project-invite#ab_C-1')
    consumeReturnTo()
    expect(peekReturnTo()).toBeNull()
  })

  it.each([
    'https://evil.com/project-invite',
    '//evil.com',
    '/app',
    '/project-invite/x',
    '/project-invite?next=1',
    '/project-invite\\..\\app',
  ])('rejects %s', (path) => {
    saveReturnTo(path)
    expect(peekReturnTo()).toBeNull()
    sessionStorage.setItem(
      'orivo_return_to',
      JSON.stringify({ path, expiresAt: Date.now() + 1000 }),
    )
    expect(peekReturnTo()).toBeNull()
  })

  it('expires after 30 minutes and drops a malformed value', () => {
    vi.useFakeTimers()
    saveReturnTo('/project-invite#t')
    vi.advanceTimersByTime(RETURN_TO_TTL_MS)
    expect(peekReturnTo()).toBeNull()
    sessionStorage.setItem('orivo_return_to', '{bad')
    expect(peekReturnTo()).toBeNull()
    expect(sessionStorage.getItem('orivo_return_to')).toBeNull()
  })
})

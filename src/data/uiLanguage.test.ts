// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readStoredLang, resolveLang, storeLang, UI_LANG_KEY } from './uiLanguage'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('uiLanguage', () => {
  it('round-trips both languages', () => {
    for (const l of ['en', 'vi'] as const) {
      storeLang(l)
      expect(readStoredLang()).toBe(l)
    }
  })

  it('ignores an absent or unknown value', () => {
    expect(readStoredLang()).toBeNull()
    localStorage.setItem(UI_LANG_KEY, 'fr')
    expect(readStoredLang()).toBeNull()
  })

  it('does not throw when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readStoredLang()).toBeNull()
    expect(() => storeLang('en')).not.toThrow()
  })

  it('prefers the choice, then the country, then Vietnamese', () => {
    expect(resolveLang('vi', 'GLOBAL')).toBe('vi')
    expect(resolveLang('en', 'VIETNAM')).toBe('en')
    expect(resolveLang(null, 'GLOBAL')).toBe('en')
    expect(resolveLang(null, 'VIETNAM')).toBe('vi')
    expect(resolveLang(null)).toBe('vi')
  })
})

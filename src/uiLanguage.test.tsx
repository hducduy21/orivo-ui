import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { setSession, type AuthSession } from './auth/session'
import { UI_LANG_KEY } from './data/uiLanguage'
import { HOME_COPY } from './landing/home/homeCopy'

function open(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}
const htmlLang = () => document.documentElement.lang
const heading = (lang: 'vi' | 'en') =>
  screen.queryAllByRole('button', { name: HOME_COPY[lang].nav.start }).length > 0
const user = (country?: AuthSession['country']): AuthSession => ({
  token: 't',
  refreshToken: 'r',
  userId: 'u',
  email: 'a@b.co',
  fullName: 'A',
  role: 'CUSTOMER',
  country,
})
const toggle = () => fireEvent.click(screen.getAllByRole('button', { name: 'Switch language' })[0])

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  document.documentElement.lang = 'vi'
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('UI language (US-128)', () => {
  it('keeps a switch to English and back after a reload', async () => {
    open()
    expect(heading('vi')).toBe(true)
    toggle()
    await waitFor(() => expect(htmlLang()).toBe('en'))
    expect(localStorage.getItem(UI_LANG_KEY)).toBe('en')

    cleanup()
    open()
    expect(heading('en')).toBe(true)
    toggle()
    cleanup()
    open()
    expect(heading('vi')).toBe(true)
    expect(htmlLang()).toBe('vi')
  })

  it('keeps <html lang> after leaving the landing page', async () => {
    localStorage.setItem(UI_LANG_KEY, 'en')
    document.documentElement.lang = 'en'
    open()
    toggle()
    await waitFor(() => expect(htmlLang()).toBe('vi'))
    fireEvent.click(screen.getAllByRole('link', { name: HOME_COPY.vi.nav.signIn })[0])
    await waitFor(() => expect(screen.getByRole('textbox')).toBeTruthy())
    expect(htmlLang()).toBe('vi')
  })

  it('defaults to English for a signed-in GLOBAL user only', () => {
    setSession(user('GLOBAL'))
    open()
    expect(htmlLang()).toBe('en')
    cleanup()
    setSession(user('VIETNAM'))
    open()
    expect(htmlLang()).toBe('vi')
  })

  it('lets the saved choice win over the country', () => {
    localStorage.setItem(UI_LANG_KEY, 'vi')
    setSession(user('GLOBAL'))
    open()
    expect(htmlLang()).toBe('vi')
  })

  it('loads the sign-in page when storage is blocked', () => {
    for (const method of ['getItem', 'setItem', 'removeItem'] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new Error('blocked')
      })
    }
    open('/login')
    expect(screen.getByRole('textbox')).toBeTruthy()
    expect(htmlLang()).toBe('vi')
  })
})

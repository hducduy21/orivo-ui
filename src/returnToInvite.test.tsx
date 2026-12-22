import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import type { AxiosAdapter } from 'axios'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { apiClient, rawClient } from './api/client'
import { peekReturnTo, saveReturnTo } from './auth/returnTo'
import { setSession } from './auth/session'
import { makeT } from './data/i18n'

// The real App with only the HTTP transport replaced (US-105: back to the invite).
const t = makeT('vi')
const INVITE = '/project-invite#tok123'
let role: 'ADMIN' | 'CUSTOMER' = 'CUSTOMER'

const adapter: AxiosAdapter = async (config) => {
  const url = config.url ?? ''
  const list = url === '/api/notifications' || url.includes('chat')
  const auth = { token: 't', refreshToken: 'r', userId: 'u', email: 'a@b.co', fullName: 'A', role }
  const data = url.startsWith('/api/auth/')
    ? auth
    : url === '/api/public/project-invite'
      ? { state: 'CLAIMED' }
      : list
        ? []
        : null
  return {
    config,
    headers: {},
    status: 200,
    statusText: '',
    data: { success: true, message: '', data },
  }
}
const originals = [apiClient.defaults.adapter, rawClient.defaults.adapter]

function PathProbe() {
  const { pathname, hash } = useLocation()
  return <output data-testid="path">{pathname + hash}</output>
}
const path = () => screen.getByTestId('path').textContent
const open = (entry: string) =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <App />
      <PathProbe />
    </MemoryRouter>,
  )
const change = (label: string, value: string) =>
  fireEvent.change(screen.getByPlaceholderText(label), { target: { value } })

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  apiClient.defaults.adapter = adapter
  rawClient.defaults.adapter = adapter
  saveReturnTo(INVITE)
})
afterEach(() => {
  cleanup()
  ;[apiClient.defaults.adapter, rawClient.defaults.adapter] = originals
})

describe.each(['CUSTOMER', 'ADMIN'] as const)('return to the invite as %s', (as) => {
  beforeEach(() => {
    role = as
  })
  const arrived = async () => {
    await waitFor(() => expect(path()).toBe(INVITE))
    await waitFor(() => expect(peekReturnTo()).toBeNull())
  }

  it('after password login', async () => {
    open('/login')
    fireEvent.change(screen.getByLabelText(t('signin.lbl_email')), {
      target: { value: 'a@b.co' },
    })
    fireEvent.change(screen.getByLabelText(t('signin.lbl_password')), { target: { value: 'pw' } })
    fireEvent.click(screen.getByRole('button', { name: t('signin.submit') }))
    await arrived()
  })

  it('after registering', async () => {
    open('/register')
    change(t('register.ph_name'), 'Nguyen Van A')
    change(t('register.ph_email'), 'a@b.co')
    change(t('register.ph_password'), 'Abcdefg1')
    change(t('register.ph_confirm'), 'Abcdefg1')
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.submit(screen.getByPlaceholderText(t('register.ph_name')).closest('form')!)
    await arrived()
  })

  it('after Google sign-in', async () => {
    sessionStorage.setItem('orivo_post_login', '/app/settings')
    open('/auth/callback?code=abc')
    await arrived()
  })

  it.each(['/login', '/register'])('when already signed in on %s', async (entry) => {
    setSession({ token: 't', refreshToken: 'r', userId: 'u', email: 'a@b.co', fullName: 'A', role })
    open(entry)
    await arrived()
  })
})

it('keeps the address when the Google consent screen is cancelled', async () => {
  open('/auth/callback?error=access_denied')
  await waitFor(() => expect(path()).toBe('/login'))
  expect(peekReturnTo()).toBe(INVITE)
})

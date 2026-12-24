import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AxiosError, AxiosHeaders } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authApi } from '../../api/auth'
import { AuthProvider } from '../../auth/AuthContext'
import { savePostLoginPath } from '../../auth/postLogin'
import { saveGoogleConsent } from '../../auth/googleConsent'
import { GoogleCallback } from './GoogleCallback'

vi.mock('../../api/auth', () => ({ authApi: { googleAuth: vi.fn(), logout: vi.fn() } }))

function httpError(status: number, data: unknown) {
  const config = { headers: new AxiosHeaders() }
  return new AxiosError('fail', String(status), config, null, { status, statusText: '', data, headers: {}, config })
}

function Probe() {
  const loc = useLocation()
  return <div data-testid="at">{loc.pathname + loc.search + '|' + JSON.stringify(loc.state)}</div>
}

function renderCallback() {
  render(
    <MemoryRouter initialEntries={['/auth/callback?code=abc']}>
      <AuthProvider>
        <Routes>
          <Route path="/auth/callback" element={<GoogleCallback />} />
          <Route path="*" element={<Probe />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

const ok = { success: true, message: '', data: { token: 't', tokenType: 'Bearer', refreshToken: 'r', userId: 'u', email: 'a@b.co', fullName: 'A', role: 'CUSTOMER' as const } }

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('GoogleCallback consent (US-13)', () => {
  it('sends the stored consent and clears it, then returns to the saved page', async () => {
    vi.mocked(authApi.googleAuth).mockResolvedValue(ok)
    saveGoogleConsent(true)
    savePostLoginPath('/app/projects/7')
    renderCallback()
    await waitFor(() => expect(screen.getByTestId('at').textContent).toContain('/app/projects/7'))
    expect(vi.mocked(authApi.googleAuth)).toHaveBeenCalledWith('abc', `${window.location.origin}/auth/callback`, true, {})
    expect(sessionStorage.getItem('orivo.googleConsent')).toBeNull()
  })

  it('sends false when no choice was stored', async () => {
    vi.mocked(authApi.googleAuth).mockResolvedValue(ok)
    renderCallback()
    await waitFor(() => expect(authApi.googleAuth).toHaveBeenCalled())
    expect(vi.mocked(authApi.googleAuth).mock.calls[0][2]).toBe(false)
  })

  it('on PRIVACY_POLICY_NOT_ACCEPTED goes to /login with the code and keeps from', async () => {
    vi.mocked(authApi.googleAuth).mockRejectedValue(httpError(400, { message: 'x', code: 'PRIVACY_POLICY_NOT_ACCEPTED' }))
    savePostLoginPath('/app/projects/7')
    renderCallback()
    await waitFor(() => expect(screen.getByTestId('at').textContent).toContain('/login?error=PRIVACY_POLICY_NOT_ACCEPTED'))
    expect(screen.getByTestId('at').textContent).toContain('"from":"/app/projects/7"')
  })
})

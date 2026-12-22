import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeT } from '../../data/i18n'
import { stubCompact } from '../../test/compact'
import { ScreenSettings } from './Settings'

const logout = vi.fn(async () => {})
vi.mock('../../auth/AuthContext', () => ({ useAuth: () => ({ logout }) }))
vi.mock('../../auth/UserProfileContext', () => ({
  useUserProfile: () => ({ profile: null, loading: true, failed: false, refetch: () => {} }),
}))
vi.mock('../../hooks/useAvatar', () => ({ useAvatar: () => ({ src: null, refetch: () => {} }) }))

const t = makeT('vi')

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function show(setLang = vi.fn()) {
  render(
    <MemoryRouter>
      <ScreenSettings t={t} lang="vi" setLang={setLang} />
    </MemoryRouter>,
  )
  return setLang
}

describe('settings on phones', () => {
  it('switches the language and signs out', async () => {
    stubCompact()
    const setLang = show()
    fireEvent.click(screen.getByRole('radio', { name: 'English' }))
    expect(setLang).toHaveBeenCalledWith('en')
    fireEvent.click(screen.getByRole('button', { name: t('set.sign_out') }))
    await waitFor(() => expect(logout).toHaveBeenCalled())
  })

  it('has no language switch above the breakpoint (the header has it)', () => {
    show()
    expect(screen.queryByRole('radiogroup')).toBeNull()
  })
})

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userApi } from '../../api/user'
import { UserProfileProvider } from '../../auth/UserProfileContext'
import { makeT } from '../../data/i18n'
import { ProfileSection } from './ProfileSection'

vi.mock('../../api/user', () => ({
  userApi: { profile: vi.fn(), updateProfile: vi.fn(), uploadAvatar: vi.fn() },
}))
vi.mock('../../auth/AuthContext', () => {
  const session = { token: 't', refreshToken: 'r' }
  return { useAuth: () => ({ session, updateCountry: vi.fn() }) }
})
vi.mock('../../hooks/useAvatar', () => ({ useAvatar: () => ({ src: undefined, refetch: vi.fn() }) }))

const t = makeT('en')
const profile = {
  id: 'u1',
  fullName: 'Ann Lee',
  email: 'ann@x.vn',
  phone: '0901234567',
  companyName: 'Acme',
  displayTitle: 'CEO',
}

function show() {
  render(
    <UserProfileProvider>
      <ProfileSection t={t} />
    </UserProfileProvider>,
  )
}

afterEach(cleanup)

describe('ProfileSection load failure (BUG-114)', () => {
  it('shows an error with retry and no editable form when the profile fails to load', async () => {
    vi.mocked(userApi.profile).mockRejectedValueOnce(new Error('500'))
    show()
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByText('Could not load your profile.')).toBeTruthy()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()
  })

  it('retry reloads and then shows the filled form', async () => {
    vi.mocked(userApi.profile)
      .mockRejectedValueOnce(new Error('500'))
      .mockResolvedValueOnce({ success: true, message: '', data: profile as never })
    show()
    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))
    expect(await screen.findByDisplayValue('Ann Lee')).toBeTruthy()
    expect(screen.queryByText('Could not load your profile.')).toBeNull()
  })

  it('treats an unsuccessful envelope as a failure too', async () => {
    vi.mocked(userApi.profile).mockResolvedValueOnce({ success: false, message: 'x', data: null })
    show()
    expect(await screen.findByText('Could not load your profile.')).toBeTruthy()
  })
})

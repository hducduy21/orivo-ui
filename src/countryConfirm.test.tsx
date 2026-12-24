import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { authApi } from './api/auth'
import { projectInviteApi } from './api/leads'
import { projectsApi } from './api/projects'
import { userApi } from './api/user'
import { ScreenNewProject } from './app/screens/NewProject'
import { AuthProvider } from './auth/AuthContext'
import { CountryGate } from './auth/CountryGate'
import { getSession, setSession, type AuthSession } from './auth/session'
import { makeT, type TFn } from './data/i18n'
import { ENTITY_TYPE_KEYS } from './data/projectOptions'
import { UI_LANG_KEY } from './data/uiLanguage'
import { axiosError } from './test/axiosError'

vi.mock('./api/auth', () => ({ authApi: { logout: vi.fn() } }))
vi.mock('./api/leads', () => ({
  projectInviteApi: { get: vi.fn(), claim: vi.fn() },
  publicLeadsApi: { submit: vi.fn() },
  adminLeadsApi: {},
}))
vi.mock('./api/user', () => ({ userApi: { profile: vi.fn(), confirmCountry: vi.fn() } }))
vi.mock('./api/projects', () => ({ projectsApi: { create: vi.fn() } }))

const t = makeT('en')
const tvi = makeT('vi')
const session: AuthSession = {
  token: 't',
  refreshToken: 'r',
  userId: 'u1',
  email: 'a@b.co',
  fullName: 'Ann',
  role: 'CUSTOMER',
  country: 'VIETNAM',
  countryConfirmed: false,
}
const open = () =>
  render(
    <MemoryRouter initialEntries={['/project-invite#tok']}>
      <App />
    </MemoryRouter>,
  )
const answer = (tl: TFn, option: 'VIETNAM' | 'GLOBAL') => {
  fireEvent.click(screen.getByRole('button', { name: tl(`country.${option}`) }))
  fireEvent.click(screen.getByRole('button', { name: tl('country.confirm') }))
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  vi.resetAllMocks()
  window.scrollTo = vi.fn()
  vi.mocked(authApi.logout).mockResolvedValue({ success: true, message: '', data: null })
  vi.mocked(userApi.profile).mockResolvedValue({ success: false, message: '', data: null })
  vi.mocked(userApi.confirmCountry).mockResolvedValue({ success: true, message: '', data: null })
  vi.mocked(projectInviteApi.get).mockResolvedValue({
    success: true,
    message: '',
    data: {
      state: 'OPEN',
      project: {
        name: 'Shop',
        type: 'WEBSITE',
        description: 'A shop',
        budgetCurrency: 'USD',
        nda: false,
        features: [],
        featureSpecs: [],
        nonFunctional: [],
      },
    },
  })
})
afterEach(cleanup)

describe('first-time country (US-126)', () => {
  it('is mandatory, saves it and applies the language default', async () => {
    setSession(session)
    open()
    const dialog = await screen.findByRole('dialog', { name: tvi('country.modalTitle') })
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.getByRole('dialog')).toBeTruthy()
    const confirm = screen.getByRole('button', { name: tvi('country.confirm') })
    expect((confirm as HTMLButtonElement).disabled).toBe(true)
    answer(tvi, 'GLOBAL')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(userApi.confirmCountry).toHaveBeenCalledWith('GLOBAL')
    expect(getSession()).toMatchObject({ country: 'GLOBAL', countryConfirmed: true })
    expect(await screen.findByText(t('leads.invite.heading'))).toBeTruthy()
    expect(localStorage.getItem(UI_LANG_KEY)).toBeNull()
  })

  it('stays open with a message when saving fails', async () => {
    setSession(session)
    vi.mocked(userApi.confirmCountry).mockRejectedValue(axiosError(500))
    open()
    await screen.findByRole('dialog')
    answer(tvi, 'VIETNAM')
    expect(await screen.findByText(tvi('country.saveFailed'))).toBeTruthy()
    expect(getSession()?.countryConfirmed).toBe(false)
  })

  it('can be left by signing out', async () => {
    setSession(session)
    open()
    await screen.findByRole('dialog')
    fireEvent.click(screen.getByRole('button', { name: tvi('country.signOut') }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(getSession()).toBeNull()
  })

  it.each([true, undefined])('is not shown when countryConfirmed is %s', async (confirmed) => {
    setSession({ ...session, countryConfirmed: confirmed })
    open()
    await screen.findByText('Shop')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('on 409 COUNTRY_NOT_CONFIRMED at claim asks and claims again', async () => {
    setSession({ ...session, countryConfirmed: true })
    vi.mocked(projectInviteApi.claim)
      .mockRejectedValueOnce(axiosError(409, { code: 'COUNTRY_NOT_CONFIRMED' }))
      .mockResolvedValue({ success: true, message: '', data: { projectId: 'p1' } as never })
    open()
    fireEvent.click(await screen.findByRole('button', { name: tvi('leads.invite.activate') }))
    await screen.findByRole('dialog')
    expect(screen.queryByText(tvi('leads.invite.claimedTitle'))).toBeNull()
    answer(tvi, 'VIETNAM')
    await waitFor(() => expect(projectInviteApi.claim).toHaveBeenCalledTimes(2))
    expect(userApi.confirmCountry).toHaveBeenCalledWith('VIETNAM')
  })

  it('on 409 at project creation asks and retries with the currency of the answer', async () => {
    setSession({ ...session, countryConfirmed: true })
    vi.mocked(projectsApi.create)
      .mockRejectedValueOnce(axiosError(409, { code: 'COUNTRY_NOT_CONFIRMED' }))
      .mockResolvedValue({ success: false, message: 'no', data: null })
    render(
      <MemoryRouter initialEntries={['/app/projects/new']}>
        <AuthProvider>
          <CountryGate t={t}>
            <ScreenNewProject t={t} />
          </CountryGate>
        </AuthProvider>
      </MemoryRouter>,
    )
    const click = (label: string) =>
      fireEvent.click(screen.getByRole('button', { name: (name) => name.includes(label) }))
    const type = (el: Element, value: string) => fireEvent.change(el, { target: { value } })
    const entity = ENTITY_TYPE_KEYS.find((k) => k !== 'individual') ?? ENTITY_TYPE_KEYS[1]
    click(t(`newp_extra.entityTypes.${entity}.l`))
    type(screen.getByPlaceholderText(t(`newp_extra.entityTypes.${entity}.namePh`)), 'Acme')
    type(screen.getByPlaceholderText(t('newp_extra.addressPh')), '1 Main St')
    click(t('common.continue'))
    type(document.getElementById('newp-name')!, 'Shop')
    type(document.getElementById('newp-description')!, 'A shop')
    for (const group of ['timeline', 'type']) {
      fireEvent.click(document.querySelector(`[aria-labelledby="newp-label-${group}"] button`)!)
    }
    click(t('common.continue'))
    click(t('common.continue'))
    click(t('newp_extra.placeOrder'))
    await screen.findByRole('dialog')
    answer(t, 'GLOBAL')
    await waitFor(() => expect(projectsApi.create).toHaveBeenCalledTimes(2))
    expect(vi.mocked(projectsApi.create).mock.calls[0][0].budgetCurrency).toBe('VND')
    expect(vi.mocked(projectsApi.create).mock.calls[1][0].budgetCurrency).toBe('USD')
  })
})

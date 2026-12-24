import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authApi } from './api/auth'
import { adminLeadsApi } from './api/leads'
import { projectsApi } from './api/projects'
import { userApi } from './api/user'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { saveGoogleSignup, takeGoogleSignup } from './auth/googleConsent'
import { getSession, setSession } from './auth/session'
import { UserProfileProvider } from './auth/UserProfileContext'
import { ScreenNewProject } from './app/screens/NewProject'
import { ScreenRegister } from './app/screens/Register'
import { ScreenSignIn } from './app/screens/SignIn'
import { LeadEmail } from './components/leads/LeadEmail'
import { LeadForm } from './components/leads/LeadForm'
import { ProfileSection } from './components/settings/ProfileSection'
import { makeT, type AppLang } from './data/i18n'
import { emptyLeadForm, leadToForm } from './data/leadForm'
import { ENTITY_TYPE_KEYS } from './data/projectOptions'
import { UI_LANG_KEY } from './data/uiLanguage'
import { leadDetail } from './test/leadFixture'

vi.mock('./api/auth', () => ({ authApi: { register: vi.fn(), logout: vi.fn() } }))
vi.mock('./api/user', () => ({
  userApi: { profile: vi.fn(), updateProfile: vi.fn(), uploadAvatar: vi.fn() },
}))
vi.mock('./api/projects', () => ({ projectsApi: { create: vi.fn() } }))
vi.mock('./api/leads', () => ({ adminLeadsApi: { sendEmail: vi.fn() } }))
vi.mock('./hooks/useAvatar', () => ({ useAvatar: () => ({ src: undefined, refetch: vi.fn() }) }))

const t = makeT('en')
const session = {
  token: 't',
  refreshToken: 'r',
  userId: 'u1',
  email: 'a@b.vn',
  fullName: 'Ann',
  role: 'CUSTOMER' as const,
  country: 'VIETNAM' as const,
}
const pressed = (name: string) =>
  screen.getByRole('button', { name }).getAttribute('aria-pressed') === 'true'
const value = (el: HTMLElement) => (el as HTMLInputElement | HTMLSelectElement).value
const change = (el: HTMLElement, v: string) => fireEvent.change(el, { target: { value: v } })

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  vi.resetAllMocks()
  window.scrollTo = vi.fn()
})
afterEach(cleanup)

describe('register country (US-126)', () => {
  function register(lang: AppLang, globalInvite = false) {
    const tl = makeT(lang)
    const view = (l: AppLang) => (
      <MemoryRouter>
        <AuthProvider>
          <ScreenRegister
            onRegister={() => {}}
            t={makeT(l)}
            lang={l}
            setLang={() => {}}
            globalInvite={globalInvite}
          />
        </AuthProvider>
      </MemoryRouter>
    )
    const { rerender } = render(view(lang))
    const submit = () => {
      change(screen.getByPlaceholderText(tl('register.ph_name')), 'Ann')
      change(screen.getByPlaceholderText(tl('register.ph_email')), 'a@b.co')
      change(screen.getByPlaceholderText(tl('register.ph_password')), 'Abcdefg1')
      change(screen.getByPlaceholderText(tl('register.ph_confirm')), 'Abcdefg1')
      fireEvent.click(screen.getByRole('checkbox'))
      fireEvent.submit(screen.getByPlaceholderText(tl('register.ph_name')).closest('form')!)
    }
    return { submit, rerender: (l: AppLang) => rerender(view(l)) }
  }
  const sent = () => vi.mocked(authApi.register).mock.calls[0][0]

  beforeEach(() => {
    vi.mocked(authApi.register).mockResolvedValue({ success: false, message: 'no', data: null })
  })

  it('preselects from the UI language and sends no language without an explicit choice', () => {
    const { submit, rerender } = register('vi')
    expect(pressed(makeT('vi')('country.VIETNAM'))).toBe(true)
    rerender('en')
    expect(pressed('Global')).toBe(true)
    rerender('vi')
    submit()
    expect(sent().country).toBe('VIETNAM')
    expect(sent()).not.toHaveProperty('language')
  })

  it('sends the picked country and the stored language', () => {
    localStorage.setItem(UI_LANG_KEY, 'en')
    const { submit } = register('en')
    fireEvent.click(screen.getByRole('button', { name: 'Vietnamese' }))
    submit()
    expect(sent()).toMatchObject({ country: 'VIETNAM', language: 'en' })
  })

  it('preselects Global from a GLOBAL invite', () => {
    register('vi', true)
    expect(pressed(makeT('vi')('country.GLOBAL'))).toBe(true)
  })
})

describe('Google sign-up preferences (US-126)', () => {
  it('shows no country control and stores no country before the redirect', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <ScreenSignIn onSignIn={() => {}} t={t} lang="en" setLang={() => {}} />
        </AuthProvider>
      </MemoryRouter>,
    )
    expect(screen.queryByRole('button', { name: 'Global' })).toBeNull()
    const link = screen.getByRole('link', { name: new RegExp(t('signin.google')) })
    link.addEventListener('click', (e) => e.preventDefault())
    fireEvent.click(link)
    expect(takeGoogleSignup()).toEqual({})
    localStorage.setItem(UI_LANG_KEY, 'en')
    fireEvent.click(link)
    expect(takeGoogleSignup()).toEqual({ language: 'en' })
  })

  it('drops a stored country and unknown values', () => {
    saveGoogleSignup({ country: 'GLOBAL', language: 'en' } as never)
    expect(takeGoogleSignup()).toEqual({ language: 'en' })
  })
})

describe('Settings country (US-126)', () => {
  it('saves the country and updates the stored session', async () => {
    setSession(session)
    vi.mocked(userApi.profile).mockResolvedValue({
      success: true,
      message: '',
      data: { id: 'u1', fullName: 'Ann', email: 'a@b.vn', country: 'VIETNAM' } as never,
    })
    vi.mocked(userApi.updateProfile).mockResolvedValue({} as never)
    function SessionCountry() {
      return <output>{useAuth().session?.country}</output>
    }
    render(
      <AuthProvider>
        <UserProfileProvider>
          <ProfileSection t={t} />
          <SessionCountry />
        </UserProfileProvider>
      </AuthProvider>,
    )
    const select = await screen.findByLabelText(t('country.label'))
    expect(screen.getByText(t('country.settingsHint'))).toBeTruthy()
    change(select, 'GLOBAL')
    fireEvent.click(screen.getByRole('button', { name: t('common.save') }))
    await waitFor(() => expect(getSession()?.country).toBe('GLOBAL'))
    expect(vi.mocked(userApi.updateProfile).mock.calls[0][0].country).toBe('GLOBAL')
    expect(await screen.findByText(t('common.saved'))).toBeTruthy()
    expect(getSession()?.refreshToken).toBe('r')
  })
})

describe('new project currency (US-127)', () => {
  const entity = ENTITY_TYPE_KEYS.find((k) => k !== 'individual') ?? ENTITY_TYPE_KEYS[1]
  const click = (label: string) =>
    fireEvent.click(screen.getByRole('button', { name: (name) => name.includes(label) }))

  it.each([
    ['GLOBAL', 'USD'],
    ['VIETNAM', 'VND'],
  ] as const)('preselects the currency of a %s customer', async (country, currency) => {
    setSession({ ...session, country })
    vi.mocked(projectsApi.create).mockResolvedValue({ success: false, message: 'no', data: null })
    render(
      <MemoryRouter>
        <ScreenNewProject t={t} />
      </MemoryRouter>,
    )
    click(t(`newp_extra.entityTypes.${entity}.l`))
    change(screen.getByPlaceholderText(t(`newp_extra.entityTypes.${entity}.namePh`)), 'Acme')
    change(screen.getByPlaceholderText(t('newp_extra.addressPh')), '1 Main St')
    click(t('common.continue'))
    expect(value(screen.getByLabelText(t('money.currency')))).toBe(currency)
  })

  it('does not apply the Vietnamese phone length to a GLOBAL customer (US-129)', () => {
    setSession({ ...session, country: 'GLOBAL' })
    render(
      <MemoryRouter>
        <ScreenNewProject t={t} />
      </MemoryRouter>,
    )
    click(t(`newp_extra.entityTypes.${entity}.l`))
    expect(value(screen.getByLabelText(t('projectErrors.phonePrefix')))).toBe('+1')
    change(screen.getByPlaceholderText(t(`newp_extra.entityTypes.${entity}.namePh`)), 'Acme')
    change(screen.getByPlaceholderText(t('newp_extra.addressPh')), '1 Main St')
    change(screen.getByPlaceholderText('901 234 567'), '5550 1234')
    click(t('common.continue'))
    expect(screen.getByLabelText(t('money.currency'))).toBeTruthy()
  })
})

describe('admin lead form country (US-127)', () => {
  function form(initial = emptyLeadForm()) {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(
      <LeadForm initial={initial} submitLabel="Go" onSubmit={onSubmit} onCancel={() => {}} t={t} />,
    )
    const country = () => screen.getByLabelText(t('leads.field.country'))
    const currency = () => screen.getByLabelText(t('leads.field.currency'))
    return { onSubmit, country, currency }
  }

  it('preselects the currency until the admin picks one', () => {
    const { country, currency } = form()
    expect(value(country())).toBe('VIETNAM')
    change(country(), 'GLOBAL')
    expect(value(currency())).toBe('USD')
    change(currency(), 'VND')
    change(country(), 'VIETNAM')
    change(country(), 'GLOBAL')
    expect(value(currency())).toBe('VND')
  })

  it('keeps the stored currency of an existing lead and sends it with the country', async () => {
    const initial = leadToForm(leadDetail({ budgetCurrency: 'USD', country: 'GLOBAL' }))
    const { country, onSubmit } = form(initial)
    change(country(), 'VIETNAM')
    fireEvent.click(screen.getByRole('button', { name: 'Go' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ budgetCurrency: 'USD', country: 'VIETNAM' })
  })

  it('preselects English in the invite email of a GLOBAL lead', () => {
    vi.mocked(adminLeadsApi.sendEmail).mockResolvedValue({} as never)
    render(
      <LeadEmail
        lead={leadDetail({ country: 'GLOBAL' })}
        t={t}
        onChanged={() => {}}
        onConflict={() => false}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: t('leads.email.send') }))
    expect(value(screen.getByLabelText(t('leads.email.language')))).toBe('en')
  })
})

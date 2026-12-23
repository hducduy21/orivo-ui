import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { projectInviteApi } from './api/leads'
import { makeT } from './data/i18n'
import { UI_LANG_KEY } from './data/uiLanguage'

vi.mock('./api/leads', () => ({
  projectInviteApi: { get: vi.fn(), claim: vi.fn() },
  publicLeadsApi: { submit: vi.fn() },
  adminLeadsApi: {},
}))

const invite = (country: 'VIETNAM' | 'GLOBAL') => ({
  success: true,
  message: '',
  data: {
    state: 'OPEN' as const,
    project: {
      name: 'Shop',
      type: 'WEBSITE' as const,
      description: 'A shop',
      budgetCurrency: 'USD' as const,
      country,
      nda: false,
      features: [],
      featureSpecs: [],
      nonFunctional: [],
    },
  },
})

const open = () =>
  render(
    <MemoryRouter initialEntries={['/project-invite#tok']}>
      <App />
    </MemoryRouter>,
  )

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  vi.resetAllMocks()
})
afterEach(cleanup)

describe('invite of a GLOBAL lead (US-127)', () => {
  it('switches to English without storing it as a choice', async () => {
    vi.mocked(projectInviteApi.get).mockResolvedValue(invite('GLOBAL'))
    open()
    expect(await screen.findByText(makeT('en')('leads.invite.heading'))).toBeTruthy()
    expect(localStorage.getItem(UI_LANG_KEY)).toBeNull()
  })

  it('keeps the language the visitor chose', async () => {
    localStorage.setItem(UI_LANG_KEY, 'vi')
    vi.mocked(projectInviteApi.get).mockResolvedValue(invite('GLOBAL'))
    open()
    await waitFor(() => expect(screen.getByText(makeT('vi')('leads.invite.heading'))).toBeTruthy())
  })

  it('stays Vietnamese for a VIETNAM lead', async () => {
    vi.mocked(projectInviteApi.get).mockResolvedValue(invite('VIETNAM'))
    open()
    expect(await screen.findByText(makeT('vi')('leads.invite.heading'))).toBeTruthy()
  })
})

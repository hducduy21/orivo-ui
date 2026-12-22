import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { projectInviteApi } from '../api/leads'
import { userApi } from '../api/user'
import type { ProjectInviteProject, ProjectInviteView } from '../api/types'
import { AuthProvider } from '../auth/AuthContext'
import { makeT } from '../data/i18n'
import { isNoindexPath } from '../seo/noindexRoutes'
import { axiosError } from '../test/axiosError'
import { ProjectInvitePage } from './ProjectInvitePage'

const t = makeT('en')
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.restoreAllMocks()
})

const project: ProjectInviteProject = {
  name: 'Shop',
  type: 'WEBSITE',
  description: 'A shop',
  budgetCurrency: 'VND',
  features: [],
  featureSpecs: [],
  nonFunctional: [],
  nda: false,
  designLink: 'javascript:alert(1)',
  currentWebsiteUrl: 'https://shop.vn',
}
const ok = (data: ProjectInviteView) => ({ success: true, message: '', data })

const open = (hash = '#tok123') =>
  render(
    <MemoryRouter initialEntries={[`/project-invite${hash}`]}>
      <AuthProvider>
        <ProjectInvitePage lang="en" setLang={() => {}} />
      </AuthProvider>
    </MemoryRouter>,
  )
const mockOpen = () =>
  vi.spyOn(projectInviteApi, 'get').mockResolvedValue(ok({ state: 'OPEN', project }))

describe('project invite page', () => {
  it('shows the public data with register and log in, and is noindex', async () => {
    const get = mockOpen()
    open()
    await screen.findByText('Shop')
    expect(get).toHaveBeenCalledWith('tok123')
    expect(screen.getByRole('button', { name: t('leads.invite.register') })).toBeTruthy()
    expect(screen.getByRole('button', { name: t('leads.invite.login') })).toBeTruthy()
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex, nofollow',
    )
    expect(isNoindexPath('/project-invite')).toBe(true)
  })

  it('links only http(s) URLs', async () => {
    mockOpen()
    open()
    const link = await screen.findByRole('link', { name: 'https://shop.vn' })
    expect(link.getAttribute('rel')).toBe('noopener noreferrer nofollow')
    expect(screen.getByText('javascript:alert(1)').closest('a')).toBeNull()
  })

  it('is not available without a token, without any request', () => {
    const get = mockOpen()
    open('')
    expect(screen.getByText(t('leads.invite.notAvailableTitle'))).toBeTruthy()
    expect(get).not.toHaveBeenCalled()
  })

  it.each([
    [404, 'notAvailable'],
    [410, 'expired'],
    [429, 'throttled'],
    [500, 'error'],
  ])('shows the state for %i', async (status, kind) => {
    vi.spyOn(projectInviteApi, 'get').mockRejectedValue(
      axiosError(status, undefined, { 'retry-after': '30' }),
    )
    open()
    await screen.findByText(t(`leads.invite.${kind}Title`))
    expect(!!screen.queryByRole('button', { name: t('common.retry') })).toBe(status >= 429)
    if (status === 429) screen.getByText(t('leads.invite.throttledText', { n: 30 }))
  })

  it('retries after an error', async () => {
    vi.spyOn(projectInviteApi, 'get')
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue(ok({ state: 'OPEN', project }))
    open()
    fireEvent.click(await screen.findByRole('button', { name: t('common.retry') }))
    await screen.findByText('Shop')
  })

  it('offers log in for a claimed project, and the project link to its owner', async () => {
    const get = vi.spyOn(projectInviteApi, 'get').mockResolvedValue(ok({ state: 'CLAIMED' }))
    open()
    await screen.findByText(t('leads.invite.claimedTitle'))
    expect(screen.getByRole('button', { name: t('leads.invite.login') })).toBeTruthy()
    cleanup()

    localStorage.setItem(
      'orivo_session',
      JSON.stringify({ token: 'a', refreshToken: 'r', userId: 'u', role: 'CUSTOMER' }),
    )
    const profile = vi.spyOn(userApi, 'profile').mockResolvedValue({} as never)
    get.mockResolvedValue(ok({ state: 'CLAIMED', projectId: 'p1' }))
    open()
    await screen.findByRole('button', { name: t('leads.invite.openProject') })
    expect(profile).toHaveBeenCalled()
  })
})

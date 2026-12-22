import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { projectInviteApi } from '../api/leads'
import { authApi } from '../api/auth'
import { userApi } from '../api/user'
import type { ProjectInviteProject, ProjectInviteView } from '../api/types'
import { AuthProvider } from '../auth/AuthContext'
import { peekReturnTo } from '../auth/returnTo'
import { makeT } from '../data/i18n'
import { isNoindexPath } from '../seo/noindexRoutes'
import { axiosError } from '../test/axiosError'
import { ProjectInvitePage } from './ProjectInvitePage'

const t = makeT('en')
afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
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

function Probe() {
  return <output data-testid="path">{useLocation().pathname}</output>
}
const signIn = (role: 'CUSTOMER' | 'ADMIN') => {
  localStorage.setItem(
    'orivo_session',
    JSON.stringify({ token: 'a', refreshToken: 'r', userId: 'u', email: 'me@x.vn', role }),
  )
  vi.spyOn(userApi, 'profile').mockResolvedValue({} as never)
}
const openRouted = () =>
  render(
    <MemoryRouter initialEntries={['/project-invite#tok123']}>
      <AuthProvider>
        <Routes>
          <Route
            path="/project-invite"
            element={<ProjectInvitePage lang="en" setLang={() => {}} />}
          />
          <Route path="*" element={<Probe />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
const path = () => screen.getByTestId('path').textContent
const activate = async () =>
  fireEvent.click(await screen.findByRole('button', { name: t('leads.invite.activate') }))

describe('activating the project (US-105)', () => {
  it('claims once on a double click and opens the project', async () => {
    mockOpen()
    signIn('CUSTOMER')
    const claim = vi
      .spyOn(projectInviteApi, 'claim')
      .mockResolvedValue({ success: true, message: '', data: { projectId: 'p1', created: true } })
    openRouted()
    await screen.findByText(t('leads.invite.signedInAs', { email: 'me@x.vn' }))
    expect(claim).not.toHaveBeenCalled()
    const button = screen.getByRole('button', { name: t('leads.invite.activate') })
    fireEvent.click(button)
    fireEvent.click(button)
    await waitFor(() => expect(path()).toBe('/app/projects/p1'))
    expect(claim).toHaveBeenCalledExactlyOnceWith('tok123')
  })

  it('gives an admin a notice and no button', async () => {
    mockOpen()
    signIn('ADMIN')
    openRouted()
    await screen.findByText(t('leads.invite.adminNote'))
    expect(screen.queryByRole('button', { name: t('leads.invite.activate') })).toBeNull()
  })

  it.each([
    [409, 'claimed'],
    [410, 'expired'],
    [404, 'notAvailable'],
  ])('shows the page state for a %i', async (status, kind) => {
    mockOpen()
    signIn('CUSTOMER')
    vi.spyOn(projectInviteApi, 'claim').mockRejectedValue(axiosError(status))
    openRouted()
    await activate()
    await screen.findByText(t(`leads.invite.${kind}Title`))
  })

  it('allows a retry after another error', async () => {
    mockOpen()
    signIn('CUSTOMER')
    vi.spyOn(projectInviteApi, 'claim').mockRejectedValue(axiosError(500))
    openRouted()
    await activate()
    await screen.findByText(t('leads.invite.activateFailed'))
    const button = screen.getByRole<HTMLButtonElement>('button', {
      name: t('leads.invite.activate'),
    })
    expect(button.disabled).toBe(false)
  })

  it.each([
    ['register', '/register'],
    ['login', '/login'],
  ])('remembers the invite before "%s"', async (key, target) => {
    mockOpen()
    openRouted()
    fireEvent.click(await screen.findByRole('button', { name: t(`leads.invite.${key}`) }))
    expect(path()).toBe(target)
    expect(peekReturnTo()).toBe('/project-invite#tok123')
  })

  it('switches account keeping the return address', async () => {
    mockOpen()
    signIn('CUSTOMER')
    vi.spyOn(authApi, 'logout').mockResolvedValue({} as never)
    openRouted()
    fireEvent.click(await screen.findByRole('button', { name: t('leads.invite.otherAccount') }))
    await waitFor(() => expect(path()).toBe('/login'))
    expect(peekReturnTo()).toBe('/project-invite#tok123')
    expect(localStorage.getItem('orivo_session')).toBeNull()
  })
})

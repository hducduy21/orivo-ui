import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeT } from '../../../data/i18n'
import { stubCompact } from '../../../test/compact'
import { CustomerShell } from '../CustomerShell'
import { mobileRoute } from './mobileRoute'
import { useShellTitle } from './shellTitle'

vi.mock('../../../components/ChatWidget', () => ({ ChatWidget: () => null }))
vi.mock('../../../components/ChatWidgetContext', () => ({
  useChatWidget: () => ({ open: false, openWidget: vi.fn(), closeWidget: vi.fn() }),
}))
vi.mock('../../../auth/AuthContext', () => ({ useAuth: () => ({ session: { fullName: 'An Nguyen' } }) }))
vi.mock('../../../auth/UserProfileContext', () => ({ useUserProfile: () => ({ profile: null }) }))
vi.mock('../../../hooks/useAvatar', () => ({ useAvatar: () => ({ src: null }) }))

const t = makeT('vi')

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function Titled({ name }: { name?: string }) {
  useShellTitle(name)
  return null
}
function Where() {
  const l = useLocation()
  return <div data-testid="where">{l.pathname + l.search}</div>
}

function renderShell(path: string, name?: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <CustomerShell t={t} title="Desktop title" unread={0} onNotificationsChange={() => {}} setDark={() => {}}>
        <Titled name={name} />
        <Where />
      </CustomerShell>
    </MemoryRouter>,
  )
}

describe('mobileRoute', () => {
  it('declares tab roots', () => {
    for (const path of ['/app', '/app/dashboard', '/app/projects', '/app/payments', '/app/notifications', '/app/settings'])
      expect(mobileRoute(path)).toEqual({ kind: 'root' })
  })

  it('gives every sub-page a back target that does not depend on history', () => {
    const back = (path: string) => {
      const r = mobileRoute(path)
      return r.kind === 'sub' ? r.back : null
    }
    expect(back('/app/projects/new')).toBe('/app/projects')
    expect(back('/app/projects/p1')).toBe('/app/projects')
    expect(back('/app/projects/p1/contract')).toBe('/app/projects/p1?tab=contract')
    expect(back('/app/projects/p1/change-requests/new')).toBe('/app/projects/p1?tab=change-requests')
    expect(back('/app/projects/p1/change-requests/c1')).toBe('/app/projects/p1?tab=change-requests')
  })
})

describe('CustomerShell on phones', () => {
  it('renders the logo top bar and bottom navigation instead of the rail and header', () => {
    stubCompact()
    renderShell('/app/dashboard')
    expect(screen.getByRole('link', { name: 'Orivo' }).getAttribute('href')).toBe('/app/dashboard')
    expect(screen.getByRole('link', { name: t('shell.account') }).getAttribute('href')).toBe('/app/settings')
    expect(screen.queryByRole('button', { name: t('nav.notifications') })).toBeNull()
    expect(screen.getByRole('heading', { level: 1 }).className).toBe('sr-only')
    expect(screen.queryByRole('button', { name: new RegExp(t('shell.language')) })).toBeNull()
  })

  it('shows back and the page title on a sub-page opened directly', () => {
    stubCompact()
    renderShell('/app/projects/p1', 'My project')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('My project')
    fireEvent.click(screen.getByRole('link', { name: t('shell.back') }))
    expect(screen.getByTestId('where').textContent).toBe('/app/projects')
  })

  it('keeps the desktop shell above the breakpoint', () => {
    renderShell('/app/dashboard')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Desktop title')
    expect(screen.getByRole('button', { name: t('nav.notifications') })).toBeTruthy()
    expect(screen.queryByRole('link', { name: t('shell.back') })).toBeNull()
  })
})

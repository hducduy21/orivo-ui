import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HomeHeader } from './HomeHeader'
import { HOME_COPY } from './homeCopy'

afterEach(cleanup)
const c = HOME_COPY.vi.nav

function setup(dashboardPath?: string) {
  const onStart = vi.fn()
  render(
    <MemoryRouter>
      <HomeHeader
        c={c}
        lang="vi"
        setLang={vi.fn()}
        dashboardPath={dashboardPath}
        onStart={onStart}
      />
    </MemoryRouter>,
  )
  return onStart
}

describe('HomeHeader', () => {
  it('links to sign in for visitors and starts a project', () => {
    const onStart = setup()
    expect(screen.getByRole('link', { name: c.signIn }).getAttribute('href')).toBe('/login')
    fireEvent.click(screen.getByRole('button', { name: c.start }))
    expect(onStart).toHaveBeenCalled()
  })
  it('shows the dashboard link with a session', () => {
    setup('/app/dashboard')
    expect(screen.queryByRole('link', { name: c.signIn })).toBeNull()
    expect(screen.getByRole('link', { name: c.dashboard }).getAttribute('href')).toBe(
      '/app/dashboard',
    )
  })
  it('opens a mobile menu', () => {
    setup()
    const btn = screen.getByRole('button', { name: c.menu })
    fireEvent.click(btn)
    expect(btn.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getAllByRole('link', { name: c.process })).toHaveLength(2)
  })
})

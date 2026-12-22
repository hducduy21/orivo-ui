import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { makeT } from '../../../data/i18n'
import { BottomNav } from './BottomNav'

const t = makeT('vi')

afterEach(cleanup)

describe('BottomNav', () => {
  const nav = (path: string, unread = 0) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <BottomNav t={t} unread={unread} />
      </MemoryRouter>,
    )
  const current = () => screen.getAllByRole('link').filter((a) => a.getAttribute('aria-current') === 'page')

  it('has five items and marks the current section, sub-pages under Projects', () => {
    nav('/app/projects/p1/change-requests/c1')
    expect(screen.getAllByRole('link')).toHaveLength(5)
    expect(current().map((a) => a.textContent)).toEqual([t('nav.projects')])
    cleanup()
    nav('/app/projects/new')
    expect(current().map((a) => a.textContent)).toEqual([t('nav.newProject')])
    cleanup()
    nav('/app/settings')
    expect(current()).toHaveLength(0)
  })

  it('shows no badge at 0 and 99+ above 99', () => {
    nav('/app/dashboard', 0)
    expect(screen.queryByTestId('nav-unread-badge')).toBeNull()
    cleanup()
    nav('/app/dashboard', 100)
    expect(screen.getByTestId('nav-unread-badge').textContent).toContain('99+')
  })
})

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { projectsApi } from '../../api/projects'
import type { ProjectSummaryResponse } from '../../api/types'
import { makeT } from '../../data/i18n'
import { stubCompact } from '../../test/compact'
import { ScreenProjects } from './ProjectsList'

vi.mock('../../api/projects', () => ({ projectsApi: { list: vi.fn() } }))

const t = makeT('vi')

const proj = (id: string, extra: Partial<ProjectSummaryResponse>) =>
  ({
    id,
    code: `C-${id}`,
    name: `Name ${id}`,
    type: 'WEBSITE',
    step: 'BUILD',
    status: 'ACTIVE',
    progress: 40,
    price: 1000000,
    currency: 'VND',
    ...extra,
  }) as ProjectSummaryResponse

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

describe('ScreenProjects on phones', () => {
  it('shows card rows instead of a table, with the unpriced label, and filters by tab', async () => {
    stubCompact()
    vi.mocked(projectsApi.list).mockResolvedValue({
      success: true,
      message: '',
      data: [proj('1', {}), proj('2', { price: null, status: 'COMPLETED', step: 'HANDOVER' })],
    })
    render(
      <MemoryRouter>
        <ScreenProjects t={t} />
      </MemoryRouter>,
    )
    const list = await screen.findByRole('list', { name: t('projects.tableLabel') })
    expect(screen.queryByRole('table')).toBeNull()
    const rows = within(list).getAllByRole('link')
    expect(rows.map((r) => r.getAttribute('href'))).toEqual(['/app/projects/1', '/app/projects/2'])
    expect(rows[0].textContent).toContain('C-1')
    expect(rows[0].textContent).toContain('40%')
    expect(rows[1].textContent).toContain(t('projects.awaitingQuote'))
    fireEvent.click(screen.getByRole('tab', { name: new RegExp(t('projects.filter_done')) }))
    expect(within(screen.getByRole('list', { name: t('projects.tableLabel') })).getAllByRole('link')).toHaveLength(1)
  })
})

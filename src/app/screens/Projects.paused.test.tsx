import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { invoicesApi } from '../../api/invoices'
import { projectsApi } from '../../api/projects'
import type { ProjectDetailResponse, ProjectStatus } from '../../api/types'
import { OtherProjects } from '../../components/dashboard/OtherProjects'
import { makeT } from '../../data/i18n'
import { stubCompact } from '../../test/compact'
import { axiosError } from '../../test/axiosError'
import { ScreenProjectDetail, ScreenProjects } from './Projects'

vi.mock('../../api/changeRequests', () => ({
  changeRequestsApi: { list: vi.fn(async () => ({ success: true, message: '', data: [] })) },
}))
vi.mock('../../api/invoices', () => ({ invoicesApi: { list: vi.fn() } }))
vi.mock('../../api/projects', () => ({
  projectsApi: {
    get: vi.fn(),
    list: vi.fn(),
    references: vi.fn(),
    submitPriceDecision: vi.fn(),
    contractDocuments: vi.fn(),
  },
}))
vi.mock('../../components/ChatWidgetContext', () => ({
  useChatWidget: () => ({ openProjectChat: vi.fn() }),
}))

const t = makeT('en')
const ok = <T,>(data: T) => ({ success: true, message: '', data })

const project = (status: ProjectStatus) =>
  ({
    id: 'p1',
    code: 'ORV-1',
    name: 'Shop',
    status,
    step: 'CONFIRM_PRICE_WAITING_CONFIRMATION',
    type: 'WEBSITE',
    price: 1000,
    paid: 0,
    progress: 40,
    statusInfo: { reason: 'Waiting for your assets', changedAt: '2026-12-20T03:00:00Z' },
  }) as ProjectDetailResponse

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/app/projects" element={<ScreenProjects t={t} />} />
        <Route path="/app/projects/:id" element={<ScreenProjectDetail t={t} />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe.each([false, true])('paused project for the customer, phone %s (US-124)', (phone) => {
  beforeEach(() => {
    vi.resetAllMocks()
    stubCompact(phone)
    vi.mocked(projectsApi.references).mockResolvedValue(ok([]))
    vi.mocked(projectsApi.contractDocuments).mockResolvedValue(ok([]))
    vi.mocked(invoicesApi.list).mockResolvedValue(ok([]))
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('shows the reason and payments, and no price decision', async () => {
    vi.mocked(projectsApi.get).mockResolvedValue(ok(project('PAUSED')))
    renderAt('/app/projects/p1')
    const banner = await screen.findByTestId('status-banner')
    expect(banner.textContent).toContain('Waiting for your assets')
    expect(within(banner).getByRole('link').getAttribute('href')).toBe('/app/payments')
    expect(screen.queryByTestId('action-banner')).toBeNull()
  })

  it('shows no paused banner after a resume', async () => {
    vi.mocked(projectsApi.get).mockResolvedValue(ok(project('ACTIVE')))
    renderAt('/app/projects/p1')
    await screen.findByTestId('action-banner')
    expect(screen.queryByTestId('status-banner')).toBeNull()
  })

  it('explains a price decision refused because of a pause and reloads', async () => {
    vi.mocked(projectsApi.get)
      .mockResolvedValueOnce(ok(project('ACTIVE')))
      .mockResolvedValue(ok(project('PAUSED')))
    vi.mocked(projectsApi.submitPriceDecision).mockRejectedValue(
      axiosError(400, { code: 'PROJECT_PAUSED', message: 'The project is paused' }),
    )
    renderAt('/app/projects/p1')
    const banner = await screen.findByTestId('action-banner')
    fireEvent.click(
      within(banner).getByRole('button', { name: t('projectDetail.action.confirmPrice') }),
    )
    const dialog = await screen.findByRole('dialog')
    const buttons = within(dialog).getAllByRole('button')
    fireEvent.click(buttons[buttons.length - 1])
    expect(await screen.findByText(t('pause.errorPaused'))).toBeTruthy()
    expect(await screen.findByTestId('status-banner')).toBeTruthy()
  })

  it('labels the project "Paused" in the list', async () => {
    vi.mocked(projectsApi.list).mockResolvedValue(ok([project('PAUSED')]) as never)
    renderAt('/app/projects')
    expect(await screen.findByText(t('projectStatus.PAUSED'))).toBeTruthy()
  })
})

it('labels a paused project on the dashboard (US-124)', () => {
  render(
    <MemoryRouter>
      <OtherProjects t={t} projects={[project('PAUSED')]} />
    </MemoryRouter>,
  )
  expect(screen.getByText(t('projectStatus.PAUSED'))).toBeTruthy()
  cleanup()
})

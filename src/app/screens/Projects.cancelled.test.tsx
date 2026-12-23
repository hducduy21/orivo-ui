import { cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { invoicesApi } from '../../api/invoices'
import { projectsApi } from '../../api/projects'
import type { InvoiceResponse, ProjectDetailResponse } from '../../api/types'
import { makeT } from '../../data/i18n'
import { stubCompact } from '../../test/compact'
import { ScreenPayments } from './Payments'
import { ScreenProjectDetail } from './Projects'

vi.mock('../../api/changeRequests', () => ({
  changeRequestsApi: { list: vi.fn(async () => ({ success: true, message: '', data: [] })) },
}))
vi.mock('../../api/invoices', () => ({ invoicesApi: { list: vi.fn(), stats: vi.fn() } }))
vi.mock('../../api/projects', () => ({
  projectsApi: { get: vi.fn(), references: vi.fn(), contractDocuments: vi.fn() },
}))
vi.mock('../../components/ChatWidgetContext', () => ({
  useChatWidget: () => ({ openProjectChat: vi.fn() }),
}))

const t = makeT('en')
const ok = <T,>(data: T) => ({ success: true, message: '', data })

const project = (statusInfo: ProjectDetailResponse['statusInfo']) =>
  ({
    id: 'p1',
    code: 'ORV-1',
    name: 'Shop',
    status: 'CANCELLED',
    step: 'BUILD',
    type: 'WEBSITE',
    price: 1000,
    paid: 300,
    progress: 40,
    statusInfo,
  }) as ProjectDetailResponse

describe.each([false, true])('cancelled project for the customer, phone %s (US-125)', (phone) => {
  beforeEach(() => {
    vi.resetAllMocks()
    stubCompact(phone)
    vi.mocked(projectsApi.references).mockResolvedValue(ok([]))
    vi.mocked(projectsApi.contractDocuments).mockResolvedValue(ok([]))
    vi.mocked(invoicesApi.list).mockResolvedValue(ok([]))
  })
  afterEach(cleanup)

  async function renderDetail(statusInfo: ProjectDetailResponse['statusInfo']) {
    vi.mocked(projectsApi.get).mockResolvedValue(ok(project(statusInfo)))
    render(
      <MemoryRouter initialEntries={['/app/projects/p1?tab=info']}>
        <Routes>
          <Route path="/app/projects/:id" element={<ScreenProjectDetail t={t} />} />
        </Routes>
      </MemoryRouter>,
    )
    return await screen.findByTestId('status-banner')
  }

  it('shows the reason and date, and nothing to pay or upload', async () => {
    const banner = await renderDetail({
      reason: 'Requested by you',
      changedAt: '2026-12-20T03:00:00Z',
    })
    expect(within(banner).getByText('Requested by you')).toBeTruthy()
    expect(banner.textContent).toContain(t('projectCancel.bannerDate', { date: '20 Dec 2026' }))
    expect(screen.queryByText(t('detail.finalBalance'))).toBeNull()
    const upload = screen.getByRole('button', { name: t('projectDetail.info.upload') })
    expect((upload as HTMLButtonElement).disabled).toBe(true)
  })

  it('has no date for a project cancelled before the reason was recorded', async () => {
    const banner = await renderDetail(null)
    expect(banner.textContent).not.toContain('2026')
  })

  it('labels a cancelled invoice and offers no payment', async () => {
    vi.mocked(invoicesApi.list).mockResolvedValue(
      ok([
        {
          id: 'i1',
          invoiceNumber: 'INV-1',
          projectName: 'Shop',
          projectCode: 'ORV-1',
          kind: 'DEPOSIT',
          amount: 1000,
          status: 'CANCELLED',
          dueAt: '2026-12-30T00:00:00Z',
          createdAt: '2026-12-01T00:00:00Z',
          paidAt: null,
        } as InvoiceResponse,
      ]),
    )
    vi.mocked(invoicesApi.stats).mockResolvedValue(
      ok({ byCurrency: {}, upcomingCount: 0 } as never),
    )
    render(
      <MemoryRouter>
        <ScreenPayments t={t} />
      </MemoryRouter>,
    )
    expect(await screen.findByText(t('pay.statusCancelled'))).toBeTruthy()
    expect(screen.queryByRole('button', { name: /INV-1/ })).toBeNull()
    expect(screen.queryByText(t('payments.dueSoon'))).toBeNull()
  })
})

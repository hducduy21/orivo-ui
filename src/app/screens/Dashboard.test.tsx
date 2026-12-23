import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '../../api/client'
import type { ContractDocument, NotificationResponse, ProjectSummaryResponse } from '../../api/types'
import { makeT } from '../../data/i18n'
import { ScreenDashboard } from './Dashboard'

vi.mock('../../api/client', () => ({ apiClient: { get: vi.fn() } }))
vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({ session: { fullName: 'Ann Lee' } }),
}))

const t = makeT('vi')

function make(over: Partial<ProjectSummaryResponse>): ProjectSummaryResponse {
  return {
    id: 'p1',
    code: 'ORV-1',
    name: 'Shop',
    type: 'WEBSITE',
    step: 'BUILD',
    status: 'ACTIVE',
    progress: 40,
    price: 1000,
    paid: 500,
    currency: 'USD',
    dueDate: '2027-01-01',
    ...over,
  } as ProjectSummaryResponse
}

const usd = make({})
const vnd = make({
  id: 'p2',
  name: 'Blog',
  currency: 'VND',
  price: 2000000,
  paid: 1000000,
  progress: 10,
  step: 'REQUIREMENT_ANALYSIS',
})

const stats = {
  totalPaid: 1200000,
  upcomingAmount: 800000,
  totalInvoices: 3,
  upcomingCount: 1,
  byCurrency: {
    VND: { totalPaid: 1200000, upcomingAmount: 800000 },
    USD: { totalPaid: 2000, upcomingAmount: 500 },
  },
}

function mockApi(
  projects: ProjectSummaryResponse[],
  notifications: NotificationResponse[] = [],
  documents: ContractDocument[] = [],
) {
  vi.mocked(apiClient.get).mockImplementation((url: string) => {
    const ok = (data: unknown) => Promise.resolve({ data: { success: true, message: '', data } })
    if (url === '/api/projects') return ok(projects)
    if (url === '/api/notifications') return ok(notifications)
    if (url === '/api/invoices/stats') return ok(stats)
    if (url.endsWith('/contract-documents')) return ok(documents)
    return Promise.reject({ response: { status: 404, data: { message: `404 ${url}` } } })
  })
}

function requestedUrls(): string[] {
  return vi.mocked(apiClient.get).mock.calls.map((c) => String(c[0]))
}

function renderDashboard() {
  render(
    <MemoryRouter>
      <ScreenDashboard t={t} />
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('ScreenDashboard', () => {
  it('loads only the project and notification lists (no project-detail call, BUG-044)', async () => {
    mockApi([vnd])
    renderDashboard()

    await screen.findByRole('heading', { name: 'Blog' })
    expect(requestedUrls().sort()).toEqual(['/api/invoices/stats', '/api/notifications', '/api/projects'])
  })

  it('shows VND and USD paid totals from the invoice stats, as the Payments page does (BUG-107)', async () => {
    mockApi([usd, vnd])
    renderDashboard()

    await screen.findByText('1.200.000 VND')
    expect(screen.getByText('2.000,00 USD')).toBeTruthy()
    expect(screen.getByText('trên 2.000.000 VND')).toBeTruthy()
    expect(screen.getByText('trên 2.500,00 USD')).toBeTruthy()
  })

  it('lists other projects with a link to each', async () => {
    mockApi([usd, vnd])
    renderDashboard()

    const link = await screen.findByRole('link', { name: /Blog/ })
    expect(link.getAttribute('href')).toBe('/app/projects/p2')
  })

  it('shows the placeholder empty state without projects and makes no detail request', async () => {
    mockApi([])
    renderDashboard()

    await screen.findByText(t('emptyStates.dashboardTitle'))
    expect(screen.getByRole('link', { name: t('emptyStates.createProject') }).getAttribute('href')).toBe('/app/projects/new')
    expect(requestedUrls().filter((u) => u.startsWith('/api/projects/'))).toEqual([])
  })

  it('shows an inline error with retry when the project call fails', async () => {
    vi.mocked(apiClient.get).mockRejectedValue({
      response: { status: 500, data: { message: 'boom' } },
    })
    renderDashboard()

    await screen.findByRole('alert')
    mockApi([usd])
    fireEvent.click(screen.getByRole('button', { name: t('common.retry') }))
    await screen.findByRole('heading', { name: 'Shop' })
  })

  const awaitingSign = make({ step: 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN' })
  const contract: ContractDocument = { type: 'CONTRACT', status: 'AWAITING_CUSTOMER_SIGNATURE' }
  const verifiedAt = '2026-12-01T00:00:00Z'

  it('lists a verified contract as an action linking to the contract', async () => {
    mockApi([awaitingSign], [], [{ ...contract, identityVerifiedAt: verifiedAt }])
    renderDashboard()

    const cta = await screen.findByRole('link', { name: 'Ký hợp đồng' })
    expect(cta.getAttribute('href')).toBe('/app/projects/p1/contract')
    await waitFor(() => expect(screen.queryByText(/vòng lặp/i)).toBeNull())
  })

  it('does not offer to sign before the identity is verified', async () => {
    mockApi([awaitingSign], [], [contract])
    renderDashboard()

    await screen.findByRole('link', { name: t('dashboard.action.confirmSigner.cta') })
    expect(screen.queryByRole('link', { name: 'Ký hợp đồng' })).toBeNull()
  })

  it('lists a verified appendix from the contract documents', async () => {
    mockApi([usd], [], [
      { type: 'APPENDIX', status: 'AWAITING_CUSTOMER_SIGNATURE', changeRequestId: 'c1', code: 'CR-01', identityVerifiedAt: verifiedAt },
    ])
    renderDashboard()

    const cta = await screen.findByRole('link', { name: t('dashboard.action.signAppendix.cta') })
    expect(cta.getAttribute('href')).toBe('/app/projects/p1/change-requests/c1')
    expect(screen.getByText(t('dashboard.action.signAppendix.desc', { code: 'CR-01' }))).toBeTruthy()
  })
})

describe('ScreenDashboard layout (BUG-138)', () => {
  it('keeps the same centred content gutter as Projects and Payments', async () => {
    mockApi([])
    renderDashboard()
    await screen.findByText(t('emptyStates.dashboardTitle'))
    const page = screen.getByTestId('dashboard-page')
    expect(page.className).toContain('max-w-[1280px]')
    expect(page.className).toContain('sm:p-6')
  })
})

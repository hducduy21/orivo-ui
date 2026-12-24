import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { projectsApi } from '../../api/projects'
import { changeRequestsApi } from '../../api/changeRequests'
import { progressApi } from '../../api/progress'
import type { ProjectDetailResponse, ProjectStatus, ProjectStep } from '../../api/types'
import { makeT } from '../../data/i18n'
import { stubCompact } from '../../test/compact'
import { ChatWidgetProvider } from '../../components/ChatWidgetContext'
import { ScreenProjectDetail } from './Projects'

vi.mock('../../api/projects', () => ({
  projectsApi: {
    get: vi.fn(),
    contractDocuments: vi.fn(),
    references: vi.fn(),
    reference: vi.fn(),
  },
}))
vi.mock('../../api/invoices', () => ({ invoicesApi: { list: vi.fn(async () => ({ success: true, data: [] })) } }))
vi.mock('../../api/changeRequests', () => ({ changeRequestsApi: { list: vi.fn(), get: vi.fn() } }))
vi.mock('../../api/progress', () => ({ progressApi: { get: vi.fn() } }))

const t = makeT('vi')
const ok = <T,>(data: T) => ({ success: true, message: '', data })

function project(step: ProjectStep, status: ProjectStatus = 'ACTIVE') {
  return {
    id: 'p1',
    code: 'ORV-1',
    name: 'My project',
    type: 'WEBSITE',
    step,
    status,
    progress: 30,
    price: 1000000,
    paid: 0,
    currency: 'VND',
    budget: null,
    description: 'About it',
    features: [],
    recentActivity: [],
    createdAt: '2026-12-01T00:00:00Z',
  } as unknown as ProjectDetailResponse
}

function show(p: ProjectDetailResponse) {
  vi.mocked(projectsApi.get).mockResolvedValue(ok(p))
  render(
    <MemoryRouter initialEntries={['/app/projects/p1?tab=info']}>
      <ChatWidgetProvider>
        <Routes>
          <Route path="/app/projects/:id" element={<ScreenProjectDetail t={t} />} />
        </Routes>
      </ChatWidgetProvider>
    </MemoryRouter>,
  )
}

/** The banner sits outside (before) the stage card on phones. */
const stageCard = () => screen.getByRole('region', { name: t('dash.currentStage') })

beforeEach(() => {
  stubCompact()
  vi.mocked(projectsApi.contractDocuments).mockResolvedValue(ok([]))
  vi.mocked(projectsApi.references).mockResolvedValue(ok([]))
  vi.mocked(changeRequestsApi.list).mockResolvedValue(ok([]))
  vi.mocked(progressApi.get).mockResolvedValue(ok(null))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

describe('project detail on phones', () => {
  it('shows a change request as its own page, without the project summary and tabs', async () => {
    vi.mocked(projectsApi.get).mockResolvedValue(ok(project('BUILD')))
    vi.mocked(changeRequestsApi.get).mockResolvedValue(
      ok({
        id: 'c1',
        projectId: 'p1',
        code: 'CR-01',
        title: 'Extra page',
        step: 'CONFIRM_PRICE_WAITING_CONFIRMATION',
        status: 'ACTIVE',
        price: 5000000,
        deposit: 1000000,
        currency: 'VND',
        createdAt: '2026-12-01T00:00:00',
        description: 'Why',
        attachments: [],
        projectCode: 'ORV-1',
        projectName: 'My project',
        projectCancelled: false,
      }),
    )
    render(
      <MemoryRouter initialEntries={['/app/projects/p1/change-requests/c1']}>
        <ChatWidgetProvider>
          <Routes>
            <Route path="/app/projects/:projectId/change-requests/:crId" element={<ScreenProjectDetail t={t} />} />
          </Routes>
        </ChatWidgetProvider>
      </MemoryRouter>,
    )
    expect(await screen.findByText('Extra page')).toBeTruthy()
    expect(screen.queryByRole('tablist')).toBeNull()
    expect(screen.queryByTestId('metric-value')).toBeNull()
    expect(screen.getByRole('button', { name: t('cr.actions.withdraw') })).toBeTruthy()
    expect(screen.getByText('Why')).toBeTruthy()
  })

  it('puts the action banner above the stage card and names the current stage', async () => {
    show(project('CONFIRM_PRICE_WAITING_CONFIRMATION'))
    const banner = await screen.findByTestId('action-banner')
    expect(stageCard().contains(banner)).toBe(false)
    expect(banner.compareDocumentPosition(stageCard()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByTestId('stage-name').textContent).toBe(t('stage.confirm'))
  })

  it.each<[ProjectStep, ProjectStatus, string]>([
    ['REQUIREMENT_ANALYSIS', 'ACTIVE', 'action-banner'],
    ['CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN', 'ACTIVE', 'action-banner'],
    ['HANDOVER', 'COMPLETED', 'status-banner'],
    ['BUILD', 'CANCELLED', 'status-banner'],
  ])('renders the panel of %s / %s', async (step, status, panel) => {
    show(project(step, status))
    await screen.findByTestId('metric-value')
    expect(screen.getByText('About it')).toBeTruthy()
    expect(await screen.findByTestId(panel)).toBeTruthy()
  })

  it('shows no action banner when nothing is pending', async () => {
    show(project('BUILD'))
    await screen.findByTestId('metric-value')
    expect(screen.queryByTestId('status-banner')).toBeNull()
  })
})

describe.each([
  ['phone', true],
  ['desktop', false],
])('signing CTA on %s (BUG-150)', (_name, compact) => {
  beforeEach(() => {
    vi.resetAllMocks()
    if (compact) stubCompact()
    vi.mocked(changeRequestsApi.list).mockResolvedValue(ok([]))
    vi.mocked(projectsApi.references).mockResolvedValue(ok([]))
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  async function press(p: ProjectDetailResponse, label: string) {
    vi.mocked(projectsApi.get).mockResolvedValue(ok(p))
    render(
      <MemoryRouter initialEntries={['/app/projects/p1?tab=info']}>
        <ChatWidgetProvider>
          <Routes>
            <Route path="/app/projects/:id" element={<ScreenProjectDetail t={t} />} />
            <Route path="/app/projects/:id/contract" element={<div>sign page</div>} />
            <Route path="/app/projects/:id/change-requests/:crId" element={<div>appendix page</div>} />
          </Routes>
        </ChatWidgetProvider>
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByRole('button', { name: label }))
  }

  it('opens the contract signing page', async () => {
    vi.mocked(projectsApi.contractDocuments).mockResolvedValue(ok([]))
    const verified = { ...project('CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN'), identityVerifiedAt: '2026-12-01T00:00:00Z' }
    await press(verified, t('projectDetail.action.sign'))
    expect(screen.getByText('sign page')).toBeTruthy()
  })

  it('asks for the signer information while the identity is not verified', async () => {
    vi.mocked(projectsApi.contractDocuments).mockResolvedValue(ok([]))
    await press(project('CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN'), t('projectDetail.action.confirmSigner'))
    expect(screen.getByText('sign page')).toBeTruthy()
    expect(screen.queryByRole('button', { name: t('projectDetail.action.sign') })).toBeNull()
  })

  it('opens the change request of the appendix to sign', async () => {
    vi.mocked(projectsApi.contractDocuments).mockResolvedValue(
      ok([{ type: 'APPENDIX', changeRequestId: 'c1', status: 'AWAITING_CUSTOMER_SIGNATURE', identityVerifiedAt: '2026-12-01T00:00:00Z' }]),
    )
    await press(project('BUILD'), t('projectDetail.action.signAppendices'))
    expect(await screen.findByText('appendix page')).toBeTruthy()
  })
})

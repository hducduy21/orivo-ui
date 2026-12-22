import { cleanup, render, screen } from '@testing-library/react'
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

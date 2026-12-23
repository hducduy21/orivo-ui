import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { invoicesApi } from '../../api/invoices'
import { projectsApi } from '../../api/projects'
import type { ProjectDetailResponse } from '../../api/types'
import { makeT } from '../../data/i18n'
import { ScreenProjectDetail } from './Projects'

vi.mock('../../api/changeRequests', () => ({
  changeRequestsApi: { list: vi.fn(async () => ({ success: true, message: '', data: [] })) },
}))
vi.mock('../../api/invoices', () => ({ invoicesApi: { list: vi.fn() } }))
vi.mock('../../api/projects', () => ({
  projectsApi: {
    get: vi.fn(),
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

const project = (pointRate: number) =>
  ({
    id: 'p1',
    code: 'ORV-1',
    name: 'Shop',
    status: 'ACTIVE',
    step: 'CONFIRM_PRICE_WAITING_CONFIRMATION',
    type: 'WEBSITE',
    contractType: 'CONTINUOUS',
    currency: 'USD',
    price: null,
    pointRate,
    paid: 0,
    progress: 0,
    developmentDays: null,
  }) as ProjectDetailResponse

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/app/projects/p1']}>
      <Routes>
        <Route path="/app/projects/:id" element={<ScreenProjectDetail t={t} />} />
      </Routes>
    </MemoryRouter>,
  )
}

async function confirm() {
  fireEvent.click(
    await screen.findByRole('button', { name: t('projectDetail.action.confirmPrice') }),
  )
  expect(screen.getByRole('dialog').textContent).toContain('2,00 USD')
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: t('detail.confirmPrice') }),
  )
}

describe('continuous project detail (US-137)', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(projectsApi.get).mockResolvedValue(ok(project(2)))
    vi.mocked(projectsApi.references).mockResolvedValue(ok([]))
    vi.mocked(projectsApi.contractDocuments).mockResolvedValue(ok([]))
    vi.mocked(invoicesApi.list).mockResolvedValue(ok([]))
  })
  afterEach(cleanup)

  it('shows the rate and billing rule without price, days or deposit', async () => {
    renderPage()
    const banner = await screen.findByTestId('action-banner')
    expect(banner.textContent).toContain(t('continuous.banner.title', { rate: '2,00 USD' }))
    expect(banner.textContent).toContain(t('continuous.billingRule'))
    expect(screen.queryByTestId('metric-days')).toBeNull()
    expect(screen.queryByTestId('metric-value')).toBeNull()
    expect(screen.queryByText(t('detail.deposit'))).toBeNull()
  })

  it('confirms with the rate shown', async () => {
    vi.mocked(projectsApi.submitPriceDecision).mockResolvedValue(ok(project(2)))
    renderPage()
    await confirm()
    await waitFor(() =>
      expect(projectsApi.submitPriceDecision).toHaveBeenCalledWith('p1', 'CONFIRMED', 2),
    )
  })

  it('reloads with the new rate on 409 POINT_RATE_CHANGED', async () => {
    vi.mocked(projectsApi.submitPriceDecision).mockRejectedValue({
      isAxiosError: true,
      response: {
        status: 409,
        data: { code: 'POINT_RATE_CHANGED', data: { pointRate: 3, currency: 'USD' } },
      },
    })
    renderPage()
    await screen.findByTestId('action-banner')
    vi.mocked(projectsApi.get).mockResolvedValue(ok(project(3)))
    await confirm()
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toBe(
      t('continuous.errors.POINT_RATE_CHANGED', { rate: '3,00 USD' }),
    )
    await waitFor(() =>
      expect(screen.getByTestId('action-banner').textContent).toContain('3,00 USD'),
    )
  })
})

describe('continuous project in build (US-141)', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(projectsApi.get).mockResolvedValue(
      ok({ ...project(2), step: 'BUILD', progress: 60 } as ProjectDetailResponse),
    )
    vi.mocked(projectsApi.references).mockResolvedValue(ok([]))
    vi.mocked(projectsApi.contractDocuments).mockResolvedValue(ok([]))
    vi.mocked(invoicesApi.list).mockResolvedValue(ok([]))
  })
  afterEach(cleanup)

  it('shows "In development" without percent, handover, final balance or CRs', async () => {
    renderPage()
    const stage = await screen.findByRole('region', { name: t('dash.currentStage') })
    expect(within(stage).getByTestId('stage-name').textContent).toBe(t('continuous.inDevelopment'))
    expect(stage.textContent).not.toContain('%')
    expect(stage.textContent).not.toContain(t('stage.handover'))
    expect(screen.queryByText(t('detail.finalBalance'))).toBeNull()
    expect(
      screen.queryByRole('tab', { name: new RegExp(t('projectDetail.tabs.change-requests')) }),
    ).toBeNull()
    expect(screen.queryByText(t('projectDetail.newCr'))).toBeNull()
  })
})

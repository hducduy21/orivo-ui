import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { adminApi } from '../../../api/admin'
import { projectsApi } from '../../../api/projects'
import type { ProjectDetailResponse } from '../../../api/types'
import { makeT } from '../../../data/i18n'
import { formatMoney } from '../../../data/money'
import { ScreenAdminProjectDetail } from './ProjectDetail'

vi.mock('../../../api/changeRequests', () => ({
  changeRequestsApi: { list: vi.fn(async () => ({ success: true, message: '', data: [] })) },
}))
vi.mock('../../../api/admin', () => ({
  adminApi: {
    updateProject: vi.fn(),
    advanceStage: vi.fn(),
    issueBalanceInvoice: vi.fn(),
    invoices: vi.fn(async () => ({ success: true, message: '', data: [] })),
  },
}))
vi.mock('../../../api/progress', () => ({
  progressApi: { get: vi.fn(async () => ({ success: true, message: '', data: null })) },
}))
vi.mock('../../../api/projects', () => ({ projectsApi: { get: vi.fn(), activity: vi.fn() } }))

const t = makeT('en')
const base = {
  id: 'p1',
  name: 'Shop',
  type: 'WEBSITE',
  description: 'd',
  step: 'BUILD',
  status: 'ACTIVE',
  currency: 'USD',
  price: 1000,
  paid: 500,
  createdAt: '2026-01-01T00:00:00Z',
  projectBalance: { amount: 500, issued: false },
} as ProjectDetailResponse

function show(over: Partial<ProjectDetailResponse> = {}) {
  vi.mocked(projectsApi.get).mockResolvedValue({
    success: true,
    message: '',
    data: { ...base, ...over },
  })
  render(
    <MemoryRouter initialEntries={['/admin/projects/p1?tab=info']}>
      <Routes>
        <Route path="/admin/projects/:id" element={<ScreenAdminProjectDetail t={t} />} />
      </Routes>
    </MemoryRouter>,
  )
}

const advanceButton = () =>
  screen.findByRole('button', { name: new RegExp(t('admin.projects.advanceStage')) })

describe('ScreenAdminProjectDetail lifecycle', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(projectsApi.activity).mockResolvedValue({ success: true, message: '', data: [] })
    vi.mocked(adminApi.invoices).mockResolvedValue({ success: true, message: '', data: [] })
  })
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('states the balance amount and due days before moving to handover', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    show()
    fireEvent.click(await advanceButton())
    expect(confirm.mock.calls[0][0]).toContain(
      t('lifecycle.handoverInvoice', { amount: formatMoney(500, 'USD'), days: 3 }),
    )
    expect(adminApi.advanceStage).not.toHaveBeenCalled()
  })

  it.each([null, 0, -10])('has no invoice line when the amount is %s', async (amount) => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    show({ projectBalance: { amount, issued: false } })
    fireEvent.click(await advanceButton())
    expect(confirm).toHaveBeenCalledWith(t('admin.projects.advanceStageConfirm', { name: 'Shop' }))
  })

  it.each([
    'INVALID_STEP',
    'BALANCE_INVOICE_EXISTS',
    'PROJECT_PRICE_MISSING',
    'NO_BALANCE_DUE',
    'PROJECT_NOT_ACTIVE',
  ])('shows the localized error %s and reloads', async (code) => {
    vi.mocked(adminApi.issueBalanceInvoice).mockRejectedValue({
      isAxiosError: true,
      response: { status: 400, data: { success: false, message: 'raw', code } },
    })
    show({ step: 'HANDOVER' })
    fireEvent.click(await screen.findByRole('button', { name: t('lifecycle.issue') }))
    fireEvent.click(screen.getAllByRole('button', { name: t('lifecycle.issue') })[1])
    expect(await screen.findByText(t(`lifecycle.errors.${code}`))).toBeTruthy()
    await waitFor(() => expect(projectsApi.get).toHaveBeenCalledTimes(2))
  })

  it('reloads after issuing the balance invoice', async () => {
    vi.mocked(adminApi.issueBalanceInvoice).mockResolvedValue({
      success: true,
      message: '',
      data: base,
    })
    show({ step: 'HANDOVER' })
    fireEvent.click(await screen.findByRole('button', { name: t('lifecycle.issue') }))
    fireEvent.click(screen.getAllByRole('button', { name: t('lifecycle.issue') })[1])
    await waitFor(() => expect(projectsApi.get).toHaveBeenCalledTimes(2))
    expect(adminApi.issueBalanceInvoice).toHaveBeenCalledWith('p1')
  })
})

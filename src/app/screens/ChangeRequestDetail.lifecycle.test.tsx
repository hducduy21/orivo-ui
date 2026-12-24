import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { changeRequestsApi } from '../../api/changeRequests'
import { invoicesApi } from '../../api/invoices'
import type {
  ChangeRequestDetail,
  ChangeRequestInvoice,
  InvoiceResponse,
  ProjectStep,
} from '../../api/types'
import { makeT } from '../../data/i18n'
import { ScreenChangeRequestDetail } from './ChangeRequestDetail'

vi.mock('../../api/changeRequests', () => ({
  changeRequestsApi: { get: vi.fn(), advance: vi.fn(), complete: vi.fn(), cancel: vi.fn() },
}))
vi.mock('../../api/invoices', () => ({ invoicesApi: { list: vi.fn() } }))
vi.mock('../../components/PayOsModal', () => ({
  PayOsModal: ({ invoiceId }: { invoiceId: string }) => <div>payos {invoiceId}</div>,
}))

const t = makeT('en')
const cr: ChangeRequestDetail = {
  id: 'c1',
  projectId: 'p1',
  projectCode: 'PRJ-1',
  projectName: 'Shop',
  code: 'CR-01',
  title: 'Export to Excel',
  description: 'd',
  step: 'BUILD',
  status: 'ACTIVE',
  currency: 'VND',
  price: 25000000,
  deposit: 5000000,
  createdAt: '2026-12-10T08:00:00Z',
  projectCancelled: false,
  attachments: [],
}
const balance: ChangeRequestInvoice = {
  id: 'i2',
  invoiceNumber: 'INV-2026-0009',
  amount: 20000000,
  status: 'PENDING',
  dueAt: '2026-12-30T00:00:00Z',
  paymentMethod: null,
}
const ok = (data: Partial<ChangeRequestDetail> = {}) => ({
  success: true,
  message: '',
  data: { ...cr, ...data },
})
const load = (data: Partial<ChangeRequestDetail> = {}) =>
  vi.mocked(changeRequestsApi.get).mockResolvedValue(ok(data))

async function renderAs(area: 'app' | 'admin') {
  render(
    <MemoryRouter initialEntries={[`/${area}/projects/p1/change-requests/c1`]}>
      <Routes>
        <Route
          path={`/${area}/projects/:projectId/change-requests/:crId`}
          element={<ScreenChangeRequestDetail t={t} area={area} />}
        />
      </Routes>
    </MemoryRouter>,
  )
  await screen.findAllByRole('heading', { level: 2 })
}
const button = (key: string) => screen.queryByRole('button', { name: t(key) })
const click = (key: string) => fireEvent.click(screen.getByRole('button', { name: t(key) }))
const dialog = () => within(screen.getByRole('dialog'))

beforeEach(() => vi.resetAllMocks())
afterEach(cleanup)

describe('CR lifecycle (US-65)', () => {
  it.each<[ProjectStep, boolean, boolean, boolean]>([
    ['CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN', false, false, false],
    ['BUILD', true, false, true],
    ['HANDOVER', false, true, true],
  ])('offers the admin moves of step %s', async (step, advance, complete, cancel) => {
    load({ step })
    await renderAs('admin')
    expect(!!button('cr.lifecycle.advance')).toBe(advance)
    expect(!!button('cr.lifecycle.complete')).toBe(complete)
    expect(!!button('cr.lifecycle.cancel')).toBe(cancel)
  })

  it('gives the owner none of them', async () => {
    load()
    await renderAs('app')
    expect(button('cr.lifecycle.advance')).toBeNull()
    expect(button('cr.lifecycle.cancel')).toBeNull()
  })

  it('moves to handover after confirmation', async () => {
    load()
    vi.mocked(changeRequestsApi.advance).mockResolvedValue(ok({ step: 'HANDOVER' }))
    await renderAs('admin')
    click('cr.lifecycle.advance')
    expect(changeRequestsApi.advance).not.toHaveBeenCalled()
    fireEvent.click(dialog().getByRole('button', { name: t('cr.lifecycle.advance') }))
    await waitFor(() => expect(button('cr.lifecycle.complete')).toBeTruthy())
    expect(changeRequestsApi.advance).toHaveBeenCalledWith('c1')
  })

  it('states the balance before completing, then shows its invoice', async () => {
    load({ step: 'HANDOVER' })
    vi.mocked(changeRequestsApi.complete).mockResolvedValue(
      ok({
        step: 'HANDOVER',
        status: 'COMPLETED',
        completedAt: '2026-12-15T03:00:00Z',
        orivoSignedAt: '2026-12-11T03:00:00Z',
        balanceInvoice: balance,
      }),
    )
    await renderAs('admin')
    click('cr.lifecycle.complete')
    expect(dialog().getByText(/20\.000\.000 VND/)).toBeTruthy()
    fireEvent.click(dialog().getByRole('button', { name: t('cr.lifecycle.complete') }))
    const card = await screen.findByRole('region', { name: t('cr.invoices.balance') })
    expect(card.textContent).toContain('INV-2026-0009')
    expect(within(card).getByRole('button', { name: t('invoicePaid.action') })).toBeTruthy()
    expect(screen.getByText(t('cr.detail.completed', { date: '15 Dec 2026' }))).toBeTruthy()
    expect(button('cr.lifecycle.cancel')).toBeNull()
  })

  it('says when completing creates no invoice', async () => {
    load({ step: 'HANDOVER', deposit: 25000000 })
    await renderAs('admin')
    click('cr.lifecycle.complete')
    expect(dialog().getByText(t('cr.lifecycle.completeNoInvoice'))).toBeTruthy()
  })

  it('requires a reason to cancel', async () => {
    load()
    vi.mocked(changeRequestsApi.cancel).mockResolvedValue(
      ok({ status: 'CANCELLED', cancelReason: 'No longer needed' }),
    )
    await renderAs('admin')
    click('cr.lifecycle.cancel')
    const submit = () =>
      fireEvent.click(dialog().getByRole('button', { name: t('cr.lifecycle.cancel') }))
    submit()
    expect(dialog().getByRole('alert').textContent).toBe(t('cr.actions.reasonRequired'))
    expect(changeRequestsApi.cancel).not.toHaveBeenCalled()
    fireEvent.change(dialog().getByRole('textbox'), { target: { value: ' No longer needed ' } })
    submit()
    expect(await screen.findByText('No longer needed')).toBeTruthy()
    expect(changeRequestsApi.cancel).toHaveBeenCalledWith('c1', 'No longer needed')
  })

  it('reloads after an invalid transition', async () => {
    load()
    vi.mocked(changeRequestsApi.advance).mockRejectedValue({
      isAxiosError: true,
      response: { status: 400, data: { code: 'INVALID_STEP' } },
    })
    await renderAs('admin')
    click('cr.lifecycle.advance')
    fireEvent.click(dialog().getByRole('button', { name: t('cr.lifecycle.advance') }))
    expect(await screen.findByText(t('cr.actions.errors.INVALID_STEP'))).toBeTruthy()
    await waitFor(() => expect(changeRequestsApi.get).toHaveBeenCalledTimes(2))
  })

  it('lets the owner pay the balance, and shows how a paid one was paid', async () => {
    const signed = { orivoSignedAt: '2026-12-11T03:00:00Z' }
    load({
      ...signed,
      status: 'COMPLETED',
      balanceInvoice: balance,
      depositInvoice: { ...balance, id: 'i1', status: 'PAID', paymentMethod: 'MANUAL' },
    })
    vi.mocked(invoicesApi.list).mockResolvedValue({
      success: true,
      message: '',
      data: [
        { id: 'i2', status: 'PENDING', settlement: { method: 'PAYOS_QR' } } as InvoiceResponse,
      ],
    })
    await renderAs('app')
    const deposit = screen.getByRole('region', { name: t('cr.invoices.deposit') })
    expect(deposit.textContent).toContain(t('invoicePaid.manual'))
    expect(within(deposit).queryByRole('button')).toBeNull()
    const card = screen.getByRole('region', { name: t('cr.invoices.balance') })
    expect(within(card).queryByRole('button', { name: t('invoicePaid.action') })).toBeNull()
    fireEvent.click(await within(card).findByRole('button', { name: t('pay.payBtn') }))
    expect(screen.getByText('payos i2')).toBeTruthy()
  })
})

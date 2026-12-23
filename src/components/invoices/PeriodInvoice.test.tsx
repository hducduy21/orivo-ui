import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { adminApi } from '../../api/admin'
import type { InvoiceResponse } from '../../api/types'
import { makeT } from '../../data/i18n'
import { formatMoney } from '../../data/money'
import { BillingSummary } from './BillingSummary'
import { PeriodInvoiceButton } from './PeriodInvoiceButton'
import { PeriodInvoiceDetails } from './PeriodInvoiceDetails'
import { VoidInvoiceButton } from './VoidInvoiceButton'

vi.mock('../../api/admin', () => ({
  adminApi: { createPeriodInvoice: vi.fn(), voidInvoice: vi.fn() },
}))

const t = makeT('en')
const invoice: InvoiceResponse = {
  id: 'i1',
  invoiceNumber: 'INV-2026-0012',
  projectName: 'Shop',
  projectCode: 'ORV-1',
  kind: 'PERIOD',
  amount: 80,
  currency: 'USD',
  status: 'PENDING',
  paymentMethod: null,
  paidAt: null,
  dueAt: null,
  createdAt: '2026-12-16T00:00:00Z',
  period: { start: '2026-12-01', end: '2026-12-15', storyPoints: 40, pointRate: 2, note: null },
}
const ok = (data: InvoiceResponse) => ({ success: true, message: '', data })
const refusal = (status: number, code: string, data: unknown = null) => ({
  isAxiosError: true,
  response: { status, data: { code, data } },
})

const onCreated = vi.fn()
const openForm = () => {
  render(
    <PeriodInvoiceButton projectId="p1" pointRate={2} currency="USD" onCreated={onCreated} t={t} />,
  )
  fireEvent.click(screen.getByRole('button', { name: t('period.create.button') }))
}
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(new RegExp(label.replace(/[()]/g, '\\$&'))), {
    target: { value },
  })
const fill = () => {
  type(t('period.create.start'), '2026-12-01')
  type(t('period.create.end'), '2026-12-15')
  type(t('period.create.points'), '40')
}
const submit = () => fireEvent.submit(screen.getByRole('dialog').querySelector('form')!)
const sent = (call: number) => vi.mocked(adminApi.createPeriodInvoice).mock.calls[call][1]

beforeEach(() => vi.resetAllMocks())
afterEach(cleanup)

describe('period invoice form', () => {
  it('validates before sending and reminds about clause 5.4', () => {
    openForm()
    expect(screen.getByText(t('period.create.noteHint'))).toBeTruthy()
    type(t('period.create.points'), '1.5')
    submit()
    expect(screen.getByText(t('period.create.errors.startRequired'))).toBeTruthy()
    expect(screen.getByText(t('period.create.errors.points'))).toBeTruthy()
    expect(adminApi.createPeriodInvoice).not.toHaveBeenCalled()
  })

  it('previews the amount and shows the returned invoice', async () => {
    vi.mocked(adminApi.createPeriodInvoice).mockResolvedValue(ok(invoice))
    openForm()
    fill()
    screen.getByRole('button', {
      name: t('period.create.submitAmount', { amount: formatMoney(80, 'USD') }),
    })
    submit()
    await screen.findByText(t('period.create.created', { invoice: invoice.invoiceNumber }))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(sent(0)).toMatchObject({ storyPoints: 40, note: null, acceptOverlap: false })
    expect(onCreated).toHaveBeenCalledOnce()
  })

  it('keeps the request id on retry and says when the first invoice was returned', async () => {
    vi.mocked(adminApi.createPeriodInvoice)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(ok(invoice))
    openForm()
    fill()
    submit()
    await screen.findByText(t('period.create.errors.generic'))
    type(t('period.create.points'), '50')
    submit()
    await screen.findByText(t('period.create.differs', { invoice: invoice.invoiceNumber }))
    expect(sent(1).requestId).toBe(sent(0).requestId)
  })

  it('uses a new request id for each opened form', async () => {
    vi.mocked(adminApi.createPeriodInvoice).mockResolvedValue(ok(invoice))
    openForm()
    for (let i = 0; i < 2; i++) {
      if (i) fireEvent.click(screen.getByRole('button', { name: t('period.create.button') }))
      fill()
      submit()
      fireEvent.click(await screen.findByRole('button', { name: t('period.create.close') }))
    }
    expect(sent(1).requestId).not.toBe(sent(0).requestId)
  })

  it('asks to confirm an overlap, and again after the period changes', async () => {
    vi.mocked(adminApi.createPeriodInvoice)
      .mockRejectedValueOnce(
        refusal(409, 'PERIOD_OVERLAP', {
          invoices: [
            { invoiceNumber: 'INV-9', periodStart: '2026-12-01', periodEnd: '2026-12-05' },
          ],
        }),
      )
      .mockResolvedValue(ok(invoice))
    openForm()
    fill()
    submit()
    await screen.findByRole('button', { name: t('period.create.anyway') })
    expect(screen.getByText(/INV-9/)).toBeTruthy()
    type(t('period.create.end'), '2026-12-16')
    expect(screen.queryByRole('button', { name: t('period.create.anyway') })).toBeNull()
    type(t('period.create.end'), '2026-12-15')
    submit()
    await waitFor(() => expect(adminApi.createPeriodInvoice).toHaveBeenCalledTimes(2))
    expect(sent(1).acceptOverlap).toBe(false)
  })

  it('sends acceptOverlap after the warning', async () => {
    vi.mocked(adminApi.createPeriodInvoice)
      .mockRejectedValueOnce(refusal(409, 'PERIOD_OVERLAP', { invoices: [] }))
      .mockResolvedValue(ok(invoice))
    openForm()
    fill()
    submit()
    fireEvent.click(await screen.findByRole('button', { name: t('period.create.anyway') }))
    await waitFor(() => expect(adminApi.createPeriodInvoice).toHaveBeenCalledTimes(2))
    expect(sent(1)).toMatchObject({ acceptOverlap: true, requestId: sent(0).requestId })
  })

  it('localizes a refusal', async () => {
    vi.mocked(adminApi.createPeriodInvoice).mockRejectedValue(refusal(409, 'PROJECT_PAUSED'))
    openForm()
    fill()
    submit()
    await screen.findByText(t('period.create.errors.PROJECT_PAUSED'))
  })
})

describe('VoidInvoiceButton', () => {
  const onChanged = vi.fn()
  const openVoid = () => {
    render(<VoidInvoiceButton invoice={invoice} onChanged={onChanged} t={t} />)
    fireEvent.click(
      screen.getByRole('button', { name: `${t('period.void.button')} ${invoice.invoiceNumber}` }),
    )
  }
  const confirm = () =>
    fireEvent.click(screen.getByRole('button', { name: t('period.void.submit') }))

  it('is offered only for an unpaid period invoice', () => {
    for (const other of [
      { kind: 'DEPOSIT' as const },
      { status: 'PAID' as const },
      { status: 'CANCELLED' as const },
      { status: 'AWAITING_CONFIRMATION' as const },
    ]) {
      render(<VoidInvoiceButton invoice={{ ...invoice, ...other }} onChanged={onChanged} t={t} />)
    }
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('needs a reason and sends it trimmed', async () => {
    vi.mocked(adminApi.voidInvoice).mockResolvedValue(ok(invoice))
    openVoid()
    confirm()
    expect(screen.getByText(t('period.void.reasonRequired'))).toBeTruthy()
    type(t('period.void.reason'), ' Wrong points ')
    confirm()
    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce())
    expect(adminApi.voidInvoice).toHaveBeenCalledWith('i1', 'Wrong points')
  })

  it('explains a final refusal and reloads on close', async () => {
    vi.mocked(adminApi.voidInvoice).mockRejectedValue(
      refusal(409, 'TRANSFER_AWAITING_CONFIRMATION'),
    )
    openVoid()
    type(t('period.void.reason'), 'x')
    confirm()
    await screen.findByText(t('period.void.errors.TRANSFER_AWAITING_CONFIRMATION'))
    fireEvent.click(screen.getByRole('button', { name: t('period.void.close') }))
    expect(onChanged).toHaveBeenCalledOnce()
  })
})

describe('period invoice views', () => {
  it('shows period, points, rate, note and void reason', () => {
    render(
      <PeriodInvoiceDetails
        invoice={{
          ...invoice,
          period: { ...invoice.period!, note: 'Login screen' },
          cancelReason: 'Wrong points',
        }}
        t={t}
      />,
    )
    expect(screen.getByText(/40 points/)).toBeTruthy()
    expect(screen.getByText('Login screen')).toBeTruthy()
    expect(screen.getByText(/Wrong points/)).toBeTruthy()
  })

  it('summarizes billing, or says there is none yet', () => {
    const billing = {
      invoiceCount: 2,
      pointsBilled: 60,
      billedAmount: 120,
      paidAmount: 80,
      outstandingAmount: 40,
    }
    const { rerender } = render(<BillingSummary billing={billing} currency="USD" t={t} />)
    expect(screen.getByText(formatMoney(120, 'USD'))).toBeTruthy()
    expect(screen.getByText(formatMoney(40, 'USD'))).toBeTruthy()
    rerender(<BillingSummary billing={{ ...billing, invoiceCount: 0 }} currency="USD" t={t} />)
    expect(screen.getByText(t('period.billing.empty'))).toBeTruthy()
  })
})

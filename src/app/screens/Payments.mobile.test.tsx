import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { invoicesApi } from '../../api/invoices'
import type { InvoiceResponse } from '../../api/types'
import { makeT } from '../../data/i18n'
import { stubCompact } from '../../test/compact'
import { ScreenPayments } from './Payments'

vi.mock('../../api/invoices', () => ({
  invoicesApi: { list: vi.fn(), stats: vi.fn(), payos: vi.fn() },
}))

const t = makeT('vi')
const ok = <T,>(data: T) => ({ success: true, message: '', data })
const invoice = (id: string, currency: string) =>
  ({
    id,
    invoiceNumber: `INV-${id}`,
    projectName: `Project ${id}`,
    projectCode: 'C',
    kind: 'DEPOSIT',
    amount: 500000,
    currency,
    status: 'PENDING',
    dueAt: '2027-01-02T00:00:00',
    createdAt: '2026-12-01T00:00:00',
    paidAt: null,
    paymentMethod: null,
    settlement:
      currency === 'VND'
        ? { method: 'PAYOS_QR', currency: 'VND', amount: 500000, exchangeRate: null, fixed: false }
        : null,
  }) as InvoiceResponse

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

describe('payments on phones', () => {
  it('lists history as rows, offers Pay for VND only and opens the QR sheet with the project', async () => {
    stubCompact()
    vi.mocked(invoicesApi.list).mockResolvedValue(ok([invoice('1', 'VND'), invoice('2', 'USD')]))
    vi.mocked(invoicesApi.stats).mockResolvedValue(
      ok({ totalPaid: 0, upcomingAmount: 0, byCurrency: {}, totalInvoices: 2, upcomingCount: 2 }),
    )
    vi.mocked(invoicesApi.payos).mockReturnValue(new Promise(() => {}))
    render(
      <MemoryRouter>
        <ScreenPayments t={t} />
      </MemoryRouter>,
    )
    const history = await screen.findByRole('list', { name: t('payments.history') })
    expect(screen.queryByRole('table')).toBeNull()
    expect(within(history).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      `${t('pay.payBtn')} INV-1`,
    ])
    fireEvent.click(screen.getByRole('button', { name: `${t('pay.payNow')} INV-1` }))
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(invoicesApi.payos).toHaveBeenCalledWith('1')
  })
})

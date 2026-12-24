import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { invoicesApi } from '../../api/invoices'
import type { InvoiceResponse, InvoiceStatsResponse } from '../../api/types'
import { makeT } from '../../data/i18n'
import { ScreenPayments } from './Payments'

vi.mock('../../api/invoices', () => ({
  invoicesApi: { list: vi.fn(), stats: vi.fn(), payos: vi.fn() },
}))

const t = makeT('en')
const invoice = (currency: string) =>
  ({
    id: currency,
    invoiceNumber: `INV-${currency}`,
    projectName: 'Shop',
    kind: 'DEPOSIT',
    amount: 2000,
    currency,
    status: 'PENDING',
    createdAt: '2026-01-01T00:00:00Z',
    settlement:
      currency === 'VND'
        ? { method: 'PAYOS_QR', currency: 'VND', amount: 2000, exchangeRate: null, fixed: false }
        : null,
  }) as InvoiceResponse

async function show(currency: string) {
  vi.mocked(invoicesApi.list).mockResolvedValue({
    success: true,
    message: '',
    data: [invoice(currency)],
  })
  vi.mocked(invoicesApi.stats).mockResolvedValue({ success: false, message: '', data: null })
  render(<MemoryRouter><ScreenPayments t={t} /></MemoryRouter>)
  await screen.findByText(`INV-${currency}`)
}

afterEach(cleanup)

describe('ScreenPayments PayOS action', () => {
  it('offers PayOS for a VND invoice', async () => {
    await show('VND')
    expect(screen.getAllByRole('button', { name: /INV-VND/ })).toHaveLength(2)
  })

  it('hides PayOS when the server quotes no PayOS payment (GLOBAL)', async () => {
    await show('USD')
    expect(screen.queryByRole('button', { name: /INV-USD/ })).toBeNull()
    expect(screen.getAllByText('2.000,00 USD')).toHaveLength(2)
  })
})

describe('ScreenPayments converted USD invoice (US-131)', () => {
  const usd = {
    ...invoice('USD'),
    settlement: {
      method: 'PAYOS_QR' as const,
      currency: 'VND',
      amount: 52000000,
      exchangeRate: 26000,
      fixed: false,
    },
  }

  async function open() {
    vi.mocked(invoicesApi.list).mockResolvedValue({ success: true, message: '', data: [usd] })
    vi.mocked(invoicesApi.stats).mockResolvedValue({ success: false, message: '', data: null })
    render(<MemoryRouter><ScreenPayments t={t} /></MemoryRouter>)
    fireEvent.click(await screen.findByRole('button', { name: `${t('pay.payNow')} INV-USD` }))
  }

  it('shows amount, rate and VND before creating the link', async () => {
    vi.mocked(invoicesApi.payos).mockClear()
    vi.mocked(invoicesApi.payos).mockReturnValue(new Promise(() => {}))
    await open()
    const dialog = screen.getByRole('dialog')
    expect(dialog.textContent).toContain('2.000,00 USD')
    expect(dialog.textContent).toContain('1 USD = 26.000 VND')
    expect(dialog.textContent).toContain('52.000.000 VND')
    expect(invoicesApi.payos).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: t('pay.convert_continue') }))
    expect(invoicesApi.payos).toHaveBeenCalledWith('USD')
  })

  it('explains a refused amount without offering a retry', async () => {
    vi.mocked(invoicesApi.payos).mockRejectedValue({
      isAxiosError: true,
      response: { status: 400, data: { code: 'PAYMENT_AMOUNT_OUT_OF_RANGE', message: 'x' } },
    })
    await open()
    fireEvent.click(screen.getByRole('button', { name: t('pay.convert_continue') }))
    expect((await within(screen.getByRole('dialog')).findByRole('alert')).textContent).toBe(
      t('pay.errors.PAYMENT_AMOUNT_OUT_OF_RANGE'),
    )
    expect(screen.queryByRole('button', { name: t('pay.payos_tryAgain') })).toBeNull()
  })
})

describe('ScreenPayments CR invoices (US-30)', () => {
  it('shows the CR code on a Change Request deposit', async () => {
    vi.mocked(invoicesApi.list).mockResolvedValue({
      success: true,
      message: '',
      data: [{ ...invoice('VND'), changeRequestCode: 'CR-01' }],
    })
    vi.mocked(invoicesApi.stats).mockResolvedValue({ success: false, message: '', data: null })
    render(<MemoryRouter><ScreenPayments t={t} /></MemoryRouter>)
    // Invoice table row and due-soon row.
    expect(
      await screen.findAllByText(new RegExp(`${t('pay.typeCrDeposit')} · CR-01`)),
    ).toHaveLength(2)
  })
})

describe('ScreenPayments totals per currency', () => {
  async function showStats(byCurrency: InvoiceStatsResponse['byCurrency'], currencies: string[]) {
    vi.mocked(invoicesApi.list).mockResolvedValue({
      success: true,
      message: '',
      data: currencies.map((c, i) => ({ ...invoice(c), id: `${i}`, invoiceNumber: `N${i}` })),
    })
    vi.mocked(invoicesApi.stats).mockResolvedValue({
      success: true,
      message: '',
      data: {
        totalPaid: 999,
        upcomingAmount: 999,
        byCurrency,
        totalInvoices: currencies.length,
        upcomingCount: currencies.length,
      },
    })
    render(<MemoryRouter><ScreenPayments t={t} /></MemoryRouter>)
    await screen.findByText(t('payments.paid'))
    // The stat card lists are the first two lists: outstanding, paid (due soon is a third).
    return screen
      .queryAllByRole('list')
      .slice(0, 2)
      .map((list) => Array.from(list.children, (li) => li.textContent))
  }

  it('shows outstanding and paid per currency, VND first', async () => {
    const lists = await showStats(
      {
        USD: { totalPaid: 10, upcomingAmount: 0 },
        VND: { totalPaid: 300, upcomingAmount: 300 },
      },
      ['VND', 'USD'],
    )
    expect(lists).toEqual([
      ['300 VND', '0,00 USD'],
      ['300 VND', '10,00 USD'],
    ])
  })

  it('uses the singular for one unpaid invoice (BUG-160)', async () => {
    await showStats({ VND: { totalPaid: 0, upcomingAmount: 1 } }, ['VND'])
    expect(screen.getByText('1 unpaid invoice')).toBeTruthy()
  })

  it('shows zero totals when there is no data', async () => {
    expect(await showStats({}, [])).toEqual([['0 VND'], ['0 VND']])
    expect(screen.getByText(t('emptyStates.paymentsTitle'))).toBeTruthy()
  })

  it('has no export, PDF or average controls (G9)', async () => {
    await showStats({ VND: { totalPaid: 1, upcomingAmount: 1 } }, ['VND'])
    expect(screen.queryByText(t('pay.exportCsv'))).toBeNull()
    expect(screen.queryByText(t('pay.stat_avg_inv'))).toBeNull()
    expect(screen.queryByText('PDF')).toBeNull()
  })

  it('shows an error instead of zero totals when stats fail', async () => {
    await show('VND')
    expect(screen.getByRole('alert')).toBeTruthy()
    expect(screen.queryByText(t('payments.paid'))).toBeNull()
  })
})

describe('ScreenPayments due soon (US-82)', () => {
  it('lists unpaid invoices by due date', async () => {
    vi.mocked(invoicesApi.list).mockResolvedValue({
      success: true,
      message: '',
      data: [
        {
          ...invoice('VND'),
          id: 'b',
          invoiceNumber: 'LATE',
          projectName: 'Later',
          dueAt: '2026-03-01',
        },
        {
          ...invoice('VND'),
          id: 'a',
          invoiceNumber: 'SOON',
          projectName: 'Sooner',
          dueAt: '2026-02-01',
        },
        { ...invoice('VND'), id: 'c', invoiceNumber: 'DONE', projectName: 'Done', status: 'PAID' },
      ],
    })
    vi.mocked(invoicesApi.stats).mockResolvedValue({ success: false, message: '', data: null })
    render(<MemoryRouter><ScreenPayments t={t} /></MemoryRouter>)
    const due = (await screen.findByText(t('payments.dueSoon'))).closest('div')!
    const rows = Array.from(due.querySelectorAll('li'), (li) => li.textContent ?? '')
    expect(rows).toHaveLength(2)
    expect(rows[0]).toContain('Sooner')
    expect(rows[1]).toContain('Later')
  })

  it('opens and closes the QR dialog', async () => {
    vi.mocked(invoicesApi.payos).mockReturnValue(new Promise(() => {}))
    await show('VND')
    const trigger = screen.getAllByRole('button', { name: /INV-VND/ })[0]
    trigger.focus()
    fireEvent.click(trigger)
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toBeTruthy()
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })
})

describe('ScreenPayments dates and overdue flag (BUG-111, BUG-112)', () => {
  async function render2(lang: 'vi' | 'en') {
    const tt = makeT(lang)
    vi.mocked(invoicesApi.list).mockResolvedValue({
      success: true,
      message: '',
      data: [
        { ...invoice('VND'), id: 'x', invoiceNumber: 'INV-LATE', dueAt: '2020-11-06T05:00:00Z', createdAt: '2026-12-16T05:00:00Z' },
        { ...invoice('VND'), id: 'y', invoiceNumber: 'INV-FUT', dueAt: '2999-01-02T05:00:00Z' },
      ],
    })
    vi.mocked(invoicesApi.stats).mockResolvedValue({ success: false, message: '', data: null })
    render(<MemoryRouter><ScreenPayments t={tt} /></MemoryRouter>)
    await screen.findAllByText('Shop')
    return tt
  }

  it('shows vi dates as dd/mm/yyyy, never the raw ISO, and flags only the overdue item', async () => {
    await render2('vi')
    expect(screen.getByText('Hạn 06/11/2020')).toBeTruthy()
    expect(screen.getByText('Hạn 02/01/2999')).toBeTruthy()
    expect(screen.getByText('16/12/2026')).toBeTruthy()
    expect(document.body.textContent).not.toContain('T05:00:00Z')
    const rows = Array.from(document.querySelectorAll('ul li'))
    const late = rows.find((li) => li.textContent?.includes('06/11/2020'))!
    const future = rows.find((li) => li.textContent?.includes('02/01/2999'))!
    expect(late.textContent).toContain('Quá hạn')
    expect(future.textContent).not.toContain('Quá hạn')
  })

  it('shows en dates with the year', async () => {
    await render2('en')
    expect(screen.getByText('Due 6 Nov 2020')).toBeTruthy()
    expect(screen.getByText('16 Dec 2026')).toBeTruthy()
  })
})

describe('ScreenPayments load failure (BUG-131, BUG-137)', () => {
  it('shows an error with retry instead of the empty state when the invoice list fails', async () => {
    vi.mocked(invoicesApi.list).mockRejectedValueOnce({
      response: { data: { message: 'Internal error' } },
    })
    vi.mocked(invoicesApi.list).mockResolvedValue({ success: true, message: '', data: [] })
    vi.mocked(invoicesApi.stats).mockResolvedValue({ success: false, message: '', data: null })
    render(<MemoryRouter><ScreenPayments t={t} /></MemoryRouter>)
    expect(await screen.findByText('Internal error')).toBeTruthy()
    expect(screen.queryByText(t('emptyStates.paymentsTitle'))).toBeNull()
    fireEvent.click(screen.getAllByRole('button', { name: t('common.retry') }).at(-1) as HTMLElement)
    expect(await screen.findByText(t('emptyStates.paymentsTitle'))).toBeTruthy()
  })

  it('names pay buttons starting with their visible text', async () => {
    vi.mocked(invoicesApi.list).mockResolvedValue({
      success: true,
      message: '',
      data: [{ ...invoice('VND'), dueAt: '2099-01-01T00:00:00Z' }],
    })
    vi.mocked(invoicesApi.stats).mockResolvedValue({ success: false, message: '', data: null })
    render(<MemoryRouter><ScreenPayments t={t} /></MemoryRouter>)
    await screen.findAllByText('INV-VND')
    for (const b of screen.getAllByRole('button', { name: /INV-VND/ })) {
      const name = b.getAttribute('aria-label') ?? ''
      expect(name.startsWith((b.textContent ?? '').trim())).toBe(true)
    }
  })
})

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { invoicesApi } from '../../api/invoices'
import { paymentSettingsApi } from '../../api/paymentSettings'
import type { InvoiceResponse } from '../../api/types'
import { makeT } from '../../data/i18n'
import { ScreenPayments } from './Payments'

vi.mock('../../api/invoices', () => ({
  invoicesApi: { list: vi.fn(), stats: vi.fn(), payos: vi.fn(), reportTransfer: vi.fn() },
}))
vi.mock('../../api/paymentSettings', () => ({ paymentSettingsApi: { swift: vi.fn() } }))

const t = makeT('en')
const invoice = (extra: Partial<InvoiceResponse>) =>
  ({
    id: 'i1',
    invoiceNumber: 'INV-1',
    projectName: 'Shop',
    kind: 'DEPOSIT',
    amount: 2000,
    currency: 'USD',
    status: 'PENDING',
    createdAt: '2026-01-01T00:00:00Z',
    settlement: { method: 'SWIFT', currency: 'USD', amount: 2000, fixed: false },
    ...extra,
  }) as InvoiceResponse

async function show(extra: Partial<InvoiceResponse>) {
  vi.mocked(invoicesApi.list).mockResolvedValue({
    success: true,
    message: '',
    data: [invoice(extra)],
  })
  vi.mocked(invoicesApi.stats).mockResolvedValue({ success: false, message: '', data: null })
  render(
    <MemoryRouter>
      <ScreenPayments t={t} />
    </MemoryRouter>,
  )
  await screen.findAllByText('INV-1', { exact: false })
}

afterEach(cleanup)

describe('ScreenPayments SWIFT (US-132/133)', () => {
  it('opens the transfer dialog from "Pay by SWIFT"', async () => {
    vi.mocked(paymentSettingsApi.swift).mockResolvedValue({
      success: true,
      message: '',
      data: { configured: false, details: null },
    })
    await show({})
    fireEvent.click(screen.getAllByRole('button', { name: `${t('swift.pay.button')} INV-1` })[0])
    expect(await screen.findByText(t('swift.pay.notConfigured'))).toBeTruthy()
    expect(invoicesApi.payos).not.toHaveBeenCalled()
  })

  it('labels a waiting invoice and offers no pay action', async () => {
    await show({ status: 'AWAITING_CONFIRMATION' })
    // In the unpaid list and in the history.
    expect(screen.getAllByText(t('pay.statusAwaiting'))).toHaveLength(2)
    expect(screen.queryByRole('button', { name: /INV-1/ })).toBeNull()
  })

  it('shows why a transfer was returned', async () => {
    await show({ transferRejectionReason: 'Nothing arrived' })
    expect(
      screen.getAllByText(t('swift.pay.returned', { reason: 'Nothing arrived' })).length,
    ).toBeGreaterThan(0)
  })
})

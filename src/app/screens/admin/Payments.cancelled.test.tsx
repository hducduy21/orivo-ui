import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { adminApi } from '../../../api/admin'
import type { InvoiceResponse } from '../../../api/types'
import { makeT } from '../../../data/i18n'
import { ScreenAdminPayments } from './Payments'

vi.mock('../../../api/admin', () => ({ adminApi: { invoices: vi.fn() } }))

const t = makeT('en')
const invoice = (id: string, status: InvoiceResponse['status']) =>
  ({
    id,
    invoiceNumber: id,
    projectName: 'Shop',
    projectCode: 'ORV-1',
    kind: 'DEPOSIT',
    amount: 1000,
    status,
    cancelledAt: '2026-12-23T00:00:00Z',
    createdAt: '2026-12-01T00:00:00Z',
  }) as InvoiceResponse

describe('admin payments with cancelled invoices (US-125)', () => {
  afterEach(cleanup)

  it('cannot be marked as paid, and flags a payment that needs a refund', async () => {
    vi.mocked(adminApi.invoices).mockResolvedValue({
      success: true,
      message: '',
      data: [invoice('INV-1', 'CANCELLED'), invoice('INV-2', 'PAID')],
    })
    render(<ScreenAdminPayments t={t} />)
    expect(await screen.findByText('INV-1')).toBeTruthy()
    expect(
      screen.getByText(t('admin.payments.statusCancelled'), { selector: 'span' }),
    ).toBeTruthy()
    expect(screen.getAllByText(t('admin.payments.paidAfterCancel'))).toHaveLength(1)
    expect(screen.queryByRole('button', { name: t('invoicePaid.action') })).toBeNull()
  })
})

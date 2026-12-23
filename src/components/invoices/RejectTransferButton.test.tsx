import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { adminApi } from '../../api/admin'
import { makeT } from '../../data/i18n'
import { MarkAsPaidButton } from './MarkAsPaidButton'
import { RejectTransferButton } from './RejectTransferButton'

vi.mock('../../api/admin', () => ({
  adminApi: { rejectTransfer: vi.fn(), confirmPayment: vi.fn() },
}))

const t = makeT('en')
const invoice = {
  id: 'i1',
  invoiceNumber: 'INV-1',
  amount: 50000000,
  status: 'AWAITING_CONFIRMATION' as const,
  transferReportedAt: '2026-12-24T05:00:00Z',
  settlement: { method: 'SWIFT' as const, currency: 'USD', amount: 1923.08, fixed: true },
}
const onChanged = vi.fn()

function open() {
  render(<RejectTransferButton invoice={invoice} onChanged={onChanged} t={t} />)
  fireEvent.click(screen.getByRole('button', { name: t('swift.admin.notReceived') }))
}

function submit(reason: string) {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: reason } })
  fireEvent.click(screen.getByRole('button', { name: t('swift.admin.submit') }))
}

beforeEach(() => vi.clearAllMocks())
afterEach(cleanup)

describe('RejectTransferButton (US-133)', () => {
  it('requires a reason, then returns the invoice with it trimmed', async () => {
    vi.mocked(adminApi.rejectTransfer).mockResolvedValue({ success: true, message: '', data: null })
    open()
    submit('   ')
    expect(screen.getByText(t('swift.admin.reasonRequired'))).toBeTruthy()
    expect(adminApi.rejectTransfer).not.toHaveBeenCalled()
    submit('  Not on the account ')
    await waitFor(() => expect(onChanged).toHaveBeenCalled())
    expect(adminApi.rejectTransfer).toHaveBeenCalledWith('i1', 'Not on the account')
  })

  it('refreshes after a conflict', async () => {
    vi.mocked(adminApi.rejectTransfer).mockRejectedValue({
      isAxiosError: true,
      response: { status: 409, data: { code: 'TRANSFER_NOT_REPORTED' } },
    })
    open()
    submit('x')
    expect(await screen.findByText(t('swift.admin.changed'))).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: t('swift.admin.close') }))
    expect(onChanged).toHaveBeenCalled()
  })

  it('mark as paid of a claim shows the USD amount and the bank warning', () => {
    render(
      <MarkAsPaidButton invoice={invoice} currency="VND" project="P" onChanged={onChanged} t={t} />,
    )
    fireEvent.click(screen.getByRole('button', { name: t('invoicePaid.action') }))
    expect(screen.getByRole('dialog').textContent).toContain('1.923,08 USD')
    expect(screen.getByText(t('swift.admin.confirmWarning'))).toBeTruthy()
  })
})

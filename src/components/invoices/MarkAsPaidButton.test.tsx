import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AxiosError } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { adminApi } from '../../api/admin'
import { makeT } from '../../data/i18n'
import { formatMoney } from '../../data/money'
import { paidMethodLabel } from '../../data/paymentMethod'
import { MarkAsPaidButton } from './MarkAsPaidButton'

vi.mock('../../api/admin', () => ({ adminApi: { confirmPayment: vi.fn() } }))

const t = makeT('en')
const invoice = {
  id: 'i1',
  invoiceNumber: 'INV-2026-0003',
  amount: 2000,
  status: 'PENDING' as const,
}
const onChanged = vi.fn()

function open() {
  render(
    <MarkAsPaidButton
      invoice={invoice}
      currency="USD"
      project='ORV-1 "Website"'
      customer="Nguyen Van A"
      onChanged={onChanged}
      t={t}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: t('invoicePaid.action') }))
}

const confirmButton = () =>
  screen.getAllByRole('button', { name: t('invoicePaid.action') }).at(-1) as HTMLButtonElement

const failWith = (status: number) =>
  new AxiosError('x', undefined, undefined, undefined, { status, data: {} } as never)

beforeEach(() => vi.resetAllMocks())
afterEach(cleanup)

describe('MarkAsPaidButton (US-68)', () => {
  it('renders nothing for a paid invoice', () => {
    const { container } = render(
      <MarkAsPaidButton
        invoice={{ ...invoice, status: 'PAID' }}
        currency="VND"
        project="p"
        onChanged={onChanged}
        t={t}
      />,
    )
    expect(container.innerHTML).toBe('')
  })

  it('confirms with number and amount, submits once and reloads', async () => {
    vi.mocked(adminApi.confirmPayment).mockResolvedValue({} as never)
    open()
    const dialog = screen.getByRole('dialog')
    expect(dialog.textContent).toContain('INV-2026-0003')
    expect(dialog.textContent).toContain(formatMoney(2000, 'USD'))
    expect(adminApi.confirmPayment).not.toHaveBeenCalled()
    const confirm = confirmButton()
    fireEvent.click(confirm)
    fireEvent.click(confirm)
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1))
    expect(adminApi.confirmPayment).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('does nothing on cancel', () => {
    open()
    fireEvent.click(screen.getByRole('button', { name: t('invoicePaid.cancel') }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(adminApi.confirmPayment).not.toHaveBeenCalled()
    expect(onChanged).not.toHaveBeenCalled()
  })

  it('says an invoice was already paid and reloads on close', async () => {
    vi.mocked(adminApi.confirmPayment).mockRejectedValue(failWith(409))
    open()
    fireEvent.click(confirmButton())
    expect((await screen.findByRole('alert')).textContent).toBe(t('invoicePaid.already'))
    fireEvent.click(screen.getByRole('button', { name: t('invoicePaid.close') }))
    expect(onChanged).toHaveBeenCalledTimes(1)
  })

  it('shows a generic error and allows a retry', async () => {
    vi.mocked(adminApi.confirmPayment)
      .mockRejectedValueOnce(failWith(500))
      .mockResolvedValue({} as never)
    open()
    fireEvent.click(confirmButton())
    expect((await screen.findByRole('alert')).textContent).toBe(t('invoicePaid.error'))
    fireEvent.click(confirmButton())
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1))
  })

  it('labels how a paid invoice was paid', () => {
    const label = (paymentMethod: string | null) =>
      paidMethodLabel({ status: 'PAID', paymentMethod }, t)
    expect(label('MANUAL')).toBe(t('invoicePaid.manual'))
    expect(label(null)).toBe(t('invoicePaid.legacy'))
    expect(label('PAYOS_QR')).toBe(t('invoicePaid.payos'))
    expect(paidMethodLabel({ status: 'PENDING', paymentMethod: null }, t)).toBeNull()
  })
})

describe('MarkAsPaidButton on a cancelled invoice (US-134)', () => {
  const show = (transferReportedAt: string | null) =>
    render(
      <MarkAsPaidButton
        invoice={{ ...invoice, status: 'CANCELLED', transferReportedAt }}
        currency="USD"
        project="p"
        onChanged={onChanged}
        t={t}
      />,
    )

  it('renders nothing without a reported transfer', () => {
    expect(show(null).container.innerHTML).toBe('')
  })

  it('records a reported transfer as received, stating the refund', async () => {
    vi.mocked(adminApi.confirmPayment).mockResolvedValue({} as never)
    show('2026-12-24T05:00:00Z')
    fireEvent.click(screen.getByRole('button', { name: t('invoicePaid.received') }))
    expect(screen.getByText(t('invoicePaid.receivedWarning'))).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: t('invoicePaid.received') }).at(-1)!)
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1))
    expect(adminApi.confirmPayment).toHaveBeenCalledWith('i1')
  })
})

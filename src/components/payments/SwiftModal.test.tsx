import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { invoicesApi } from '../../api/invoices'
import { paymentSettingsApi } from '../../api/paymentSettings'
import type { InvoiceResponse, SwiftSettingsResponse } from '../../api/types'
import { makeT } from '../../data/i18n'
import { SwiftModal } from './SwiftModal'

vi.mock('../../api/invoices', () => ({ invoicesApi: { reportTransfer: vi.fn() } }))
vi.mock('../../api/paymentSettings', () => ({ paymentSettingsApi: { swift: vi.fn() } }))

const t = makeT('en')
const invoice = {
  id: 'i1',
  invoiceNumber: 'INV-7',
  amount: 50000000,
  currency: 'VND',
  status: 'PENDING',
  settlement: {
    method: 'SWIFT',
    currency: 'USD',
    amount: 1923.08,
    exchangeRate: 26000,
    fixed: false,
  },
} as InvoiceResponse

const ok = <T,>(data: T) => ({ success: true, message: '', data })
const configured: SwiftSettingsResponse = {
  configured: true,
  details: {
    beneficiaryName: 'Orivo Co',
    beneficiaryAddress: 'Hanoi',
    accountNumber: '123456',
    bankName: 'Bank',
    bankAddress: 'Hanoi',
    swiftCode: 'ABCDVNVX',
  },
}
const refusal = (code: string) => ({
  isAxiosError: true,
  response: { status: 409, data: { code } },
})

const onClose = vi.fn()
const onChanged = vi.fn()

function open(settings = configured) {
  vi.mocked(paymentSettingsApi.swift).mockResolvedValue(ok(settings))
  render(<SwiftModal invoice={invoice} t={t} onClose={onClose} onChanged={onChanged} />)
}

async function claim() {
  fireEvent.click(await screen.findByRole('button', { name: t('swift.pay.transferred') }))
  fireEvent.click(screen.getByRole('button', { name: t('swift.pay.confirm') }))
}

beforeEach(() => vi.clearAllMocks())
afterEach(cleanup)

describe('SwiftModal (US-132)', () => {
  it('shows the bank details, USD amount, original amount, rate and reference', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
    open()
    expect(await screen.findByText('Orivo Co')).toBeTruthy()
    const text = screen.getByRole('dialog').textContent
    expect(text).toContain('1.923,08 USD')
    expect(text).toContain('50.000.000 VND')
    expect(text).toContain('1 USD = 26.000 VND')
    expect(text).toContain('INV-7')
    fireEvent.click(
      screen.getByRole('button', {
        name: t('swift.pay.copyAria', { field: t('swift.pay.amount') }),
      }),
    )
    expect(writeText).toHaveBeenCalledWith('1923.08')
    vi.unstubAllGlobals()
  })

  it('reports once after the confirm step and reloads on close', async () => {
    vi.mocked(invoicesApi.reportTransfer).mockResolvedValue(ok(invoice))
    open()
    fireEvent.click(await screen.findByRole('button', { name: t('swift.pay.transferred') }))
    expect(invoicesApi.reportTransfer).not.toHaveBeenCalled()
    const confirm = screen.getByRole('button', { name: t('swift.pay.confirm') })
    fireEvent.click(confirm)
    fireEvent.click(confirm)
    expect(await screen.findByText(t('swift.pay.done'))).toBeTruthy()
    expect(invoicesApi.reportTransfer).toHaveBeenCalledTimes(1)
    expect(onChanged).not.toHaveBeenCalled()
    fireEvent.click(screen.getAllByRole('button', { name: t('swift.pay.close') })[1])
    expect(onChanged).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalled()
  })

  it('says it is not available when nothing is configured', async () => {
    open({ configured: false, details: null })
    expect(await screen.findByText(t('swift.pay.notConfigured'))).toBeTruthy()
    expect(screen.queryByRole('button', { name: t('swift.pay.transferred') })).toBeNull()
  })

  it.each([
    ['SWIFT_NOT_CONFIGURED', 'swift.pay.notConfigured'],
    ['PAYMENT_ALREADY_PROCESSED', 'swift.pay.errors.PAYMENT_ALREADY_PROCESSED'],
    ['OTHER', 'swift.pay.error'],
  ])('explains a %s refusal', async (code, key) => {
    vi.mocked(invoicesApi.reportTransfer).mockRejectedValue(refusal(code))
    open()
    await claim()
    expect(await screen.findByText(t(key))).toBeTruthy()
  })

  it('offers a retry when the details cannot be loaded', async () => {
    vi.mocked(paymentSettingsApi.swift).mockRejectedValueOnce(new Error('x'))
    vi.mocked(paymentSettingsApi.swift).mockResolvedValue(ok(configured))
    render(<SwiftModal invoice={invoice} t={t} onClose={onClose} onChanged={onChanged} />)
    fireEvent.click(await screen.findByRole('button', { name: t('common.retry') }))
    expect(await screen.findByText('Orivo Co')).toBeTruthy()
  })
})

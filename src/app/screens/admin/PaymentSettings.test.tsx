import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { paymentSettingsApi } from '../../../api/paymentSettings'
import type { AdminSwiftSettingsResponse, SwiftDetails } from '../../../api/types'
import { makeT } from '../../../data/i18n'
import { ScreenAdminPaymentSettings } from './PaymentSettings'

vi.mock('../../../api/paymentSettings', () => ({
  paymentSettingsApi: { adminSwift: vi.fn(), saveSwift: vi.fn() },
}))

const t = makeT('en')
const ok = (data: AdminSwiftSettingsResponse) => ({ success: true, message: '', data })
const details: SwiftDetails = {
  beneficiaryName: 'Orivo Co',
  beneficiaryAddress: '1 Street',
  accountNumber: '123456',
  bankName: 'Bank',
  bankAddress: '2 Street',
  swiftCode: 'ABCDVNVX',
  intermediaryBank: null,
  note: null,
}
const label = (name: string) => screen.getByLabelText(new RegExp(`^${t(`swift.field.${name}`)}`))
const type = (name: string, value: string) => fireEvent.change(label(name), { target: { value } })
const save = () => fireEvent.click(screen.getByRole('button', { name: t('swift.save') }))

async function show(data: AdminSwiftSettingsResponse) {
  vi.mocked(paymentSettingsApi.adminSwift).mockResolvedValue(ok(data))
  render(<ScreenAdminPaymentSettings t={t} />)
  await screen.findByRole('button', { name: t('swift.save') })
}

beforeEach(() => vi.resetAllMocks())
afterEach(cleanup)

describe('admin SWIFT settings', () => {
  it('says nothing is configured and lists every field error without saving', async () => {
    await show({ configured: false })
    expect(screen.getByText(t('swift.notConfigured'))).toBeTruthy()
    type('swiftCode', 'ABC')
    type('accountNumber', 'x'.repeat(65))
    save()
    expect(screen.getAllByText(t('swift.errorRequired'))).toHaveLength(4)
    expect(screen.getByText(t('swift.errorBic'))).toBeTruthy()
    expect(screen.getByText(t('swift.errorMax', { n: 64 }))).toBeTruthy()
    expect(document.activeElement).toBe(label('beneficiaryName'))
    expect(paymentSettingsApi.saveSwift).not.toHaveBeenCalled()
  })

  it('saves trimmed values with an upper-case BIC and shows who saved them', async () => {
    await show({ configured: false })
    vi.mocked(paymentSettingsApi.saveSwift).mockResolvedValue(
      ok({
        configured: true,
        details,
        updatedAt: '2026-12-24T05:00:00Z',
        updatedByName: 'Admin A',
      }),
    )
    type('beneficiaryName', ' Orivo Co ')
    type('beneficiaryAddress', '1 Street')
    type('accountNumber', '123456')
    type('bankName', 'Bank')
    type('bankAddress', '2 Street')
    type('swiftCode', 'abcdvnvx')
    save()
    expect((await screen.findByRole('status')).textContent).toBe(t('swift.saved'))
    expect(paymentSettingsApi.saveSwift).toHaveBeenCalledWith(details)
    expect(screen.getByText(/Admin A/)).toBeTruthy()
    expect(screen.queryByText(t('swift.notConfigured'))).toBeNull()
  })

  it('shows server field errors localized', async () => {
    await show({ configured: true, details })
    vi.mocked(paymentSettingsApi.saveSwift).mockRejectedValue({
      isAxiosError: true,
      response: {
        data: { code: 'VALIDATION_ERROR', data: { fieldErrors: { bankName: 'is required' } } },
      },
    })
    save()
    expect(await screen.findByText(t('swift.errorRequired'))).toBeTruthy()
    expect(label('bankName').getAttribute('aria-invalid')).toBe('true')
  })

  it('offers a retry when loading fails', async () => {
    vi.mocked(paymentSettingsApi.adminSwift).mockRejectedValue(new Error('down'))
    render(<ScreenAdminPaymentSettings t={t} />)
    fireEvent.click(await screen.findByRole('button', { name: t('common.retry') }))
    expect(paymentSettingsApi.adminSwift).toHaveBeenCalledTimes(2)
  })
})

import { describe, expect, it } from 'vitest'
import { makeT } from './i18n'
import { activityText } from './systemText'

const vi = makeT('vi')
const en = makeT('en')

describe('continuous model activity entries (BUG-162)', () => {
  it.each([
    'Proposed a rate of 52.000 VND per story point',
    'Confirmed the rate of 52.000 VND per story point',
    'Period invoice INV-2026-0241 issued for 13 story points',
    'Invoice INV-2026-0242 voided',
    'Invoice INV-2026-0224 paid via PayOS QR',
    'Customer signed the contract',
    'Balance invoice INV-2026-0001 issued',
    'Payment marked as paid outside the app for invoice INV-2026-0001 (CR-01)',
    'SWIFT transfer confirmed for invoice INV-2026-0001',
  ])('translates %s', (action) => {
    const text = activityText(action, vi)
    expect(text).not.toBe(action)
    expect(text).not.toMatch(/activity\.|\{/)
    expect(text).toMatch(/Đã|đã/)
  })

  it('keeps the invoice number and count', () => {
    expect(activityText('Period invoice INV-2026-0241 issued for 13 story points', vi)).toBe(
      'Đã xuất hoá đơn kỳ INV-2026-0241 cho 13 story point',
    )
  })

  it('uses the singular for one point', () => {
    expect(activityText('Period invoice INV-1 issued for 1 story points', en)).toBe(
      'Period invoice INV-1 issued for 1 story point',
    )
  })
})

describe('one story point (BUG-163, BUG-164)', () => {
  it('has a singular and no repeated unit', () => {
    const params = { points: 1, rate: 'VND 52,000 / point', amount: 'VND 52,000' }
    expect(en('period.details.calcOne', params)).toBe('1 point × VND 52,000 / point')
    expect(en('period.create.previewOne', params)).toBe('1 point × VND 52,000 / point = VND 52,000')
    expect(vi('period.create.previewEmpty', { rate: '52.000 VND / point' })).toBe(
      'Nhập số point để xem số tiền (52.000 VND / point).',
    )
  })
})

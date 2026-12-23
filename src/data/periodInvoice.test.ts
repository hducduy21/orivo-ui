import { describe, expect, it, vi } from 'vitest'
import { invoiceKindKey } from './invoiceLabel'
import { newRequestId, parsePoints, previewAmount } from './periodInvoice'

describe('periodInvoice', () => {
  it('accepts whole points from 1 to 10000 only', () => {
    expect(parsePoints('1')).toBe(1)
    expect(parsePoints(' 10000 ')).toBe(10000)
    for (const text of ['', '0', '10001', '1.5', '1,5', '-3', 'abc'])
      expect(parsePoints(text)).toBeNull()
  })

  it('previews the amount at the currency scale', () => {
    expect(previewAmount(3, 1.11, 'USD')).toBe(3.33)
    expect(previewAmount(40, 52000, 'VND')).toBe(2080000)
  })

  it('makes a UUID also without randomUUID (insecure context)', () => {
    const { crypto } = globalThis
    vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) })
    expect(newRequestId()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    )
    vi.unstubAllGlobals()
  })

  it('labels the three invoice kinds', () => {
    expect(['DEPOSIT', 'FINAL_BALANCE', 'PERIOD'].map(invoiceKindKey)).toEqual([
      'typeDeposit',
      'typeFinal',
      'typePeriod',
    ])
  })
})

import { afterEach, describe, expect, it } from 'vitest'
import { setDisplayLang } from './displayLang'
import { makeT } from './i18n'
import { amountToInput, formatMoney, formatMoneyInput, parseMoneyInput } from './money'
import { notificationText } from './notificationContent'
import { initialSigner, prefillSigner } from './signerInfo'
import { activityText, channelName } from './systemText'
import { formatCalendarDate, formatDate, formatVND } from './utils'
import type { NotificationResponse, UserProfileResponse } from '../api/types'

afterEach(() => setDisplayLang('vi'))

describe('English money and dates (US-129)', () => {
  it('writes the code first with English separators', () => {
    setDisplayLang('en')
    expect(formatMoney(2000, 'USD')).toBe('USD 2,000.00')
    expect(formatMoney(50000000, null)).toBe('VND 50,000,000')
    expect(formatVND(1000)).toBe('VND 1,000')
    expect(formatDate('2026-12-24')).toBe('24 Dec 2026')
    expect(formatCalendarDate('2026-12-24')).toBe('24 Dec 2026')
  })

  it('leaves Vietnamese unchanged', () => {
    expect(formatMoney(2000, 'USD')).toBe('2.000,00 USD')
    expect(formatMoney(50000000, 'VND')).toBe('50.000.000 VND')
    expect(formatDate('2026-12-24')).toBe('Dec 24')
  })

  it('reads and writes money inputs with English marks', () => {
    setDisplayLang('en')
    let text = ''
    for (const key of '1234.5') text = formatMoneyInput(text + key, 'USD', text)
    expect(text).toBe('1,234.5')
    expect(parseMoneyInput(text, 'USD')).toBe(1234.5)
    expect(amountToInput(2000.5)).toBe('2,000.5')
    expect(formatMoneyInput('50000', 'VND')).toBe('50,000')
    expect(parseMoneyInput('50,000', 'VND')).toBe(50000)
    // A Vietnamese-style amount is rejected, never read as another number.
    expect(parseMoneyInput('1.000,50', 'USD')).toBeNaN()
  })

  it('renders in-app rows in the UI language from type and params', () => {
    const row = {
      type: 'INVOICE_CREATED',
      title: 'stored',
      body: 'stored',
      params: { amount: '2000', currency: 'USD', invoiceNumber: 'INV-1', projectName: 'P' },
    } as unknown as NotificationResponse
    const text = notificationText(row, makeT('en'))
    expect(`${text.title} ${text.body}`).not.toContain('2.000,00')
  })
})

describe('server-written texts (US-129)', () => {
  it('shows known activities in the UI language and others as stored', () => {
    const vi = makeT('vi')
    expect(activityText('CR-01 withdrawn by customer', vi)).toBe('Khách hàng đã rút CR-01')
    expect(activityText('2 reference file(s) added', makeT('en'))).toBe('2 reference file(s) added')
    expect(activityText('Project created', vi)).toBe('Đã tạo dự án')
    expect(activityText('Something else', vi)).toBe('Something else')
  })

  it('maps only the fixed support channel name', () => {
    expect(channelName('Orivo support', makeT('vi'))).toBe('Hỗ trợ Orivo')
    expect(channelName('My project', makeT('vi'))).toBe('My project')
  })
})

describe('global signer (US-129)', () => {
  const profile = { fullName: 'A', email: 'a@b.co', country: 'GLOBAL' } as UserProfileResponse

  it('preselects Passport for GLOBAL only', () => {
    expect(prefillSigner(profile).idType).toBe('PASSPORT')
    expect(initialSigner(null, { ...profile, country: 'VIETNAM' }).idType).toBe('CCCD')
    expect(initialSigner(null, profile, 'VIETNAM').idType).toBe('CCCD')
  })
})

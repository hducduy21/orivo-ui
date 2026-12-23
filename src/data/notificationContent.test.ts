import { describe, expect, it } from 'vitest'
import type { NotificationResponse, NotificationType } from '../api/types'
import { makeT } from './i18n'
import { notificationText } from './notificationContent'
import { notificationTarget } from './notificationTarget'

const base: NotificationResponse = {
  id: 'n1',
  title: 'Stored title',
  body: 'Stored body',
  kind: 'GENERAL',
  projectName: null,
  projectId: 'p1',
  read: false,
  createdAt: '2026-12-01T00:00:00Z',
}
const amount = { amount: '50000000.00', currency: 'VND' }
const invoice = { ...amount, invoiceNumber: 'INV-1', dueDate: '2026-12-20' }

const PARAMS: Record<NotificationType, Record<string, string>> = {
  PRICE_ESTIMATED: { ...amount, developmentDays: '30', revision: 'false' },
  POINT_RATE_PROPOSED: { amount: '2.00', currency: 'USD', revision: 'false' },
  ADMIN_POINT_RATE_CONFIRMED: amount,
  ADMIN_POINT_RATE_RE_ESTIMATE_REQUESTED: amount,
  CONTRACT_READY: { contractNumber: 'C-1' },
  CONTRACT_SIGNED: { contractNumber: 'C-1' },
  SIGNING_PROCESS_CHANGED: { contractNumber: 'C-1' },
  STAGE_ADVANCED: { stage: 'HANDOVER' },
  PROJECT_STATUS_CHANGED: { status: 'COMPLETED' },
  INVOICE_CREATED: { ...invoice, invoiceKind: 'DEPOSIT' },
  PAYMENT_RECEIVED: invoice,
  INVOICE_DUE_SOON: { ...invoice, daysLeft: '3' },
  INVOICE_OVERDUE: { ...invoice, daysOverdue: '7' },
  ADMIN_PROJECT_CREATED: {},
  ADMIN_LEAD_CREATED: { leadId: 'l1', projectType: 'WEBSITE' },
  ADMIN_LEAD_CLAIMED: { leadId: 'l1' },
  ADMIN_PRICE_CONFIRMED: amount,
  ADMIN_RE_ESTIMATE_REQUESTED: amount,
  ADMIN_CUSTOMER_SIGNED: { contractNumber: 'C-1' },
  ADMIN_PAYMENT_RECEIVED: invoice,
  ADMIN_CR_CREATED: { crCode: 'CR-01', changeRequestId: 'c1' },
  CR_REJECTED: { crCode: 'CR-01', changeRequestId: 'c1' },
  CR_APPENDIX_READY: { crCode: 'CR-01', changeRequestId: 'c1' },
  CR_HANDOVER: { crCode: 'CR-01', changeRequestId: 'c1' },
  CR_COMPLETED: { crCode: 'CR-01', changeRequestId: 'c1' },
  CR_CANCELLED: { crCode: 'CR-01', changeRequestId: 'c1' },
  ADMIN_CR_CUSTOMER_SIGNED: { crCode: 'CR-01', changeRequestId: 'c1' },
  ADMIN_IDENTITY_VERIFICATION_REQUIRED: { contractNumber: 'C-1' },
  IDENTITY_VERIFIED: { contractNumber: 'C-1' },
  ADMIN_CR_VERIFICATION_REQUIRED: { crCode: 'CR-01', changeRequestId: 'c1' },
  CR_IDENTITY_VERIFIED: { crCode: 'CR-01', changeRequestId: 'c1' },
  ADMIN_PAYMENT_AFTER_CANCEL: invoice,
  INVOICE_VOIDED: { ...invoice, reason: 'Wrong points' },
  ADMIN_TRANSFER_REPORTED: {
    ...invoice,
    customerName: 'An',
    projectName: 'Shop',
    paymentAmount: '1923.08',
    paymentCurrency: 'USD',
  },
  TRANSFER_NOT_RECEIVED: { ...invoice, reason: 'Nothing on the account' },
  CR_PRICE_ESTIMATED: {
    ...amount,
    crCode: 'CR-01',
    changeRequestId: 'c1',
    deposit: '10000000.00',
    revision: 'false',
  },
}
const TYPES = Object.keys(PARAMS) as NotificationType[]

describe('notificationText', () => {
  it.each(TYPES)('renders %s in both languages', (type) => {
    for (const lang of ['vi', 'en'] as const) {
      const text = notificationText({ ...base, type, params: PARAMS[type] }, makeT(lang))
      expect(text.title).not.toBe('Stored title')
      expect(`${text.title} ${text.body}`).not.toMatch(/\{|notif\./)
    }
  })

  const render = (type: NotificationType, params: Record<string, string>, lang: 'vi' | 'en') =>
    notificationText({ ...base, type, params }, makeT(lang))

  it('formats money and dates per language', () => {
    expect(render('INVOICE_DUE_SOON', PARAMS.INVOICE_DUE_SOON, 'vi').body).toBe(
      'Hoá đơn INV-1: 50.000.000 VND, đến hạn 20/12/2026 (còn 3 ngày).',
    )
    expect(render('INVOICE_DUE_SOON', PARAMS.INVOICE_DUE_SOON, 'en').body).toBe(
      'Invoice INV-1: VND 50,000,000, due 20 Dec 2026 (in 3 days).',
    )
    const usd = { amount: '2000.00', currency: 'USD' }
    expect(render('ADMIN_PRICE_CONFIRMED', usd, 'en').body).toContain('USD 2,000.00')
  })

  it('uses the revision, due-today and singular variants', () => {
    const revised = { ...PARAMS.PRICE_ESTIMATED, revision: 'true' }
    expect(render('PRICE_ESTIMATED', revised, 'en').title).toBe('Your price estimate was updated')
    expect(render('INVOICE_DUE_SOON', { ...invoice, daysLeft: '0' }, 'en').body).toContain('today')
    expect(render('INVOICE_OVERDUE', { ...invoice, daysOverdue: '1' }, 'en').body).toContain(
      '(1 day overdue)',
    )
  })

  it('shows the CR price with its deposit, and the revised title', () => {
    const params = PARAMS.CR_PRICE_ESTIMATED
    expect(render('CR_PRICE_ESTIMATED', params, 'en').body).toBe(
      'Price VND 50,000,000, deposit VND 10,000,000. Waiting for your confirmation.',
    )
    expect(render('CR_PRICE_ESTIMATED', { ...params, revision: 'true' }, 'vi').title).toBe(
      'Báo giá yêu cầu thay đổi CR-01 đã cập nhật',
    )
  })

  it('keeps the stored text for old rows, unknown types and unusable params', () => {
    const t = makeT('vi')
    const stored = { title: 'Stored title', body: 'Stored body' }
    expect(notificationText(base, t)).toEqual(stored)
    expect(notificationText({ ...base, type: null, params: null }, t)).toEqual(stored)
    expect(notificationText({ ...base, type: 'NEW_TYPE' as NotificationType }, t)).toEqual(stored)
    expect(notificationText({ ...base, type: 'CONTRACT_READY', params: {} }, t)).toEqual(stored)
    expect(render('STAGE_ADVANCED', { stage: 'UNKNOWN' }, 'vi')).toEqual(stored)
  })
})

describe('notificationTarget', () => {
  const EXPECTED: Record<NotificationType, string> = {
    PRICE_ESTIMATED: '/app/projects/p1',
    CONTRACT_READY: '/app/projects/p1',
    POINT_RATE_PROPOSED: '/app/projects/p1',
    ADMIN_POINT_RATE_CONFIRMED: '/admin/projects/p1',
    ADMIN_POINT_RATE_RE_ESTIMATE_REQUESTED: '/admin/projects/p1',
    CONTRACT_SIGNED: '/app/projects/p1',
    SIGNING_PROCESS_CHANGED: '/app/projects/p1',
    STAGE_ADVANCED: '/app/projects/p1',
    PROJECT_STATUS_CHANGED: '/app/projects/p1',
    INVOICE_CREATED: '/app/payments',
    PAYMENT_RECEIVED: '/app/payments',
    INVOICE_DUE_SOON: '/app/payments',
    INVOICE_OVERDUE: '/app/payments',
    ADMIN_PROJECT_CREATED: '/admin/projects/p1',
    ADMIN_LEAD_CREATED: '/admin/leads/l1',
    ADMIN_LEAD_CLAIMED: '/admin/projects/p1',
    ADMIN_PRICE_CONFIRMED: '/admin/projects/p1',
    ADMIN_RE_ESTIMATE_REQUESTED: '/admin/projects/p1',
    ADMIN_CUSTOMER_SIGNED: '/admin/projects/p1',
    ADMIN_PAYMENT_RECEIVED: '/admin/payments',
    ADMIN_TRANSFER_REPORTED: '/admin/payments',
    TRANSFER_NOT_RECEIVED: '/app/payments',
    ADMIN_CR_CREATED: '/admin/projects/p1/change-requests/c1',
    CR_REJECTED: '/app/projects/p1/change-requests/c1',
    CR_PRICE_ESTIMATED: '/app/projects/p1/change-requests/c1',
    CR_HANDOVER: '/app/projects/p1/change-requests/c1',
    CR_COMPLETED: '/app/projects/p1/change-requests/c1',
    CR_CANCELLED: '/app/projects/p1/change-requests/c1',
    CR_APPENDIX_READY: '/app/projects/p1/change-requests/c1',
    ADMIN_CR_CUSTOMER_SIGNED: '/admin/projects/p1/change-requests/c1',
    ADMIN_IDENTITY_VERIFICATION_REQUIRED: '/admin/projects/p1',
    IDENTITY_VERIFIED: '/app/projects/p1',
    ADMIN_CR_VERIFICATION_REQUIRED: '/admin/projects/p1/change-requests/c1',
    CR_IDENTITY_VERIFIED: '/app/projects/p1/change-requests/c1',
    ADMIN_PAYMENT_AFTER_CANCEL: '/admin/payments',
    INVOICE_VOIDED: '/app/payments',
  }

  it.each(TYPES)('opens the page for %s', (type) => {
    expect(notificationTarget({ ...base, type, params: PARAMS[type] }, 'app')).toBe(EXPECTED[type])
  })

  it('names the CR and falls back to the project without its id', () => {
    const n = { ...base, type: 'ADMIN_CR_CREATED' as const, params: { crCode: 'CR-02' } }
    expect(notificationText(n, makeT('vi')).title).toBe('Yêu cầu thay đổi mới CR-02')
    expect(notificationText(n, makeT('en')).body).toBe('A customer submitted change request CR-02.')
    expect(notificationTarget(n, 'admin')).toBe('/admin/projects/p1')
  })

  it('opens the CR of a changed appendix, else the project (SIGNING_PROCESS_CHANGED)', () => {
    const params = { crCode: 'CR-01', changeRequestId: 'c1' }
    const n = { ...base, type: 'SIGNING_PROCESS_CHANGED' as const, params }
    expect(notificationTarget(n, 'app')).toBe('/app/projects/p1/change-requests/c1')
    expect(notificationText(n, makeT('en')).body).toContain('change request CR-01')
    expect(notificationText(n, makeT('vi')).body).toContain('CR-01')
  })

  it('handles old rows', () => {
    expect(notificationTarget(base, 'app')).toBe('/app/projects/p1')
    expect(notificationTarget(base, 'admin')).toBe('/admin/projects/p1')
    expect(notificationTarget({ ...base, projectId: null, kind: 'PAYMENT' }, 'app')).toBe(
      '/app/payments',
    )
    expect(notificationTarget({ ...base, projectId: null }, 'app')).toBeNull()
  })
})

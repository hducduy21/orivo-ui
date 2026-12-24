import { describe, expect, it } from 'vitest'
import type { InvoiceResponse, NotificationResponse, ProjectSummaryResponse } from '../api/types'
import { deriveActionItems } from './dashboardActions'
import { canMarkAsPaid, isOpenInvoice, isUnpaidInvoice } from './invoiceStatus'
import { bannerFor, payableInvoice } from './projectBanner'

const waiting = {
  id: 'i1',
  projectCode: 'P1',
  kind: 'DEPOSIT',
  status: 'AWAITING_CONFIRMATION',
} as InvoiceResponse

describe('waiting invoices (US-132)', () => {
  it('are unpaid but not payable', () => {
    expect(isOpenInvoice(waiting)).toBe(false)
    expect(isUnpaidInvoice(waiting)).toBe(true)
    expect(canMarkAsPaid(waiting)).toBe(true)
    expect(canMarkAsPaid({ status: 'CANCELLED' })).toBe(false)
    expect(canMarkAsPaid({ status: 'CANCELLED', transferReportedAt: '2026-12-24' })).toBe(true)
  })

  it('turn the project banner into a waiting one, unless another invoice can be paid', () => {
    const banner = bannerFor('BUILD', 0, payableInvoice('BUILD', 'P1', [waiting]))
    expect(banner).toEqual({ key: 'PAY_WAITING', needsAction: false, actions: [] })
    const open = { ...waiting, id: 'i2', status: 'PENDING' } as InvoiceResponse
    expect(payableInvoice('BUILD', 'P1', [waiting, open])?.id).toBe('i2')
  })

  it('leave the dashboard to-do list', () => {
    const projects = [{ id: 'p', status: 'ACTIVE', step: 'BUILD' } as ProjectSummaryResponse]
    const notices = [
      { id: 'n', type: 'INVOICE_CREATED', invoiceId: 'i1', projectId: 'p', read: false },
    ] as NotificationResponse[]
    expect(deriveActionItems(projects, notices)).toHaveLength(1)
    expect(deriveActionItems(projects, notices, {}, new Set(['i1']))).toHaveLength(0)
  })
})

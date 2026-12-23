import { describe, expect, it } from 'vitest'
import type { InvoiceResponse } from '../api/types'
import { dueSoonInvoices, isInvoiceOverdue } from './dueSoon'

const inv = (id: string, status: string, dueAt: string | null) =>
  ({ id, status, dueAt }) as InvoiceResponse

describe('dueSoonInvoices', () => {
  it('keeps only unpaid invoices, soonest due first, undated last', () => {
    const list = [
      inv('paid', 'PAID', '2026-01-01'),
      inv('none', 'PENDING', null),
      inv('late', 'PENDING', '2026-03-01'),
      inv('over', 'OVERDUE', '2026-02-01'),
    ]
    expect(dueSoonInvoices(list).map((i) => i.id)).toEqual(['over', 'late', 'none'])
  })

  it('keeps a waiting transfer in the list without calling it overdue (US-134)', () => {
    const waiting = inv('w', 'AWAITING_CONFIRMATION', '2026-01-01')
    expect(dueSoonInvoices([waiting])).toEqual([waiting])
    expect(isInvoiceOverdue(waiting)).toBe(false)
  })

  it('does not mutate its input', () => {
    const list = [inv('b', 'PENDING', '2026-03-01'), inv('a', 'PENDING', '2026-02-01')]
    dueSoonInvoices(list)
    expect(list.map((i) => i.id)).toEqual(['b', 'a'])
  })

  it('is empty without unpaid invoices', () => {
    expect(dueSoonInvoices([inv('p', 'PAID', null)])).toEqual([])
  })
})

describe('isInvoiceOverdue (BUG-111)', () => {
  const now = Date.parse('2026-12-18T05:00:00Z')
  it('flags a server OVERDUE invoice', () => {
    expect(isInvoiceOverdue(inv('a', 'OVERDUE', null), now)).toBe(true)
  })
  it('flags a pending invoice whose due day has passed (timestamp or date)', () => {
    expect(isInvoiceOverdue(inv('a', 'PENDING', '2026-11-06T05:00:00Z'), now)).toBe(true)
    expect(isInvoiceOverdue(inv('a', 'PENDING', '2026-12-17T10:00:00'), now)).toBe(true)
  })
  it('does not flag today, the future, undated or paid invoices', () => {
    expect(isInvoiceOverdue(inv('a', 'PENDING', '2026-12-18T16:59:00Z'), now)).toBe(false)
    expect(isInvoiceOverdue(inv('a', 'PENDING', '2027-01-02T05:00:00Z'), now)).toBe(false)
    expect(isInvoiceOverdue(inv('a', 'PENDING', null), now)).toBe(false)
    expect(isInvoiceOverdue(inv('a', 'PAID', '2026-01-01T00:00:00Z'), now)).toBe(false)
  })
})

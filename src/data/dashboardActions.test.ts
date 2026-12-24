import { describe, expect, it } from 'vitest'
import type { ContractDocument, NotificationResponse, ProjectSummaryResponse } from '../api/types'
import { documentStatusKey } from './contractDocuments'
import { deriveActionItems, pickFeatured } from './dashboardActions'

function project(over: Partial<ProjectSummaryResponse>): ProjectSummaryResponse {
  return {
    id: 'p1',
    name: 'Shop',
    step: 'BUILD',
    status: 'ACTIVE',
    progress: 10,
    price: 100,
    paid: 0,
    ...over,
  } as ProjectSummaryResponse
}

function notif(over: Partial<NotificationResponse>): NotificationResponse {
  return {
    id: 'n1',
    title: '',
    body: '',
    kind: 'PAYMENT',
    projectId: 'p1',
    projectName: 'Shop',
    read: false,
    createdAt: '2026-12-01T00:00:00Z',
    ...over,
  } as NotificationResponse
}

function doc(over: Partial<ContractDocument>): ContractDocument {
  return { type: 'CONTRACT', status: 'AWAITING_CUSTOMER_SIGNATURE', ...over }
}

const verifiedAt = '2026-12-01T00:00:00Z'

describe('deriveActionItems', () => {
  it('gives nothing for projects with nothing to do', () => {
    expect(deriveActionItems([project({})], [])).toEqual([])
  })

  const awaitingSign = project({ step: 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN' })

  it('offers to sign the contract once the identity is verified', () => {
    const [item] = deriveActionItems([awaitingSign], [], {
      p1: [doc({ identityVerifiedAt: verifiedAt })],
    })
    expect(item).toMatchObject({ kind: 'sign', to: '/app/projects/p1/contract' })
  })

  it('asks for the signer information while the identity is not verified', () => {
    const [item] = deriveActionItems([awaitingSign], [], { p1: [doc({})] })
    expect(item).toMatchObject({ kind: 'confirmSigner', to: '/app/projects/p1/contract' })
  })

  it('says nothing about a contract while its documents are loading', () => {
    expect(deriveActionItems([awaitingSign], [])).toEqual([])
  })

  it('links a price waiting for confirmation to the project', () => {
    const [item] = deriveActionItems([project({ step: 'CONFIRM_PRICE_WAITING_CONFIRMATION' })], [])
    expect(item).toMatchObject({ kind: 'confirmPrice', to: '/app/projects/p1' })
  })

  it('ignores cancelled projects', () => {
    const p = project({ step: 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN', status: 'CANCELLED' })
    expect(deriveActionItems([p], [notif({ type: 'INVOICE_CREATED', invoiceId: 'i1' })])).toEqual(
      [],
    )
  })

  it('shows an unread invoice notice once and links to Payments', () => {
    const list = [
      notif({ id: 'a', type: 'INVOICE_CREATED', invoiceId: 'i1' }),
      notif({ id: 'b', type: 'INVOICE_DUE_SOON', invoiceId: 'i1' }),
    ]
    const items = deriveActionItems([project({})], list)
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ kind: 'payInvoice', to: '/app/payments' })
  })

  it('drops an invoice that has a payment notice, and read notices', () => {
    const list = [
      notif({ id: 'a', type: 'INVOICE_CREATED', invoiceId: 'i1' }),
      notif({ id: 'b', type: 'PAYMENT_RECEIVED', invoiceId: 'i1', read: true }),
      notif({ id: 'c', type: 'INVOICE_CREATED', invoiceId: 'i2', read: true }),
    ]
    expect(deriveActionItems([project({})], list)).toEqual([])
  })

  it('offers to sign a verified appendix, linking to its change request', () => {
    const d = doc({
      type: 'APPENDIX',
      changeRequestId: 'c9',
      code: 'CR-01',
      identityVerifiedAt: verifiedAt,
    })
    const [item] = deriveActionItems([project({})], [], { p1: [d] })
    expect(item).toMatchObject({
      kind: 'signAppendix',
      code: 'CR-01',
      to: '/app/projects/p1/change-requests/c9',
    })
  })

  it('raises nothing from CR_APPENDIX_READY or for an appendix that cannot be signed', () => {
    const n = notif({ type: 'CR_APPENDIX_READY', params: { changeRequestId: 'c9' } })
    const appendix = (over: Partial<ContractDocument>) =>
      doc({ type: 'APPENDIX', changeRequestId: 'c9', ...over })
    const docs = [
      appendix({ status: 'AWAITING_IDENTITY_VERIFICATION' }),
      appendix({}),
      appendix({ status: 'AWAITING_ORIVO_SIGNATURE', identityVerifiedAt: verifiedAt }),
    ]
    expect(deriveActionItems([project({})], [n], { p1: docs })).toEqual([])
  })
})

describe('pickFeatured', () => {
  it('prefers a project with an action item, else the first', () => {
    const a = project({ id: 'a', name: 'A' })
    const b = project({ id: 'b', name: 'B', step: 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN' })
    expect(pickFeatured([a, b], deriveActionItems([a, b], [], { b: [] }))?.id).toBe('b')
    expect(pickFeatured([a, b], [])?.id).toBe('a')
    expect(pickFeatured([], [])).toBeUndefined()
  })
})

describe('documentStatusKey', () => {
  const status = 'AWAITING_CUSTOMER_SIGNATURE'

  it('does not say a signature is awaited before the identity is verified', () => {
    expect(documentStatusKey(doc({}))).toBe('contractDocs.status.AWAITING_SIGNER_INFO')
    expect(documentStatusKey(doc({ type: 'APPENDIX' }))).toBe(
      'contractDocs.status.AWAITING_IDENTITY_VERIFICATION',
    )
    expect(documentStatusKey(doc({ identityVerifiedAt: verifiedAt }))).toBe(
      `contractDocs.status.${status}`,
    )
  })
})

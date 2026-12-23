import { describe, expect, it } from 'vitest'
import type { ContractDocument, InvoiceResponse, ProjectStep } from '../api/types'
import { appendicesToSign, bannerFor, payableInvoice, signedContracts } from './projectBanner'
import { stageFromStep } from './projectStep'

const inv = (o: Partial<InvoiceResponse>) =>
  ({ projectCode: 'P', status: 'PENDING', kind: 'DEPOSIT', ...o }) as InvoiceResponse

describe('stage from step prefix', () => {
  it.each([
    ['REQUIREMENT_ANALYSIS', 'REQUIREMENTS'],
    ['CONFIRM_CONTRACT_GENERATING', 'CONFIRM'],
    ['BUILD', 'BUILD'],
    ['HANDOVER', 'HANDOVER'],
  ] as [ProjectStep, string][])('%s -> %s', (s, st) => expect(stageFromStep(s)).toBe(st))
})

describe('bannerFor', () => {
  it.each([
    ['REQUIREMENT_ANALYSIS', 'REQUIREMENT_ANALYSIS', false, []],
    ['CONFIRM_PRICE_ESTIMATING', 'CONFIRM_PRICE_ESTIMATING', false, []],
    [
      'CONFIRM_PRICE_WAITING_CONFIRMATION',
      'CONFIRM_PRICE_WAITING_CONFIRMATION',
      true,
      ['confirmPrice', 'reEstimate'],
    ],
    ['CONFIRM_PRICE_RE_ESTIMATE', 'CONFIRM_PRICE_RE_ESTIMATE', false, []],
    ['CONFIRM_CONTRACT_GENERATING', 'CONTRACT_GENERATING', false, []],
    ['CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION', 'CONTRACT_VERIFY', false, []],
    ['BUILD', 'BUILD', false, []],
    ['HANDOVER', 'HANDOVER', false, []],
  ] as [ProjectStep, string, boolean, string[]][])('%s', (step, key, needs, actions) => {
    expect(bannerFor(step, 0, null)).toEqual({ key, needsAction: needs, actions })
  })

  it('offers to sign only after the identity is verified', () => {
    const step = 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN'
    expect(bannerFor(step, 0, null)).toMatchObject({
      key: 'CONFIRM_SIGNER',
      actions: ['confirmSigner'],
    })
    expect(bannerFor(step, 0, null, true)).toMatchObject({ key: step, actions: ['sign'] })
  })

  it('offers appendices then payment at BUILD', () => {
    expect(bannerFor('BUILD', 2, inv({})).actions).toEqual(['signAppendices'])
    expect(bannerFor('BUILD', 0, inv({})).actions).toEqual(['pay'])
  })

  it('never offers handover confirmation buttons', () => {
    expect(bannerFor('HANDOVER', 0, null).actions).toEqual([])
    expect(bannerFor('HANDOVER', 0, inv({ kind: 'FINAL_BALANCE' })).actions).toEqual(['pay'])
  })
})

describe('payableInvoice', () => {
  it('HANDOVER only takes the final balance of this project', () => {
    const list = [
      inv({}),
      inv({ kind: 'FINAL_BALANCE', projectCode: 'X' }),
      inv({ kind: 'FINAL_BALANCE', status: 'PAID' }),
    ]
    expect(payableInvoice('HANDOVER', 'P', list)).toBeNull()
    expect(payableInvoice('BUILD', 'P', list)).toBe(list[0])
  })
})

describe('document counts', () => {
  const docs = [
    { type: 'CONTRACT', status: 'FULLY_SIGNED' },
    {
      type: 'APPENDIX',
      status: 'AWAITING_CUSTOMER_SIGNATURE',
      identityVerifiedAt: '2026-12-01T00:00:00Z',
    },
    { type: 'APPENDIX', status: 'AWAITING_CUSTOMER_SIGNATURE' },
    { type: 'APPENDIX', status: 'FULLY_SIGNED' },
  ] as ContractDocument[]
  it('counts', () => {
    expect(signedContracts(docs)).toBe(2)
    expect(appendicesToSign(docs)).toBe(1)
    expect(signedContracts(null)).toBe(0)
  })
})

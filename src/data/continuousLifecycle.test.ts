import { describe, expect, it } from 'vitest'
import type { ProjectSummaryResponse } from '../api/types'
import { canCreateChangeRequest } from './changeRequest'
import { canAdvanceProject, continuousStateText, continuousValue, stageKeysOf } from './continuous'
import { makeT } from './i18n'
import { formatMoney } from './money'
import { isHandedOver } from './projectNextAction'
import { adminProjectFlag } from './utils'

const t = makeT('en')
const project = (over: Partial<ProjectSummaryResponse> = {}) =>
  ({
    contractType: 'CONTINUOUS',
    status: 'ACTIVE',
    step: 'BUILD',
    currency: 'USD',
    price: null,
    pointRate: 2,
    paid: 0,
    billing: {
      invoiceCount: 1,
      pointsBilled: 40,
      billedAmount: 80,
      paidAmount: 30,
      outstandingAmount: 50,
    },
    ...over,
  }) as ProjectSummaryResponse

describe('continuous project rules (US-141)', () => {
  it('has no handover stage or advance at BUILD and reads "In development"', () => {
    expect(stageKeysOf(project())).toEqual(['requirements', 'confirm', 'build'])
    expect(canAdvanceProject(project())).toBe(false)
    expect(canAdvanceProject(project({ step: 'REQUIREMENT_ANALYSIS' }))).toBe(true)
    expect(canAdvanceProject(project({ contractType: null }))).toBe(true)
    expect(continuousStateText(project(), t)).toBe(t('continuous.inDevelopment'))
    expect(continuousStateText(project({ status: 'COMPLETED' }), t)).toBe(
      t('projectStatus.COMPLETED'),
    )
  })

  it('refuses change requests only for continuous projects', () => {
    expect(canCreateChangeRequest(project())).toBe(false)
    expect(canCreateChangeRequest(project({ contractType: 'FIXED_PRICE' }))).toBe(true)
  })

  it('values the list from the billed and unpaid amounts', () => {
    expect(continuousValue(project(), t)).toEqual({
      rate: t('continuous.ratePerPoint', { rate: formatMoney(2, 'USD') }),
      billed: t('continuous.value.billed', { amount: formatMoney(80, 'USD') }),
      outstanding: t('continuous.value.outstanding', { amount: formatMoney(50, 'USD') }),
    })
    expect(continuousValue(project({ pointRate: null, billing: null }), t)).toEqual({
      rate: null,
      billed: null,
      outstanding: null,
    })
  })

  it('flags by rate and outstanding amount, never by the null price', () => {
    expect(adminProjectFlag(project())).toBe('unpaid')
    expect(adminProjectFlag(project({ billing: null }))).toBeNull()
    expect(adminProjectFlag(project({ pointRate: null }))).toBe('unpriced')
  })

  it('counts a completed project as done although it stays at BUILD', () => {
    expect(isHandedOver(project({ status: 'COMPLETED' }))).toBe(true)
    expect(isHandedOver(project({ status: 'COMPLETED', contractType: null }))).toBe(false)
  })
})

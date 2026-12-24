import { describe, expect, it } from 'vitest'
import type { ProjectDetailResponse } from '../api/types'
import { orivoSignEnabled, orivoSignErrorText, showOrivoSignPanel } from './orivoSign'
import { makeT } from './i18n'

const base = {
  status: 'ACTIVE',
  step: 'CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN',
} as ProjectDetailResponse

describe('orivo sign gating', () => {
  it('shows the panel only once the customer has signed, on an active project', () => {
    expect(showOrivoSignPanel(base)).toBe(true)
    expect(showOrivoSignPanel({ ...base, step: 'CONFIRM_CONTRACT_SIGNED' })).toBe(false)
    expect(showOrivoSignPanel({ ...base, status: 'CANCELLED' })).toBe(false)
  })
  it('keeps a contract signed before the verify-first order signable at the identity step', () => {
    const step = 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION' as const
    expect(showOrivoSignPanel({ ...base, step })).toBe(false)
    const contract = { number: 'FP-1', type: 'FIXED_PRICE' as const, signPlace: 'Hue' }
    expect(showOrivoSignPanel({ ...base, step, contract })).toBe(true)
  })
  it('enables signing only after the request exists', () => {
    expect(orivoSignEnabled(base)).toBe(false)
    expect(orivoSignEnabled({ ...base, identityVerifiedAt: '2026-12-15T03:00:00Z' })).toBe(true)
  })
  it('maps codes to localized text, generic otherwise', () => {
    const t = makeT('vi')
    expect(orivoSignErrorText('IDENTITY_NOT_VERIFIED', t)).toBe(
      t('contractView.orivoSign.errors.IDENTITY_NOT_VERIFIED'),
    )
    expect(orivoSignErrorText('WHATEVER', t)).toBe(t('contractView.orivoSign.errors.generic'))
  })
})

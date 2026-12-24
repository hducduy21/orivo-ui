import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { makeT } from '../data/i18n'
import { ContractSummary } from './ContractSummary'

const t = makeT('en')

afterEach(cleanup)

describe('ContractSummary', () => {
  it('shows the contract number and sign date', () => {
    render(
      <ContractSummary
        t={t}
        contract={{ number: 'FP-2026-0001', type: 'FIXED_PRICE', signDate: '2026-01-01' }}
      />,
    )
    expect(screen.getByText('FP-2026-0001')).toBeTruthy()
    expect(screen.getByText('01/01/2026')).toBeTruthy()
  })

  it('shows a dash while there is no sign date', () => {
    render(
      <ContractSummary
        t={t}
        contract={{ number: 'FP-2026-0002', type: 'FIXED_PRICE', signDate: null }}
      />,
    )
    expect(screen.getByText('—')).toBeTruthy()
  })

  it.each([null, undefined])('renders nothing when the contract is %s', (contract) => {
    const { container } = render(<ContractSummary t={t} contract={contract} />)
    expect(container.innerHTML).toBe('')
  })
})

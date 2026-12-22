import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ContractPdfPane } from '../../components/sign/ContractPdfPane'
import { makeT } from '../../data/i18n'
import { stubCompact } from '../../test/compact'

const t = makeT('vi')

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('contract document on phones', () => {
  it('is a card with download and open, without the inline frame', () => {
    stubCompact()
    render(
      <ContractPdfPane
        pdf={{ status: 'ready', url: 'blob:x' }}
        onRetry={() => {}}
        t={t}
        title="Hợp đồng"
        notFound="nf"
        error="err"
        fileName="contract.pdf"
        number="FP-1"
      />,
    )
    expect(screen.getByText('FP-1')).toBeTruthy()
    expect(screen.getByRole('link', { name: t('sign.download') }).getAttribute('download')).toBe('contract.pdf')
    expect(screen.getByRole('link', { name: t('sign.openTab') }).getAttribute('target')).toBe('_blank')
    expect(screen.queryByTitle('Hợp đồng')).toBeNull()
  })
})

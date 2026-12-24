import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { adminApi } from '../../api/admin'
import type { ProjectCompletionBlocker, ProjectDetailResponse } from '../../api/types'
import { makeT } from '../../data/i18n'
import { formatMoney } from '../../data/money'
import { AdminLifecycleActions } from './AdminLifecycleActions'

vi.mock('../../api/admin', () => ({
  adminApi: { issueBalanceInvoice: vi.fn(), completeProject: vi.fn() },
}))

const t = makeT('en')
const onRun = vi.fn((action: () => Promise<unknown>) => void action())

function show(over: Partial<ProjectDetailResponse> = {}) {
  const project = {
    id: 'p1',
    name: 'Shop',
    step: 'HANDOVER',
    status: 'ACTIVE',
    currency: 'USD',
    completion: { ready: true, blocker: null },
    projectBalance: { amount: 500, issued: true },
    ...over,
  } as ProjectDetailResponse
  return render(<AdminLifecycleActions project={project} t={t} busy={false} onRun={onRun} />)
}

const button = (key: string) => screen.queryByRole<HTMLButtonElement>('button', { name: t(key) })

describe('AdminLifecycleActions', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(cleanup)

  it.each<ProjectCompletionBlocker>([
    'NOT_ACTIVE',
    'NOT_AT_HANDOVER',
    'BALANCE_NOT_ISSUED',
    'TRANSFER_NOT_CONFIRMED',
    'INVOICES_NOT_PAID',
  ])('disables Complete with the reason %s', (blocker) => {
    show({ completion: { ready: false, blocker } })
    expect(button('lifecycle.complete')?.disabled).toBe(true)
    expect(screen.getByText(t(`lifecycle.blocker.${blocker}`))).toBeTruthy()
    expect(screen.queryByText(t('lifecycle.ready'))).toBeNull()
  })

  it('completes only after confirmation', () => {
    show()
    expect(screen.getByText(t('lifecycle.ready'))).toBeTruthy()
    fireEvent.click(button('lifecycle.complete')!)
    expect(adminApi.completeProject).not.toHaveBeenCalled()
    const confirm = screen.getAllByRole('button', { name: t('lifecycle.complete') })[1]
    fireEvent.click(confirm)
    expect(adminApi.completeProject).toHaveBeenCalledExactlyOnceWith('p1')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('offers the balance invoice only while it is not issued', () => {
    show()
    expect(button('lifecycle.issue')).toBeNull()
    cleanup()
    show({ projectBalance: { amount: 500, issued: false } })
    fireEvent.click(button('lifecycle.issue')!)
    expect(screen.getByRole('dialog').textContent).toContain(formatMoney(500, 'USD'))
    fireEvent.click(screen.getAllByRole('button', { name: t('lifecycle.issue') })[1])
    expect(adminApi.issueBalanceInvoice).toHaveBeenCalledExactlyOnceWith('p1')
  })

  it.each([
    ['another step', { step: 'BUILD' as const }],
    ['a completed project', { status: 'COMPLETED' as const }],
    ['a cancelled project', { status: 'CANCELLED' as const }],
  ])('shows nothing for %s', (_name, over) => {
    const { container } = show({ projectBalance: { amount: 500, issued: false }, ...over })
    expect(container.innerHTML).toBe('')
  })
})

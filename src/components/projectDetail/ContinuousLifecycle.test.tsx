import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { adminApi } from '../../api/admin'
import type { ProjectDetailResponse } from '../../api/types'
import { makeT } from '../../data/i18n'
import { AdminCancelAction } from './AdminCancelAction'
import { AdminLifecycleActions } from './AdminLifecycleActions'
import { ProjectDetailTabs } from './ProjectDetailTabs'
import { hiddenTabsFor } from './tabs'

vi.mock('../../api/admin', () => ({
  adminApi: { completeProject: vi.fn(), cancelProject: vi.fn(), invoices: vi.fn() },
}))

const t = makeT('en')
const onRun = vi.fn((action: () => Promise<unknown>) => void action())

const project = (over: Partial<ProjectDetailResponse> = {}) =>
  ({
    id: 'p1',
    name: 'Shop',
    code: 'ORV-1',
    contractType: 'CONTINUOUS',
    step: 'BUILD',
    status: 'ACTIVE',
    currency: 'USD',
    completion: { ready: true, blocker: null },
    projectBalance: null,
    billing: { invoiceCount: 0 },
    ...over,
  }) as ProjectDetailResponse

const button = (key: string) => screen.queryByRole<HTMLButtonElement>('button', { name: t(key) })

describe('continuous lifecycle actions (US-141)', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(cleanup)

  const open = (over: Partial<ProjectDetailResponse> = {}) => {
    render(<AdminLifecycleActions project={project(over)} t={t} busy={false} onRun={onRun} />)
    fireEvent.click(button('lifecycle.complete')!)
    return screen.getAllByRole<HTMLButtonElement>('button', { name: t('lifecycle.complete') })[1]
  }

  it('completes at BUILD with no invoice only after the extra confirmation', () => {
    const confirm = open()
    expect(button('lifecycle.issue')).toBeNull()
    expect(screen.getByRole('alert').textContent).toBe(t('continuous.complete.noInvoice'))
    expect(confirm.disabled).toBe(true)
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(confirm)
    expect(adminApi.completeProject).toHaveBeenCalledExactlyOnceWith('p1')
  })

  it('needs no extra confirmation once an invoice exists', () => {
    const confirm = open({ billing: { invoiceCount: 2 } as ProjectDetailResponse['billing'] })
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(confirm.disabled).toBe(false)
  })

  it('says period invoices stay payable when cancelling, without reading invoices', () => {
    render(
      <AdminCancelAction
        project={project()}
        t={t}
        busy={false}
        onDone={vi.fn()}
        onError={vi.fn()}
      />,
    )
    fireEvent.click(button('projectCancel.action')!)
    expect(screen.getByRole('dialog').textContent).toContain(t('continuous.cancel.body'))
    expect(adminApi.invoices).not.toHaveBeenCalled()
  })

  it('has no change request tab', () => {
    render(
      <ProjectDetailTabs
        active="info"
        onSelect={vi.fn()}
        t={t}
        hidden={hiddenTabsFor(true)}
        panels={{ info: null, contract: null, progress: null, 'change-requests': null }}
      />,
    )
    expect(screen.getAllByRole('tab')).toHaveLength(3)
    expect(screen.queryByRole('tab', { name: t('projectTabs.change-requests') })).toBeNull()
  })
})

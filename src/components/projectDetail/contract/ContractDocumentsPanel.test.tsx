import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { changeRequestsApi } from '../../../api/changeRequests'
import { projectsApi } from '../../../api/projects'
import type {
  ChangeRequestDetail,
  ContractDocument,
  ProjectDetailResponse,
} from '../../../api/types'
import { makeT } from '../../../data/i18n'
import { ContractDocumentsPanel } from './ContractDocumentsPanel'

vi.mock('../../../api/projects', () => ({ projectsApi: { contractDocuments: vi.fn() } }))
vi.mock('../../../api/changeRequests', () => ({
  changeRequestsApi: { get: vi.fn(), appendix: vi.fn(), downloadAppendix: vi.fn() },
}))
vi.mock('../ContractPanel', () => ({
  ContractPanel: () => <div>main contract pane</div>,
}))
vi.mock('../../changeRequests/AppendixSection', () => ({
  AppendixSection: ({ cr }: { cr: ChangeRequestDetail }) => <div>appendix pdf {cr.code}</div>,
}))

const t = makeT('en')
const ok = <T,>(data: T) => ({ success: true, message: '', data })
const project = { id: 'p1', step: 'BUILD', contractAvailable: true } as ProjectDetailResponse
const contract: ContractDocument = {
  type: 'CONTRACT',
  code: 'FP-2026-0001',
  status: 'FULLY_SIGNED',
  generatedAt: '2026-12-01T00:00:00Z',
}
const appendix: ContractDocument = {
  type: 'APPENDIX',
  changeRequestId: 'c1',
  code: 'CR-01',
  title: 'Loyalty points',
  status: 'AWAITING_CUSTOMER_SIGNATURE',
  identityVerifiedAt: '2026-12-01T00:00:00Z',
}
const cr = {
  id: 'c1',
  code: 'CR-01',
  step: 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN',
  status: 'ACTIVE',
  appendixAvailable: true,
  projectCancelled: false,
} as ChangeRequestDetail

function show(docs: ContractDocument[], area: 'app' | 'admin' = 'app') {
  vi.mocked(projectsApi.contractDocuments).mockResolvedValue(ok(docs))
  vi.mocked(changeRequestsApi.get).mockResolvedValue(ok(cr))
  render(
    <MemoryRouter>
      <ContractDocumentsPanel
        project={project}
        isOwner={area === 'app'}
        t={t}
        onChanged={vi.fn()}
      />
    </MemoryRouter>,
  )
}

beforeEach(() => vi.resetAllMocks())
afterEach(cleanup)

describe('ContractDocumentsPanel (US-61)', () => {
  it('lists the contract first with statuses, selects it and opens an appendix on click', async () => {
    show([contract, appendix])
    expect(await screen.findByText('main contract pane')).toBeTruthy()
    const list = within(screen.getByRole('list', { name: t('contractDocs.list') }))
    const rows = list.getAllByRole('button')
    expect(rows[0].textContent).toContain(t('contractDocs.main'))
    expect(rows[0].textContent).toContain(t('contractDocs.status.FULLY_SIGNED'))
    expect(rows[0].getAttribute('aria-current')).toBe('true')
    expect(rows[1].textContent).toContain('CR-01: Loyalty points')
    expect(rows[1].textContent).toContain(t('contractDocs.status.AWAITING_CUSTOMER_SIGNATURE'))
    fireEvent.click(rows[1])
    expect(await screen.findByText('appendix pdf CR-01')).toBeTruthy()
    expect(screen.queryByText('main contract pane')).toBeNull()
    expect(rows[1].getAttribute('aria-current')).toBe('true')
    expect(changeRequestsApi.get).toHaveBeenCalledWith('c1')
  })

  it('selects the first appendix when there is no contract', async () => {
    show([appendix])
    expect(await screen.findByText('appendix pdf CR-01')).toBeTruthy()
  })

  it('shows the contract pane (empty state) when nothing is listed', async () => {
    show([])
    expect(await screen.findByText('main contract pane')).toBeTruthy()
    expect(screen.queryByRole('list', { name: t('contractDocs.list') })).toBeNull()
  })

  it('retries after a load error and keeps the list usable when an appendix fails', async () => {
    vi.mocked(projectsApi.contractDocuments).mockRejectedValueOnce(new Error('boom'))
    vi.mocked(projectsApi.contractDocuments).mockResolvedValue(ok([contract, appendix]))
    vi.mocked(changeRequestsApi.get).mockRejectedValue(new Error('boom'))
    render(
      <MemoryRouter>
        <ContractDocumentsPanel project={project} isOwner t={t} onChanged={vi.fn()} />
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByRole('button', { name: t('common.retry') }))
    fireEvent.click(await screen.findByRole('button', { name: /CR-01/ }))
    expect(await screen.findByText(t('contractDocs.appendixError'))).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('contractDocs.main')) }))
    expect(await screen.findByText('main contract pane')).toBeTruthy()
  })
})

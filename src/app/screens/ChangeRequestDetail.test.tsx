import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { changeRequestsApi } from '../../api/changeRequests'
import type { ChangeRequestDetail } from '../../api/types'
import { makeT } from '../../data/i18n'
import { ScreenChangeRequestDetail } from './ChangeRequestDetail'

vi.mock('../../api/changeRequests', () => ({
  changeRequestsApi: { get: vi.fn(), attachment: vi.fn() },
}))

const t = makeT('en')
const cr: ChangeRequestDetail = {
  id: 'c1',
  projectId: 'p1',
  projectCode: 'PRJ-1',
  projectName: 'Shop',
  code: 'CR-01',
  title: 'Export to Excel',
  description: 'line 1\nline 2',
  step: 'REQUIREMENT_ANALYSIS',
  status: 'ACTIVE',
  currency: 'VND',
  price: null,
  deposit: 0,
  createdAt: '2026-12-10T08:00:00Z',
  projectCancelled: false,
  attachments: [
    { id: 'a1', name: 'spec.pdf', contentType: 'application/pdf', kind: 'pdf', fileSize: 2048 },
  ],
}
const resolve = (data: Partial<ChangeRequestDetail> = {}) =>
  vi
    .mocked(changeRequestsApi.get)
    .mockResolvedValue({ success: true, message: '', data: { ...cr, ...data } })
const reject = (status: number) =>
  vi
    .mocked(changeRequestsApi.get)
    .mockRejectedValue({ isAxiosError: true, response: { status, data: {} } })

function renderAt(path = '/app/projects/p1/change-requests/c1') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/app/projects/:projectId/change-requests/:crId"
          element={<ScreenChangeRequestDetail t={t} area="app" />}
        />
      </Routes>
    </MemoryRouter>,
  )
}
const loaded = () => screen.findByRole('heading', { level: 2, name: 'Export to Excel' })

describe('ScreenChangeRequestDetail', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
  })
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('shows the content, amounts and the action slot', async () => {
    resolve()
    renderAt()
    await loaded()
    expect(screen.getByText(/line 1/).textContent).toBe('line 1\nline 2')
    expect(screen.getByText(t('cr.notPriced'))).toBeTruthy()
    expect(screen.getByText('0 VND')).toBeTruthy()
    expect(screen.getByTestId('cr-actions')).toBeTruthy()
    expect(screen.queryByRole('note')).toBeNull()
  })

  it('shows its own stage and step (US-64)', async () => {
    resolve({ step: 'CONFIRM_PRICE_ESTIMATING' })
    renderAt()
    await loaded()
    const stage = screen.getByRole('region', { name: t('dash.currentStage') })
    expect(stage.textContent).toContain(t('step.CONFIRM_PRICE_ESTIMATING'))
    expect(stage.textContent).toContain(t('stage.confirm'))
  })

  it('freezes a CR of a cancelled project', async () => {
    resolve({ projectCancelled: true })
    renderAt()
    await loaded()
    expect(screen.getByRole('note').textContent).toBe(t('cr.detail.frozen'))
    expect(screen.queryByTestId('cr-actions')).toBeNull()
  })

  it.each([
    [{ status: 'REJECTED' as const, rejectionReason: 'Out of budget' }, 'Out of budget'],
    [
      { status: 'CANCELLED' as const, cancelReason: 'Withdrawn by customer' },
      t('cr.detail.withdrawn'),
    ],
  ])('shows why a closed CR ended and has no actions', async (data, reason) => {
    resolve(data)
    renderAt()
    await loaded()
    expect(screen.getByText(reason)).toBeTruthy()
    expect(screen.queryByTestId('cr-actions')).toBeNull()
  })

  it('renders access denied on 403 and not found on 404', async () => {
    reject(403)
    renderAt()
    expect(await screen.findByText(t('accessDenied.title'))).toBeTruthy()
    cleanup()
    reject(404)
    renderAt()
    expect(await screen.findByText(t('cr.detail.notFound'))).toBeTruthy()
  })

  it('treats a CR of another project as not found', async () => {
    resolve()
    renderAt('/app/projects/p2/change-requests/c1')
    expect(await screen.findByText(t('cr.detail.notFound'))).toBeTruthy()
  })

  it('offers a retry on other failures', async () => {
    reject(500)
    renderAt()
    const retry = await screen.findByRole('button', { name: t('common.retry') })
    resolve()
    fireEvent.click(retry)
    expect(await loaded()).toBeTruthy()
  })

  it('downloads an attachment through the authenticated client', async () => {
    resolve()
    vi.mocked(changeRequestsApi.attachment).mockResolvedValue(new Blob(['%PDF']))
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    renderAt()
    await loaded()
    fireEvent.click(
      screen.getByRole('button', {
        name: t('cr.attachments.downloadFile', { name: 'spec.pdf' }),
      }),
    )
    await waitFor(() => expect(click).toHaveBeenCalled())
    expect(changeRequestsApi.attachment).toHaveBeenCalledWith('c1', 'a1')
    expect(vi.mocked(URL.createObjectURL).mock.calls[0][0]).toHaveProperty(
      'type',
      'application/pdf',
    )
  })

  it('opens an attachment in a tab, and maps a blob error body', async () => {
    resolve()
    const tab = { opener: {}, location: { href: '' }, close: vi.fn() }
    vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window)
    vi.mocked(changeRequestsApi.attachment).mockResolvedValueOnce(new Blob(['%PDF']))
    renderAt()
    await loaded()
    const open = screen.getByRole('button', {
      name: t('cr.attachments.openFile', { name: 'spec.pdf' }),
    })
    fireEvent.click(open)
    await waitFor(() => expect(tab.location.href).toBe('blob:x'))
    expect(tab.opener).toBeNull()

    vi.mocked(changeRequestsApi.attachment).mockRejectedValueOnce({
      response: { data: new Blob([JSON.stringify({ code: 'STORAGE_OBJECT_NOT_FOUND' })]) },
    })
    await waitFor(() => expect(open).toHaveProperty('disabled', false))
    fireEvent.click(open)
    expect((await screen.findByRole('alert')).textContent).toBe(
      t('cr.attachments.errors.STORAGE_OBJECT_NOT_FOUND'),
    )
    expect(tab.close).toHaveBeenCalled()
  })
})

describe('change request of a paused project (US-124)', () => {
  beforeEach(() => vi.resetAllMocks())
  afterEach(cleanup)

  it('is read-only with a note', async () => {
    resolve({ projectStatus: 'PAUSED' })
    renderAt()
    await loaded()
    expect(screen.getByRole('note').textContent).toBe(t('pause.crNote'))
    expect(screen.queryByTestId('cr-actions')).toBeNull()
  })
})

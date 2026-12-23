import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { changeRequestsApi } from '../../api/changeRequests'
import type { ChangeRequestDetail } from '../../api/types'
import { makeT } from '../../data/i18n'
import { ScreenChangeRequestDetail } from './ChangeRequestDetail'

vi.mock('../../api/changeRequests', () => ({
  changeRequestsApi: { get: vi.fn(), verifyIdentity: vi.fn() },
}))

const cr = {
  id: 'c1',
  code: 'CR-1',
  projectId: 'p1',
  title: 'Export',
  description: 'Text',
  status: 'ACTIVE',
  step: 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION',
  price: 100,
  deposit: 0,
  currency: 'VND',
  createdAt: '2026-12-01T00:00:00',
  attachments: [],
  appendixAvailable: false,
} as unknown as ChangeRequestDetail

const en = makeT('en')
const vi_ = makeT('vi')

const screenOf = (t: typeof en) => (
  <MemoryRouter initialEntries={['/admin/projects/p1/change-requests/c1']}>
    <Routes>
      <Route
        path="/admin/projects/:projectId/change-requests/:crId"
        element={<ScreenChangeRequestDetail t={t} area="admin" />}
      />
    </Routes>
  </MemoryRouter>
)
const buttons = (t: typeof en) =>
  screen.queryAllByRole('button', { name: t('contractView.identity.button') })

function submitDialog() {
  fireEvent.change(screen.getByLabelText(`${en('contractView.identity.method')} *`), {
    target: { value: 'OTHER' },
  })
  fireEvent.change(screen.getByLabelText(`${en('contractView.identity.note')} *`), {
    target: { value: 'ok' },
  })
  fireEvent.click(screen.getByRole('button', { name: en('contractView.identity.confirm') }))
}

describe('ScreenChangeRequestDetail identity verification (BUG-089)', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(changeRequestsApi.get).mockResolvedValue({ success: true, message: '', data: cr })
  })
  afterEach(cleanup)

  it('keeps one button through language switches and errors, then one verified line', async () => {
    vi.mocked(changeRequestsApi.verifyIdentity)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue({
        success: true,
        message: '',
        data: { ...cr, identityVerifiedAt: '2026-12-02T00:00:00' },
      })
    const view = render(screenOf(en))
    await waitFor(() => expect(buttons(en)).toHaveLength(1))
    view.rerender(screenOf(vi_))
    view.rerender(screenOf(en))
    expect(buttons(en)).toHaveLength(1)
    expect(buttons(vi_)).toHaveLength(0)

    fireEvent.click(buttons(en)[0])
    submitDialog()
    await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(1))
    expect(buttons(en)).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: en('contractView.identity.confirm') }))
    await waitFor(() => expect(buttons(en)).toHaveLength(0))
    view.rerender(screenOf(vi_))
    view.rerender(screenOf(en))
    expect(
      screen.getAllByRole('status').filter((n) => n.textContent?.startsWith('Identity verified')),
    ).toHaveLength(1)
    expect(changeRequestsApi.verifyIdentity).toHaveBeenCalledTimes(2)
  })
})

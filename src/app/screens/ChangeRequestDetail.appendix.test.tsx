import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { changeRequestsApi } from '../../api/changeRequests'
import type { ChangeRequestDetail, ProjectStep } from '../../api/types'
import { makeT } from '../../data/i18n'
import { ScreenChangeRequestDetail } from './ChangeRequestDetail'

vi.mock('../../api/changeRequests', () => ({
  changeRequestsApi: {
    get: vi.fn(),
    generateAppendix: vi.fn(),
    appendix: vi.fn(),
    customerSign: vi.fn(),
    requestSignCode: vi.fn(),
    verifyIdentity: vi.fn(),
  },
}))

const t = makeT('en')
const cr: ChangeRequestDetail = {
  id: 'c1',
  projectId: 'p1',
  projectCode: 'PRJ-1',
  projectName: 'Shop',
  code: 'CR-01',
  title: 'Export to Excel',
  description: 'd',
  step: 'CONFIRM_CONTRACT_GENERATING',
  status: 'ACTIVE',
  currency: 'VND',
  price: 100,
  deposit: 0,
  createdAt: '2026-12-10T08:00:00Z',
  projectCancelled: false,
  attachments: [],
}
const ok = (data: Partial<ChangeRequestDetail> = {}) => ({
  success: true,
  message: '',
  data: { ...cr, ...data },
})
const failure = (code: string, status = 400) => ({
  isAxiosError: true,
  response: { status, data: { code, message: 'raw backend text' } },
})
const load = (data: Partial<ChangeRequestDetail> = {}) =>
  vi.mocked(changeRequestsApi.get).mockResolvedValue(ok(data))
const ready = {
  step: 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN' as ProjectStep,
  identityVerifiedAt: '2026-12-17T00:00:00Z',
  appendixAvailable: true,
}

async function renderAs(area: 'app' | 'admin') {
  render(
    <MemoryRouter initialEntries={[`/${area}/projects/p1/change-requests/c1`]}>
      <Routes>
        <Route
          path={`/${area}/projects/:projectId/change-requests/:crId`}
          element={<ScreenChangeRequestDetail t={t} area={area} />}
        />
      </Routes>
    </MemoryRouter>,
  )
  await screen.findAllByRole('heading', { level: 2 })
}
const button = (key: string) => screen.queryByRole('button', { name: t(key) })
const click = (key: string) => fireEvent.click(screen.getByRole('button', { name: t(key) }))

beforeEach(() => {
  vi.resetAllMocks()
  URL.createObjectURL = vi.fn(() => 'blob:appendix')
  URL.revokeObjectURL = vi.fn()
  vi.mocked(changeRequestsApi.appendix).mockResolvedValue(new Blob(['%PDF']))
})
afterEach(cleanup)

describe('appendix (US-27)', () => {
  it('shows the owner a failed message (no retry) when generation did not complete', async () => {
    load()
    await renderAs('app')
    expect(screen.getByText(t('cr.appendix.failedTitle'))).toBeTruthy()
    expect(screen.getByText(t('cr.appendix.failedOwner'))).toBeTruthy()
    expect(screen.queryByText(t('cr.appendix.generatingOwner'))).toBeNull()
    expect(button('cr.appendix.retry')).toBeNull()
    expect(button('cr.appendix.refresh')).toBeTruthy()
  })

  it('shows the owner a waiting state without retry', async () => {
    load({ step: 'CONFIRM_PRICE_CONFIRMED' })
    await renderAs('app')
    expect(screen.getByText(t('cr.appendix.generating'))).toBeTruthy()
    expect(button('cr.appendix.retry')).toBeNull()
    expect(changeRequestsApi.appendix).not.toHaveBeenCalled()
    click('cr.appendix.refresh')
    await waitFor(() => expect(changeRequestsApi.get).toHaveBeenCalledTimes(2))
  })

  it('lets an admin retry and then shows the fetched PDF', async () => {
    load()
    vi.mocked(changeRequestsApi.generateAppendix).mockResolvedValue(ok(ready))
    await renderAs('admin')
    click('cr.appendix.retry')
    const frame = await screen.findByTitle(t('cr.appendix.title'))
    expect(frame.getAttribute('src')).toBe('blob:appendix')
    expect(changeRequestsApi.generateAppendix).toHaveBeenCalledWith('c1')
    expect(changeRequestsApi.appendix).toHaveBeenCalledWith('c1')
    expect(button('cr.appendix.retry')).toBeNull()
  })

  it.each(['CONTRACT_GENERATION_FAILED', 'APPENDIX_TEMPLATE_MISSING', 'INVALID_STEP'])(
    'shows a localized %s after a failed retry',
    async (code) => {
      load()
      vi.mocked(changeRequestsApi.generateAppendix).mockRejectedValue(failure(code, 500))
      await renderAs('admin')
      click('cr.appendix.retry')
      expect((await screen.findByRole('alert')).textContent).toBe(t(`cr.actions.errors.${code}`))
    },
  )

  it.each(['app', 'admin'] as const)('shows the viewer to %s on a closed CR', async (area) => {
    load({ ...ready, status: 'CANCELLED' })
    await renderAs(area)
    expect(await screen.findByTitle(t('cr.appendix.title'))).toBeTruthy()
  })

  it('reports a failed PDF fetch and retries', async () => {
    load(ready)
    vi.mocked(changeRequestsApi.appendix).mockRejectedValueOnce(new Error('x'))
    await renderAs('app')
    expect(await screen.findByText(t('cr.appendix.error'))).toBeTruthy()
    click('common.retry')
    expect(await screen.findByTitle(t('cr.appendix.title'))).toBeTruthy()
  })
})

describe('owner signs the appendix (US-28)', () => {
  const sign = () => screen.getByRole('button', { name: t('signCode.send') })
  const confirm = () =>
    within(screen.getByRole('dialog')).getByRole('button', { name: t('cr.sign.title') })

  /** Asks for the code, types it and confirms. */
  async function confirmWithCode() {
    fireEvent.click(sign())
    await screen.findByRole('dialog')
    fireEvent.change(screen.getByLabelText(t('signCode.label')), { target: { value: '048213' } })
    fireEvent.click(confirm())
  }
  const agree = () => screen.getByRole('checkbox', { name: t('cr.sign.agree') })
  const place = () => screen.getByRole('textbox', { name: `${t('contractView.sign.place')} *` })

  function draw() {
    const canvas = screen.getByRole('img', { name: t('contractView.sign.canvas') })
    const pointer = (type: string, x: number) =>
      fireEvent(
        canvas,
        Object.assign(new MouseEvent(type, { bubbles: true, clientX: x, button: 0 }), {
          pointerId: 1,
        }),
      )
    pointer('pointerdown', 1)
    pointer('pointermove', 20)
    pointer('pointerup', 20)
  }

  beforeEach(() => {
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      clearRect: vi.fn(),
    })) as unknown as HTMLCanvasElement['getContext']
    HTMLCanvasElement.prototype.toDataURL = vi.fn(() => 'data:image/png;base64,AAA')
    vi.mocked(changeRequestsApi.requestSignCode).mockResolvedValue({
      success: true,
      message: '',
      data: {
        maskedEmail: 'n***@example.com',
        expiresAt: '2030-01-01T00:10:00Z',
        resendAvailableAt: '2030-01-01T00:01:00Z',
      },
    })
  })

  async function fill(value = '  Đà Nẵng  ') {
    await screen.findByTitle(t('cr.appendix.title'))
    draw()
    fireEvent.click(agree())
    fireEvent.change(place(), { target: { value } })
  }

  it('enables Sign only with a drawing, the agreement and a valid place', async () => {
    load(ready)
    await renderAs('app')
    await screen.findByTitle(t('cr.appendix.title'))
    expect(sign()).toHaveProperty('disabled', true)
    draw()
    expect(sign()).toHaveProperty('disabled', true)
    fireEvent.click(agree())
    expect(sign()).toHaveProperty('disabled', true)
    fireEvent.change(place(), { target: { value: '   ' } })
    expect(screen.getByRole('alert').textContent).toBe(t('contractView.sign.placeError.required'))
    fireEvent.change(place(), { target: { value: 'x'.repeat(31) } })
    expect(sign()).toHaveProperty('disabled', true)
    fireEvent.change(place(), { target: { value: 'Hà Nội' } })
    expect(sign()).toHaveProperty('disabled', false)
    click('contractView.sign.clear')
    expect(sign()).toHaveProperty('disabled', true)
  })

  it('sends the payload and shows awaiting the Orivo signature with the new PDF', async () => {
    load(ready)
    vi.mocked(changeRequestsApi.customerSign).mockResolvedValue(
      ok({
        ...ready,
        step: 'CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN',
        customerSignedAt: '2026-12-17T01:00:00Z',
      }),
    )
    await renderAs('app')
    await fill()
    await confirmWithCode()
    await waitFor(() => expect(changeRequestsApi.appendix).toHaveBeenCalledTimes(2))
    expect(changeRequestsApi.requestSignCode).toHaveBeenCalledWith('c1')
    expect(changeRequestsApi.customerSign).toHaveBeenCalledWith('c1', {
      signatureImage: 'AAA',
      agreed: true,
      signPlace: 'Đà Nẵng',
      otpCode: '048213',
    })
    expect(screen.getAllByRole('status').map((n) => n.textContent)).toContain(
      t('step.CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN'),
    )
    expect(screen.queryByRole('checkbox')).toBeNull()
    // BUG-127: a success state replaces the signing form.
    expect(screen.getByTestId('appendix-sign-success').textContent).toContain(
      t('cr.sign.successTitle'),
    )
  })

  it.each([
    'INVALID_SIGNATURE',
    'INVALID_SIGN_PLACE',
    'SIGN_PLACEHOLDER_NOT_FOUND',
    'APPENDIX_NOT_FOUND',
    'CONTRACT_SIGNING_FAILED',
  ])('shows a localized %s', async (code) => {
    load(ready)
    vi.mocked(changeRequestsApi.customerSign).mockRejectedValue(failure(code))
    await renderAs('app')
    await fill()
    await confirmWithCode()
    expect((await screen.findByRole('alert')).textContent).toBe(t(`cr.sign.errors.${code}`))
    expect(sign()).toHaveProperty('disabled', false)
  })

  it.each(['INVALID_STEP', 'CHANGE_REQUEST_CLOSED', 'PROJECT_CANCELLED'])(
    'reloads after %s',
    async (code) => {
      load(ready)
      vi.mocked(changeRequestsApi.customerSign).mockRejectedValue(failure(code))
      await renderAs('app')
      await fill()
      await confirmWithCode()
      expect((await screen.findByRole('alert')).textContent).toBe(t(`cr.actions.errors.${code}`))
      await waitFor(() => expect(changeRequestsApi.get).toHaveBeenCalledTimes(2))
    },
  )

  it('refuses a code of another document and keeps the appendix open (US-120)', async () => {
    load(ready)
    vi.mocked(changeRequestsApi.customerSign).mockRejectedValue(failure('SIGN_CODE_VOID'))
    await renderAs('app')
    await fill()
    await confirmWithCode()
    expect(await screen.findByText(t('signCode.errors.SIGN_CODE_VOID'))).toBeTruthy()
    expect(screen.getByRole('dialog')).toBeTruthy()
    await waitFor(() => expect(changeRequestsApi.get).toHaveBeenCalledTimes(2))
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it('reloads when a withdrawn CR refuses the code request', async () => {
    load(ready)
    vi.mocked(changeRequestsApi.requestSignCode).mockRejectedValue(failure('CHANGE_REQUEST_CLOSED'))
    await renderAs('app')
    await fill()
    fireEvent.click(sign())
    expect((await screen.findByRole('alert')).textContent).toBe(
      t('cr.actions.errors.CHANGE_REQUEST_CLOSED'),
    )
    expect(screen.queryByRole('dialog')).toBeNull()
    await waitFor(() => expect(changeRequestsApi.get).toHaveBeenCalledTimes(2))
  })

  it('offers no signing before the identity is verified', async () => {
    load({ ...ready, identityVerifiedAt: null })
    await renderAs('app')
    await screen.findByTitle(t('cr.appendix.title'))
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.getAllByRole('status').map((n) => n.textContent)).toContain(
      t('step.CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION'),
    )
  })

  it('keeps withdraw available while waiting for the Orivo signature', async () => {
    load({ ...ready, step: 'CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN' })
    await renderAs('app')
    expect(button('cr.actions.withdraw')).toBeTruthy()
    expect(screen.queryByRole('checkbox')).toBeNull()
  })

  it('has no signing panel for admins', async () => {
    load(ready)
    await renderAs('admin')
    await screen.findByTitle(t('cr.appendix.title'))
    expect(screen.queryByRole('checkbox')).toBeNull()
  })
})

describe('identity verification (US-29)', () => {
  const waiting = {
    step: 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION' as ProjectStep,
  }
  const verified = { ...waiting, identityVerifiedAt: '2026-12-17T02:00:00Z' }
  const verify = () => button('contractView.identity.button')
  const badge = () => screen.queryByText(/Identity verified/)
function submitDialog() {
  fireEvent.change(screen.getByLabelText(`${t('contractView.identity.method')} *`), {
    target: { value: 'PHONE_CALL' },
  })
  fireEvent.change(screen.getByLabelText(`${t('contractView.identity.note')} *`), {
    target: { value: 'Called' },
  })
  fireEvent.click(screen.getByRole('button', { name: t('contractView.identity.confirm') }))
}

  it('gives the owner a read-only status', async () => {
    load(waiting)
    await renderAs('app')
    expect(screen.getAllByRole('status').map((n) => n.textContent)).toContain(
      t(`step.${waiting.step}`),
    )
    expect(verify()).toBeNull()
  })

  it('verifies once on a double click and shows the time', async () => {
    load(waiting)
    vi.mocked(changeRequestsApi.verifyIdentity).mockResolvedValue(ok(verified))
    await renderAs('admin')
    fireEvent.click(verify()!)
    submitDialog()
    await waitFor(() => expect(badge()).toBeTruthy())
    expect(changeRequestsApi.verifyIdentity).toHaveBeenCalledTimes(1)
    expect(changeRequestsApi.verifyIdentity).toHaveBeenCalledWith('c1', {
      method: 'PHONE_CALL',
      note: 'Called',
      documentRevision: 0,
    })
    expect(verify()).toBeNull()
  })

  it.each([
    { ...verified },
    { ...verified, step: 'CONFIRM_CONTRACT_SIGNED' as ProjectStep },
    { ...verified, status: 'CANCELLED' as const },
  ])('keeps the verified time: %o', async (data) => {
    load(data)
    await renderAs('admin')
    expect(badge()).toBeTruthy()
    expect(verify()).toBeNull()
  })

  it.each([
    { ...waiting, status: 'REJECTED' as const },
    { ...waiting, projectCancelled: true },
    { step: 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN' as ProjectStep },
  ])('offers no button: %o', async (data) => {
    load(data)
    await renderAs('admin')
    expect(verify()).toBeNull()
  })

  it.each(['INVALID_STEP', 'CHANGE_REQUEST_CLOSED', 'PROJECT_CANCELLED', 'DOCUMENT_CHANGED'])(
    'reloads after %s',
    async (code) => {
      load(waiting)
      vi.mocked(changeRequestsApi.verifyIdentity).mockRejectedValue(failure(code))
      await renderAs('admin')
      fireEvent.click(verify()!)
      submitDialog()
      expect((await screen.findByRole('alert')).textContent).toBe(t(`cr.actions.errors.${code}`))
      await waitFor(() => expect(changeRequestsApi.get).toHaveBeenCalledTimes(2))
    },
  )

  it('shows a generic error and allows another try', async () => {
    load(waiting)
    vi.mocked(changeRequestsApi.verifyIdentity).mockRejectedValue(failure('BOOM', 500))
    await renderAs('admin')
    fireEvent.click(verify()!)
    submitDialog()
    expect((await screen.findByRole('alert')).textContent).toBe(t('cr.actions.errors.generic'))
    expect(
      screen.getByRole('button', { name: t('contractView.identity.confirm') }),
    ).toHaveProperty('disabled', false)
  })
})

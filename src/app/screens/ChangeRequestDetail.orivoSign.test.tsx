import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { changeRequestsApi } from '../../api/changeRequests'
import type { ChangeRequestDetail } from '../../api/types'
import { makeT } from '../../data/i18n'
import { ScreenChangeRequestDetail } from './ChangeRequestDetail'

vi.mock('../../api/changeRequests', () => ({
  changeRequestsApi: {
    get: vi.fn(),
    appendix: vi.fn(),
    downloadAppendix: vi.fn(),
    verifyIdentity: vi.fn(),
    orivoSign: vi.fn(),
  },
}))

const t = makeT('en')
const AT = '2026-12-15T03:00:00Z'
const cr: ChangeRequestDetail = {
  id: 'c1',
  projectId: 'p1',
  projectCode: 'PRJ-1',
  projectName: 'Shop',
  code: 'CR-01',
  title: 'Export to Excel',
  description: 'd',
  step: 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION',
  status: 'ACTIVE',
  currency: 'VND',
  price: 100,
  deposit: 40,
  createdAt: '2026-12-10T08:00:00Z',
  projectCancelled: false,
  attachments: [],
  appendixAvailable: true,
}
const signed: Partial<ChangeRequestDetail> = {
  step: 'BUILD',
  identityVerifiedAt: AT,
  orivoSignedAt: AT,
  depositInvoice: {
    id: 'i1',
    invoiceNumber: 'INV-2026-0007',
    amount: 40,
    status: 'PENDING',
    dueAt: '2026-12-30T03:00:00Z',
  },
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

class TestPointerEvent extends MouseEvent {
  pointerId: number
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init)
    this.pointerId = init.pointerId ?? 0
  }
}
const signButton = () =>
  screen.queryByRole<HTMLButtonElement>('button', { name: t('contractView.orivoSign.submit') })
function draw() {
  const canvas = screen.getByRole('img', { name: t('contractView.sign.canvas') })
  fireEvent.pointerDown(canvas, { pointerId: 1, button: 0, clientX: 5, clientY: 5 })
  fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 40, clientY: 30 })
  fireEvent.pointerUp(canvas, { pointerId: 1 })
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal('PointerEvent', TestPointerEvent)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    clearRect: vi.fn(),
  } as unknown as ReturnType<HTMLCanvasElement['getContext']>)
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,AAA')
  URL.createObjectURL = vi.fn(() => 'blob:appendix')
  URL.revokeObjectURL = vi.fn()
  vi.mocked(changeRequestsApi.appendix).mockResolvedValue(new Blob(['%PDF']))
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Orivo signature of the appendix (US-30)', () => {
  it('is offered only after the owner signed', async () => {
    load()
    await renderAs('admin')
    expect(signButton()).toBeNull()
    cleanup()
    load({ step: 'CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN', identityVerifiedAt: AT })
    await renderAs('admin')
    expect(signButton()).not.toBeNull()
  })

  it('keeps an appendix signed before this order: disabled until verified, then enabled', async () => {
    load({ customerSignedAt: AT })
    vi.mocked(changeRequestsApi.verifyIdentity).mockResolvedValue(
      ok({ customerSignedAt: AT, identityVerifiedAt: AT }),
    )
    await renderAs('admin')
    expect(screen.getByText(t('contractView.orivoSign.waiting'))).toBeTruthy()
    expect(signButton()!.disabled).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: t('contractView.identity.button') }))
    fireEvent.change(screen.getByLabelText(`${t('contractView.identity.method')} *`), {
      target: { value: 'VIDEO_CALL' },
    })
    fireEvent.change(screen.getByLabelText(`${t('contractView.identity.note')} *`), {
      target: { value: 'ok' },
    })
    fireEvent.click(screen.getByRole('button', { name: t('contractView.identity.confirm') }))
    await waitFor(() => expect(screen.queryByText(t('contractView.orivoSign.waiting'))).toBeNull())
    draw()
    expect(signButton()!.disabled).toBe(false)
    expect(changeRequestsApi.get).toHaveBeenCalledTimes(1)
  })

  it('signs and shows the signed state with the deposit invoice and payments link', async () => {
    load({ step: 'CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN', identityVerifiedAt: AT })
    vi.mocked(changeRequestsApi.orivoSign).mockResolvedValue(ok(signed))
    await renderAs('admin')
    draw()
    fireEvent.click(signButton()!)
    expect(await screen.findByText('INV-2026-0007')).toBeTruthy()
    expect(changeRequestsApi.orivoSign).toHaveBeenCalledWith('c1', { signatureImage: 'AAA' })
    expect(signButton()).toBeNull()
    const link = screen.getByRole('link', { name: t('cr.orivoSign.payments') })
    expect(link.getAttribute('href')).toBe('/admin/payments')
  })

  it('shows the owner the signed state and no signing control', async () => {
    load(signed)
    await renderAs('app')
    expect(screen.getByText('INV-2026-0007')).toBeTruthy()
    expect(signButton()).toBeNull()
    const link = screen.getByRole('link', { name: t('cr.orivoSign.payments') })
    expect(link.getAttribute('href')).toBe('/app/payments')
  })

  it.each([
    'INVALID_SIGNATURE',
    'SIGN_PLACEHOLDER_NOT_FOUND',
    'APPENDIX_NOT_FOUND',
    'CONTRACT_SIGNING_FAILED',
    'generic',
  ])('shows a localized message for %s', async (code) => {
    load({ step: 'CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN', identityVerifiedAt: AT })
    vi.mocked(changeRequestsApi.orivoSign).mockRejectedValue(failure(code))
    await renderAs('admin')
    draw()
    fireEvent.click(signButton()!)
    expect(await screen.findByText(t(`cr.orivoSign.errors.${code}`))).toBeTruthy()
    expect(screen.queryByText('raw backend text')).toBeNull()
    expect(changeRequestsApi.get).toHaveBeenCalledTimes(1)
  })

  it.each(['IDENTITY_NOT_VERIFIED', 'INVALID_STEP', 'CHANGE_REQUEST_CLOSED', 'PROJECT_CANCELLED'])(
    'shows %s and reloads the CR',
    async (code) => {
      load({ step: 'CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN', identityVerifiedAt: AT })
      vi.mocked(changeRequestsApi.orivoSign).mockRejectedValue(failure(code))
      await renderAs('admin')
      draw()
      fireEvent.click(signButton()!)
      expect(await screen.findByText(t(`cr.actions.errors.${code}`))).toBeTruthy()
      await waitFor(() => expect(changeRequestsApi.get).toHaveBeenCalledTimes(2))
    },
  )
})

describe('appendix download (US-30)', () => {
  const download = () => screen.getByRole('button', { name: t('cr.appendix.download') })

  it.each(['app', 'admin'] as const)('downloads with the fallback name (%s)', async (area) => {
    load(signed)
    let name = ''
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      name = this.download
    })
    vi.mocked(changeRequestsApi.downloadAppendix).mockResolvedValue({
      blob: new Blob(['%PDF']),
      disposition: null,
    })
    await renderAs(area)
    fireEvent.click(download())
    await waitFor(() => expect(name).toBe('PRJ-1-CR-01-appendix.pdf'))
    expect(changeRequestsApi.downloadAppendix).toHaveBeenCalledWith('c1')
  })

  it('uses the server file name', async () => {
    load()
    let name = ''
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      name = this.download
    })
    vi.mocked(changeRequestsApi.downloadAppendix).mockResolvedValue({
      blob: new Blob(['%PDF']),
      disposition: 'attachment; filename="server.pdf"',
    })
    await renderAs('app')
    fireEvent.click(download())
    await waitFor(() => expect(name).toBe('server.pdf'))
  })

  it('maps a download error from the blob body', async () => {
    load()
    vi.mocked(changeRequestsApi.downloadAppendix).mockRejectedValue({
      isAxiosError: true,
      response: { status: 404, data: new Blob([JSON.stringify({ code: 'APPENDIX_NOT_FOUND' })]) },
    })
    await renderAs('app')
    fireEvent.click(download())
    expect(await screen.findByText(t('cr.appendix.downloadErrors.APPENDIX_NOT_FOUND'))).toBeTruthy()
  })

  it('is absent without an appendix', async () => {
    load({ appendixAvailable: false })
    await renderAs('app')
    expect(screen.queryByRole('button', { name: t('cr.appendix.download') })).toBeNull()
  })
})

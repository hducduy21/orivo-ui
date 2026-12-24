import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { adminApi } from '../api/admin'
import type { ProjectDetailResponse } from '../api/types'
import { makeT } from '../data/i18n'
import { OrivoSignPanel } from './OrivoSignPanel'

vi.mock('../api/admin', () => ({ adminApi: { orivoSign: vi.fn() } }))

const t = makeT('en')
const AT = '2026-12-15T03:00:00Z'
const sign = vi.mocked(adminApi.orivoSign)
const onUpdated = vi.fn()

function project(extra: Partial<ProjectDetailResponse> = {}): ProjectDetailResponse {
  return {
    id: 'p1',
    status: 'ACTIVE',
    step: 'CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN',
    ...extra,
  } as ProjectDetailResponse
}

class TestPointerEvent extends MouseEvent {
  pointerId: number
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init)
    this.pointerId = init.pointerId ?? 0
  }
}

const canvas = () => screen.getByRole('img', { name: t('contractView.sign.canvas') })
const button = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: t('contractView.orivoSign.submit') })

function draw() {
  fireEvent.pointerDown(canvas(), { pointerId: 1, button: 0, clientX: 5, clientY: 5 })
  fireEvent.pointerMove(canvas(), { pointerId: 1, clientX: 40, clientY: 30 })
  fireEvent.pointerUp(canvas(), { pointerId: 1 })
}

function renderPanel(p = project({ identityVerifiedAt: AT })) {
  return render(<OrivoSignPanel project={p} t={t} onUpdated={onUpdated} />)
}

describe('OrivoSignPanel', () => {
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
  })
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('renders nothing outside the identity step or for a non-active project', () => {
    const { container, rerender } = renderPanel(project({ step: 'BUILD' }))
    expect(container.innerHTML).toBe('')
    rerender(
      <OrivoSignPanel project={project({ status: 'CANCELLED' })} t={t} onUpdated={onUpdated} />,
    )
    expect(container.innerHTML).toBe('')
  })

  it('is disabled with a hint until the identity is verified', () => {
    renderPanel(project())
    expect(screen.getByText(t('contractView.orivoSign.waiting'))).toBeTruthy()
    draw()
    expect(button().disabled).toBe(true)
  })

  it('counts a stroke released away from its last move, but not a tap in place (BUG-096)', () => {
    renderPanel()
    fireEvent.pointerDown(canvas(), { pointerId: 1, button: 0, clientX: 5, clientY: 5 })
    fireEvent.pointerUp(canvas(), { pointerId: 1, clientX: 5, clientY: 5 })
    expect(button().disabled).toBe(true)
    fireEvent.pointerDown(canvas(), { pointerId: 1, button: 0, clientX: 5, clientY: 5 })
    fireEvent.pointerUp(canvas(), { pointerId: 1, clientX: 80, clientY: 60 })
    expect(button().disabled).toBe(false)
  })

  it('blocks an empty drawing and enables after drawing', () => {
    renderPanel()
    expect(button().disabled).toBe(true)
    draw()
    expect(button().disabled).toBe(false)
  })

  it('sends the PNG without the prefix and reports the refreshed project', async () => {
    const updated = project({ step: 'BUILD' })
    sign.mockResolvedValue({ success: true, message: '', data: updated })
    renderPanel()
    draw()
    fireEvent.click(button())
    await waitFor(() => expect(onUpdated).toHaveBeenCalledWith(updated))
    expect(sign).toHaveBeenCalledWith('p1', { signatureImage: 'AAA' })
  })

  it('shows a localized message by code and reloads on a stale step', async () => {
    sign.mockRejectedValue({
      isAxiosError: true,
      response: { data: { code: 'INVALID_STEP', message: 'raw backend text' } },
    })
    renderPanel()
    draw()
    fireEvent.click(button())
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe(t('contractView.orivoSign.errors.INVALID_STEP'))
    expect(onUpdated).toHaveBeenCalledWith()
  })

  it('falls back to the generic message for an unknown failure', async () => {
    sign.mockRejectedValue(new Error('boom'))
    renderPanel()
    draw()
    fireEvent.click(button())
    expect((await screen.findByRole('alert')).textContent).toBe(
      t('contractView.orivoSign.errors.generic'),
    )
    expect(onUpdated).not.toHaveBeenCalled()
  })
})

describe('OrivoSignPanel gate (US-23-FE-3)', () => {
  afterEach(() => cleanup())

  it('enables without reload once the project arrives verified', () => {
    const { rerender } = renderPanel(project())
    expect(screen.getByText(t('contractView.orivoSign.waiting')).textContent).toBe(
      "Verify the customer's identity first",
    )
    rerender(
      <OrivoSignPanel project={project({ identityVerifiedAt: AT })} t={t} onUpdated={onUpdated} />,
    )
    expect(screen.queryByText(t('contractView.orivoSign.waiting'))).toBeNull()
  })

  it('maps IDENTITY_NOT_VERIFIED and reloads the project', async () => {
    vi.stubGlobal('PointerEvent', TestPointerEvent)
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      clearRect: vi.fn(),
    } as unknown as ReturnType<HTMLCanvasElement['getContext']>)
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,AAA')
    sign.mockRejectedValue({
      isAxiosError: true,
      response: { data: { code: 'IDENTITY_NOT_VERIFIED', message: 'raw' } },
    })
    onUpdated.mockClear()
    renderPanel()
    draw()
    fireEvent.click(button())
    expect((await screen.findByRole('alert')).textContent).toBe(
      t('contractView.orivoSign.errors.IDENTITY_NOT_VERIFIED'),
    )
    expect(onUpdated).toHaveBeenCalledWith()
  })
})

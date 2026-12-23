import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { projectsApi } from '../api/projects'
import type { ProjectDetailResponse } from '../api/types'
import { makeT } from '../data/i18n'
import { SigningControls } from './SigningControls'

vi.mock('../api/projects', () => ({ projectsApi: { customerSign: vi.fn() } }))

const t = makeT('en')
const ctx = {
  beginPath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  stroke: vi.fn(),
  clearRect: vi.fn(),
}
const ok = { success: true, message: '', data: {} as ProjectDetailResponse }

const rejection = (message: string, fieldErrors?: Record<string, string>) => ({
  isAxiosError: true,
  response: { status: 400, data: { message, data: { fieldErrors } } },
})

const onSigned = vi.fn()
const onStale = vi.fn()

function renderControls(ready = true) {
  render(
    <SigningControls projectId="p1" ready={ready} t={t} onSigned={onSigned} onStale={onStale} />,
  )
}

const canvas = () => screen.getByRole('img', { name: t('contractView.sign.canvas') })
const signButton = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: t('sign.submitContract') })
const place = () => screen.getByLabelText<HTMLInputElement>(`${t('contractView.sign.place')} *`)
const agree = () => screen.getByRole<HTMLInputElement>('checkbox')

function draw(pointerType = 'mouse') {
  fireEvent.pointerDown(canvas(), { pointerId: 1, pointerType, button: 0, clientX: 5, clientY: 5 })
  fireEvent.pointerMove(canvas(), { pointerId: 1, pointerType, clientX: 40, clientY: 30 })
  fireEvent.pointerUp(canvas(), { pointerId: 1, pointerType })
}

function fill() {
  draw()
  fireEvent.change(place(), { target: { value: ' Đà Nẵng ' } })
  fireEvent.click(agree())
}

class TestPointerEvent extends MouseEvent {
  pointerId: number
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init)
    this.pointerId = init.pointerId ?? 0
  }
}

describe('SigningControls', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.stubGlobal('PointerEvent', TestPointerEvent)
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      ctx as unknown as ReturnType<HTMLCanvasElement['getContext']>,
    )
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,AAA')
  })
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('is disabled with a hint until the signer information is ready', () => {
    renderControls(false)
    expect(screen.getByText(t('contractView.sign.locked'))).toBeTruthy()
    expect(place().disabled).toBe(true)
    expect(agree().disabled).toBe(true)
    draw()
    expect(ctx.stroke).not.toHaveBeenCalled()
    expect(signButton().disabled).toBe(true)
  })

  it('does not count a tap as a signature, and Clear empties the canvas again', () => {
    renderControls()
    fireEvent.change(place(), { target: { value: 'Hue' } })
    fireEvent.click(agree())
    fireEvent.pointerDown(canvas(), { pointerId: 1, button: 0, clientX: 5, clientY: 5 })
    fireEvent.pointerUp(canvas(), { pointerId: 1, clientX: 5, clientY: 5 })
    expect(signButton().disabled).toBe(true)

    draw('touch')
    expect(signButton().disabled).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: t('contractView.sign.clear') }))
    expect(ctx.clearRect).toHaveBeenCalled()
    expect(signButton().disabled).toBe(true)
  })

  it('sends the payload once and stays locked after success', async () => {
    vi.mocked(projectsApi.customerSign).mockResolvedValue(ok)
    renderControls()
    fill()
    fireEvent.click(signButton())
    fireEvent.click(screen.getByRole('button', { name: t('contractView.sign.submitting') }))
    await waitFor(() => expect(onSigned).toHaveBeenCalledTimes(1))
    expect(projectsApi.customerSign).toHaveBeenCalledTimes(1)
    expect(projectsApi.customerSign).toHaveBeenCalledWith('p1', {
      signatureImage: 'AAA',
      agreed: true,
      signPlace: 'Đà Nẵng',
    })
    expect(signButton().disabled).toBe(true)
  })

  it.each([
    [
      'Signer information must be submitted and the contract regenerated before signing',
      'errorSignerInfo',
    ],
    ['The signature is invalid or the agreement was not accepted', 'errorSignature'],
    ['The place of signing is invalid or cannot be printed', 'errorPlace'],
    ['A signing placeholder is missing in the contract PDF', 'errorPlaceholder'],
  ])('maps "%s" and allows a retry', async (message, key) => {
    vi.mocked(projectsApi.customerSign)
      .mockRejectedValueOnce(rejection(message))
      .mockResolvedValue(ok)
    renderControls()
    fill()
    fireEvent.click(signButton())
    expect(await screen.findByText(t(`contractView.sign.${key}`))).toBeTruthy()
    fireEvent.click(signButton())
    await waitFor(() => expect(onSigned).toHaveBeenCalled())
  })

  it('shows a server field error under the place until it is edited', async () => {
    vi.mocked(projectsApi.customerSign).mockRejectedValue(
      rejection('The place of signing is invalid or cannot be printed', {
        signPlace: 'cannot be printed',
      }),
    )
    renderControls()
    fill()
    fireEvent.click(signButton())
    expect(await screen.findByText('cannot be printed')).toBeTruthy()
    expect(place().getAttribute('aria-invalid')).toBe('true')
    fireEvent.change(place(), { target: { value: 'Hue' } })
    expect(screen.queryByText('cannot be printed')).toBeNull()
  })

  it('limits the place to 30 characters', () => {
    renderControls()
    expect(place().maxLength).toBe(30)
  })

  it('reports a moved-on step to the screen', async () => {
    vi.mocked(projectsApi.customerSign).mockRejectedValue(
      rejection("This action is not allowed at the project's current step"),
    )
    renderControls()
    fill()
    fireEvent.click(signButton())
    await waitFor(() =>
      expect(onStale).toHaveBeenCalledWith(t('contractView.sign.errorInvalidStep')),
    )
  })

  it('keeps Enter in the place input from submitting the surrounding form', () => {
    renderControls()
    expect(fireEvent.keyDown(place(), { key: 'Enter' })).toBe(false)
  })

  it('explains a signature refused because the project is paused (US-124)', async () => {
    vi.mocked(projectsApi.customerSign).mockRejectedValue(rejection('The project is paused'))
    renderControls()
    fill()
    fireEvent.click(signButton())
    await waitFor(() => expect(onStale).toHaveBeenCalledWith(t('pause.errorPaused')))
  })
})

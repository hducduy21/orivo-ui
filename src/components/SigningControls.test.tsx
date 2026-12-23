import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { projectsApi } from '../api/projects'
import type { ProjectDetailResponse } from '../api/types'
import { makeT } from '../data/i18n'
import { SigningControls } from './SigningControls'

vi.mock('../api/projects', () => ({
  projectsApi: { customerSign: vi.fn(), requestSignCode: vi.fn() },
}))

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
const sendButton = () => screen.getByRole<HTMLButtonElement>('button', { name: t('signCode.send') })
const confirmButton = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: t('sign.submitContract') })
const codeInput = () => screen.getByLabelText<HTMLInputElement>(t('signCode.label'))
const sentCode = (seconds = 60) => ({
  success: true,
  message: '',
  data: {
    maskedEmail: 'n***@example.com',
    expiresAt: new Date(Date.now() + 600_000).toISOString(),
    resendAvailableAt: new Date(Date.now() + seconds * 1000).toISOString(),
  },
})
const coded = (
  code: string,
  data: object | null = null,
  status = 400,
  headers: Record<string, string> = {},
) => ({
  isAxiosError: true,
  response: { status, headers, data: { code, message: 'backend text', data } },
})

/** Fills nothing: asks for the code, types it and confirms. */
async function sign(code = '048213') {
  fireEvent.click(sendButton())
  await screen.findByRole('dialog')
  fireEvent.change(codeInput(), { target: { value: code } })
  fireEvent.click(confirmButton())
}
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
    vi.mocked(projectsApi.requestSignCode).mockImplementation(async () => sentCode())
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
    expect(sendButton().disabled).toBe(true)
  })

  it('does not count a tap as a signature, and Clear empties the canvas again', () => {
    renderControls()
    fireEvent.change(place(), { target: { value: 'Hue' } })
    fireEvent.click(agree())
    fireEvent.pointerDown(canvas(), { pointerId: 1, button: 0, clientX: 5, clientY: 5 })
    fireEvent.pointerUp(canvas(), { pointerId: 1, clientX: 5, clientY: 5 })
    expect(sendButton().disabled).toBe(true)

    draw('touch')
    expect(sendButton().disabled).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: t('contractView.sign.clear') }))
    expect(ctx.clearRect).toHaveBeenCalled()
    expect(sendButton().disabled).toBe(true)
  })

  it('emails a code, then signs once with it and stays locked', async () => {
    vi.mocked(projectsApi.customerSign).mockResolvedValue(ok)
    renderControls()
    fill()
    fireEvent.click(sendButton())
    fireEvent.click(screen.getByRole('button', { name: t('signCode.sending') }))
    await screen.findByRole('dialog')
    expect(projectsApi.requestSignCode).toHaveBeenCalledTimes(1)
    expect(screen.getByText(t('signCode.sent', { email: 'n***@example.com' }))).toBeTruthy()
    expect(projectsApi.customerSign).not.toHaveBeenCalled()

    expect(confirmButton().disabled).toBe(true)
    fireEvent.change(codeInput(), { target: { value: '048 213' } })
    fireEvent.keyDown(codeInput(), { key: 'Enter' })
    fireEvent.keyDown(codeInput(), { key: 'Enter' })
    await waitFor(() => expect(onSigned).toHaveBeenCalledTimes(1))
    expect(projectsApi.customerSign).toHaveBeenCalledTimes(1)
    expect(projectsApi.customerSign).toHaveBeenCalledWith('p1', {
      signatureImage: 'AAA',
      agreed: true,
      signPlace: 'Đà Nẵng',
      otpCode: '048213',
    })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(sendButton().disabled).toBe(true)
  })

  it('says what is still missing before a code can be sent (BUG-153)', () => {
    renderControls()
    const reason = () =>
      document.getElementById(sendButton().getAttribute('aria-describedby') ?? '')
    const missing = (...items: string[]) =>
      t('signCode.missing.intro', {
        items: items.map((item) => t(`signCode.missing.${item}`)).join(', '),
      })
    expect(reason()?.textContent).toBe(missing('signature', 'place', 'agreement'))
    draw()
    fireEvent.click(agree())
    fireEvent.change(place(), { target: { value: '   ' } })
    expect(reason()?.textContent).toBe(missing('place'))
    fireEvent.change(place(), { target: { value: 'Hue' } })
    expect(reason()).toBeNull()
  })

  it.each([
    ['12345', 'incomplete'],
    ['      ', 'incomplete'],
    ['12a456', 'digits'],
    ['1234567', 'tooLong'],
  ])('keeps the code %j as typed and says why it cannot be used (BUG-153)', async (value, key) => {
    renderControls()
    fill()
    fireEvent.click(sendButton())
    await screen.findByRole('dialog')
    fireEvent.change(codeInput(), { target: { value } })
    expect(codeInput().value).toBe(value)
    expect(screen.getByText(t(`signCode.input.${key}`))).toBeTruthy()
    expect(codeInput().getAttribute('aria-invalid')).toBe(key === 'incomplete' ? null : 'true')
    expect(confirmButton().disabled).toBe(true)
    fireEvent.keyDown(codeInput(), { key: 'Enter' })
    expect(projectsApi.customerSign).not.toHaveBeenCalled()
  })

  it('counts down the resend and reopens the dialog without a second email', async () => {
    renderControls()
    fill()
    fireEvent.click(sendButton())
    await screen.findByRole('dialog')
    const resend = screen.getByRole<HTMLButtonElement>('button', {
      name: t('signCode.resendIn', { n: 60 }),
    })
    expect(resend.disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: t('signCode.cancel') }))
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(sendButton())
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(projectsApi.requestSignCode).toHaveBeenCalledTimes(1)
  })

  it('sends a new code once the countdown is over', async () => {
    vi.useFakeTimers()
    try {
      renderControls()
      fill()
      await act(async () => {
        fireEvent.click(sendButton())
      })
      for (let i = 0; i < 61; i += 1) {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(1000)
        })
      }
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: t('signCode.resend') }))
      })
      expect(projectsApi.requestSignCode).toHaveBeenCalledTimes(2)
      expect(screen.getByText(t('signCode.newSent'))).toBeTruthy()
    } finally {
      vi.useRealTimers()
    }
  })

  it('honours Retry-After when a code was sent a moment ago', async () => {
    vi.mocked(projectsApi.requestSignCode).mockRejectedValue(
      coded('SIGN_CODE_COOLDOWN', null, 429, { 'retry-after': '42' }),
    )
    renderControls()
    fill()
    fireEvent.click(sendButton())
    await screen.findByRole('dialog')
    expect(screen.getByText(t('signCode.sentUnknown'))).toBeTruthy()
    expect(screen.getByText(t('signCode.recent'))).toBeTruthy()
    expect(screen.getByRole('button', { name: t('signCode.resendIn', { n: 42 }) })).toBeTruthy()
  })

  it.each([
    ['MAIL_NOT_AVAILABLE', {}, () => t('signCode.errors.MAIL_NOT_AVAILABLE')],
    ['SIGN_CODE_SEND_FAILED', {}, () => t('signCode.errors.SIGN_CODE_SEND_FAILED')],
    [
      'TOO_MANY_REQUESTS',
      { 'retry-after': '600' },
      () => t('signCode.errors.tooManyWait', { n: 10 }),
    ],
    ['INTERNAL_ERROR', {}, () => t('signCode.errors.send')],
  ])('explains why no code was sent: %s', async (code, headers, text) => {
    vi.mocked(projectsApi.requestSignCode).mockRejectedValue(coded(code, null, 400, headers))
    renderControls()
    fill()
    fireEvent.click(sendButton())
    expect((await screen.findByRole('alert')).textContent).toBe(text())
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(sendButton().disabled).toBe(false)
  })

  it('reloads when the document changed while the code was requested', async () => {
    vi.mocked(projectsApi.requestSignCode).mockRejectedValue(coded('DOCUMENT_CHANGED', null, 409))
    renderControls()
    fill()
    fireEvent.click(sendButton())
    expect(await screen.findByText(t('signCode.errors.DOCUMENT_CHANGED'))).toBeTruthy()
    expect(onStale).toHaveBeenCalledWith('')
  })

  it('reports a moved-on project instead of opening the dialog', async () => {
    vi.mocked(projectsApi.requestSignCode).mockRejectedValue(coded('PROJECT_PAUSED'))
    renderControls()
    fill()
    fireEvent.click(sendButton())
    await waitFor(() => expect(onStale).toHaveBeenCalledWith(t('pause.errorPaused')))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shows the tries left, then asks for a new code after the last one', async () => {
    vi.mocked(projectsApi.customerSign)
      .mockRejectedValueOnce(coded('SIGN_CODE_INVALID', { attemptsLeft: 4 }))
      .mockRejectedValueOnce(coded('SIGN_CODE_INVALID', { attemptsLeft: 0 }))
    renderControls()
    fill()
    await sign()
    expect(await screen.findByText(t('signCode.errors.attempts', { n: 4 }))).toBeTruthy()
    expect(codeInput().value).toBe('')
    fireEvent.change(codeInput(), { target: { value: '111111' } })
    fireEvent.click(confirmButton())
    expect(await screen.findByText(t('signCode.errors.noAttempts'))).toBeTruthy()
    fireEvent.change(codeInput(), { target: { value: '222222' } })
    expect(confirmButton().disabled).toBe(true)
    expect(onStale).not.toHaveBeenCalled()
  })

  it.each([
    ['SIGN_CODE_EXPIRED', 0],
    ['SIGN_CODE_VOID', 1],
  ])('asks for a new code on %s', async (code, reloads) => {
    vi.mocked(projectsApi.customerSign).mockRejectedValue(coded(code))
    renderControls()
    fill()
    await sign()
    expect(await screen.findByText(t(`signCode.errors.${code}`))).toBeTruthy()
    fireEvent.change(codeInput(), { target: { value: '222222' } })
    expect(confirmButton().disabled).toBe(true)
    expect(onStale).toHaveBeenCalledTimes(reloads)
  })

  it('keeps the dialog and the code usable after a server failure', async () => {
    vi.mocked(projectsApi.customerSign)
      .mockRejectedValueOnce(rejection('Failed to apply the signature to the contract'))
      .mockResolvedValue(ok)
    renderControls()
    fill()
    await sign()
    expect(await screen.findByText(t('contractView.sign.errorFailed'))).toBeTruthy()
    expect(codeInput().value).toBe('048213')
    fireEvent.click(confirmButton())
    await waitFor(() => expect(onSigned).toHaveBeenCalled())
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
    await sign()
    expect(await screen.findByText(t(`contractView.sign.${key}`))).toBeTruthy()
    if (screen.queryByRole('dialog')) fireEvent.click(confirmButton())
    else await sign()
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
    await sign()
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
    await sign()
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
    await sign()
    await waitFor(() => expect(onStale).toHaveBeenCalledWith(t('pause.errorPaused')))
  })
})

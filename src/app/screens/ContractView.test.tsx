import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { projectsApi } from '../../api/projects'
import { userApi } from '../../api/user'
import type { ProjectDetailResponse, UserProfileResponse } from '../../api/types'
import { makeT } from '../../data/i18n'
import { ScreenContractView } from './ContractView'

const auth = vi.hoisted(() => ({ role: 'CUSTOMER' }))
vi.mock('../../auth/AuthContext', () => ({ useAuth: () => ({ session: { role: auth.role } }) }))
vi.mock('../../api/projects', () => ({
  projectsApi: {
    get: vi.fn(),
    contract: vi.fn(),
    regenerateContract: vi.fn(),
    customerSign: vi.fn(),
    requestSignCode: vi.fn(),
  },
}))
vi.mock('../../api/user', () => ({ userApi: { profile: vi.fn() } }))

const t = makeT('en')
const signer = {
  name: 'Nguyen Van A',
  idType: 'CCCD' as const,
  idNumber: '001203004567',
  phone: '0912345678',
  email: 'a@example.com',
  address: '1 Le Loi',
}

const ok = <T,>(data: T) => ({ success: true, message: '', data })

function detail(submitted: boolean) {
  return ok({
    id: 'p1',
    status: 'ACTIVE',
    step: 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN',
    contractAvailable: true,
    contract: {
      number: 'FP-2026-0001',
      type: 'FIXED_PRICE',
      generatedAt: submitted ? '2026-01-01T00:00:00Z' : null,
      signerInfoSubmittedAt: submitted ? '2026-01-01T00:00:00Z' : null,
      signer: submitted ? signer : null,
    },
  } as ProjectDetailResponse)
}

/** Signer information sent; the admin has not verified the identity yet. */
function waiting() {
  const d = detail(true)
  d.data.step = 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION'
  return d
}

/** Identity verified: the owner may sign. */
function verified() {
  const d = detail(true)
  d.data.identityVerifiedAt = '2026-01-02T00:00:00Z'
  return d
}

function rejection(status: number, message: string, fieldErrors?: Record<string, string>) {
  return { isAxiosError: true, response: { status, data: { message, data: { fieldErrors } } } }
}

function renderView(tr = t) {
  render(
    <MemoryRouter initialEntries={['/app/projects/p1/contract']}>
      <Routes>
        <Route path="/app/projects/:id/contract" element={<ScreenContractView t={tr} />} />
      </Routes>
    </MemoryRouter>,
  )
}

const input = (field: string) =>
  screen.getByLabelText<HTMLInputElement>(`${t(`contractView.field.${field}`)} *`)
const type = (field: string, value: string) => fireEvent.change(input(field), { target: { value } })
const button = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: t('sign.sendForVerification') })

async function fill() {
  await screen.findByRole('button', { name: t('sign.sendForVerification') })
  type('idNumber', signer.idNumber)
  type('address', signer.address)
}

describe('ScreenContractView', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    auth.role = 'CUSTOMER'
    URL.createObjectURL = vi.fn(() => 'blob:contract')
    URL.revokeObjectURL = vi.fn()
    vi.mocked(projectsApi.get).mockResolvedValue(detail(false))
    vi.mocked(projectsApi.contract).mockResolvedValue(new Blob(['%PDF']))
    vi.mocked(userApi.profile).mockResolvedValue(
      ok({
        fullName: signer.name,
        phone: signer.phone,
        email: signer.email,
      } as UserProfileResponse),
    )
  })
  afterEach(cleanup)

  it('shows the PDF without a panel to an admin', async () => {
    auth.role = 'ADMIN'
    renderView()
    expect((await screen.findByTitle(t('contractView.title'))).getAttribute('src')).toBe(
      'blob:contract',
    )
    await screen.findByText('FP-2026-0001')
    expect(screen.queryByRole('form')).toBeNull()
    expect(userApi.profile).not.toHaveBeenCalled()
  })

  it('shows the not-found state on 404', async () => {
    vi.mocked(projectsApi.contract).mockRejectedValue(rejection(404, 'Contract not found'))
    renderView()
    expect(await screen.findByText(t('contractView.notFound'))).toBeTruthy()
  })

  it('retries a failed PDF load', async () => {
    auth.role = 'ADMIN'
    vi.mocked(projectsApi.contract).mockRejectedValueOnce(rejection(500, 'boom'))
    renderView()
    fireEvent.click(await screen.findByRole('button', { name: t('common.retry') }))
    expect(await screen.findByTitle(t('contractView.title'))).toBeTruthy()
  })

  it('keeps the back link and the edit button 44 px high and the page inputs 16 px on phones (BUG-129, BUG-130)', async () => {
    vi.mocked(projectsApi.get).mockResolvedValue(verified())
    renderView()
    const edit = await screen.findByRole('button', { name: t('sign.edit') })
    expect(edit.className).toContain('min-h-11')
    expect(screen.getByRole('link', { name: t('contractView.back') }).className).toContain('min-h-11')
    expect(edit.closest('.v2-mobile-16')).not.toBeNull()
  })

  it('hides the CCCD rule hint but keeps its validation (BUG-122)', async () => {
    renderView()
    await screen.findByRole('button', { name: t('sign.sendForVerification') })
    expect(screen.queryByText(t('contractView.idHint.CCCD'))).toBeNull()
    fireEvent.change(input('idNumber'), { target: { value: '123' } })
    expect(screen.getByText(t('contractView.error.cccd'))).toBeTruthy()
  })

  it('sends the information, then waits for the verification with no sign action', async () => {
    vi.mocked(projectsApi.get).mockResolvedValueOnce(detail(false)).mockResolvedValue(waiting())
    vi.mocked(projectsApi.regenerateContract).mockResolvedValue(waiting())
    renderView()
    await screen.findByRole('button', { name: t('sign.sendForVerification') })
    expect(input('name').value).toBe(signer.name)
    expect(button().disabled).toBe(true)
    await fill()
    expect(button().disabled).toBe(false)
    expect(screen.getByText(t('sign.step', { n: 1 }))).toBeTruthy()

    fireEvent.click(button())
    expect(await screen.findByText(t('sign.waitingBody'))).toBeTruthy()
    expect(projectsApi.regenerateContract).toHaveBeenCalledWith('p1', signer)
    await waitFor(() => expect(projectsApi.contract).toHaveBeenCalledTimes(2))
    expect(projectsApi.get).toHaveBeenCalledTimes(2)
    expect(screen.getByText(/Nguyen Van A, CCCD 001203004567\./)).toBeTruthy()
    expect(screen.queryByRole('img', { name: t('contractView.sign.canvas') })).toBeNull()
    expect(screen.queryByRole('button', { name: t('signCode.send') })).toBeNull()

    // Still editable before signing, without a re-verification warning.
    fireEvent.click(screen.getByRole('button', { name: t('sign.edit') }))
    expect(input('address').value).toBe(signer.address)
    expect(screen.queryByText(t('sign.reverifyWarning'))).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: t('sign.keepCurrent') }))
    expect(screen.getByText(t('sign.waitingBody'))).toBeTruthy()
  })

  it('warns before changing verified information and waits again after sending it', async () => {
    const again = waiting()
    again.data.contract!.generatedAt = '2026-01-03T00:00:00Z'
    vi.mocked(projectsApi.get).mockResolvedValueOnce(verified()).mockResolvedValue(again)
    vi.mocked(projectsApi.regenerateContract).mockResolvedValue(again)
    renderView()
    expect(await screen.findByText(t('sign.step', { n: 2 }))).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: t('sign.edit') }))
    expect(screen.getByRole('note').textContent).toBe(t('sign.reverifyWarning'))
    expect(screen.queryByRole('button', { name: t('signCode.send') })).toBeNull()
    type('address', '2 Tran Phu')
    fireEvent.click(button())
    expect(await screen.findByText(t('sign.waitingBody'))).toBeTruthy()
    expect(projectsApi.regenerateContract).toHaveBeenCalledWith('p1', {
      ...signer,
      address: '2 Tran Phu',
    })
  })

  it('locks the signer information once the customer has signed', async () => {
    const signed = verified()
    signed.data.step = 'CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN'
    signed.data.contract!.signPlace = 'Hue'
    vi.mocked(projectsApi.get).mockResolvedValue(signed)
    renderView()
    expect(await screen.findByText(t('step.CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN'))).toBeTruthy()
    expect(screen.queryByRole('form')).toBeNull()
    expect(screen.queryByRole('button', { name: t('sign.edit') })).toBeNull()
  })

  it('shows the success panel with the 50% deposit from the API after signing', async () => {
    const signed = verified()
    signed.data.price = 1000000
    signed.data.currency = 'VND'
    vi.mocked(projectsApi.get).mockResolvedValue(signed)
    vi.mocked(projectsApi.customerSign).mockResolvedValue(ok(signed.data))
    vi.stubGlobal(
      'PointerEvent',
      class extends MouseEvent {
        pointerId: number
        constructor(type: string, init: PointerEventInit = {}) {
          super(type, init)
          this.pointerId = init.pointerId ?? 0
        }
      },
    )
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      clearRect: vi.fn(),
    } as unknown as ReturnType<HTMLCanvasElement['getContext']>)
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,AAA')
    renderView()
    const canvas = await screen.findByRole('img', { name: t('contractView.sign.canvas') })
    const submit = () =>
      screen.getByRole<HTMLButtonElement>('button', { name: t('signCode.send') })
    expect(submit().disabled).toBe(true)
    fireEvent.pointerDown(canvas, { pointerId: 1, button: 0, clientX: 5, clientY: 5 })
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 40, clientY: 30 })
    fireEvent.pointerUp(canvas, { pointerId: 1 })
    fireEvent.change(screen.getByLabelText(`${t('contractView.sign.place')} *`), {
      target: { value: 'Hue' },
    })
    fireEvent.click(screen.getByRole('checkbox'))
    expect(submit().disabled).toBe(false)
    vi.mocked(projectsApi.requestSignCode).mockResolvedValue({
      success: true,
      message: '',
      data: {
        maskedEmail: 'n***@example.com',
        expiresAt: '2030-01-01T00:10:00Z',
        resendAvailableAt: '2030-01-01T00:01:00Z',
      },
    })
    fireEvent.click(submit())
    fireEvent.change(await screen.findByLabelText(t('signCode.label')), {
      target: { value: '048213' },
    })
    fireEvent.click(screen.getByRole('button', { name: t('sign.submitContract') }))
    expect(await screen.findByText(t('sign.successTitle'))).toBeTruthy()
    expect(screen.getByText(/500\.000 VND/)).toBeTruthy()
    expect(screen.getByRole('link', { name: t('sign.payDeposit') }).getAttribute('href')).toBe(
      '/app/payments',
    )
    expect(screen.getByRole('link', { name: t('sign.toProject') }).getAttribute('href')).toBe(
      '/app/projects/p1',
    )
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it.each([
    ['vi', 'Cập nhật và gửi xác minh'],
    ['en', 'Update and send for verification'],
  ] as const)('labels the regenerate button in %s', async (lang, label) => {
    renderView(makeT(lang))
    expect(await screen.findByRole('button', { name: label })).toBeTruthy()
  })

  it('maps server field errors and clears them on edit', async () => {
    vi.mocked(projectsApi.regenerateContract).mockRejectedValue(
      rejection(400, 'Invalid signer information', { email: 'must be a valid email' }),
    )
    renderView()
    await fill()
    fireEvent.click(button())
    expect(await screen.findByText('must be a valid email')).toBeTruthy()
    expect(input('email').getAttribute('aria-invalid')).toBe('true')
    type('email', 'b@example.com')
    expect(screen.queryByText('must be a valid email')).toBeNull()
  })

  it('keeps the old PDF and allows a retry when generation fails', async () => {
    vi.mocked(projectsApi.regenerateContract).mockRejectedValue(
      rejection(500, 'Failed to generate the contract'),
    )
    renderView()
    await fill()
    fireEvent.click(button())
    expect(await screen.findByText(t('contractView.errorGeneration'))).toBeTruthy()
    expect(screen.getByTitle(t('contractView.title'))).toBeTruthy()
    expect(projectsApi.contract).toHaveBeenCalledTimes(1)
    expect(button().disabled).toBe(false)
  })

  it('keeps the message and drops the panel when the step has moved on', async () => {
    const moved = detail(false)
    moved.data.step = 'CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN'
    vi.mocked(projectsApi.get).mockResolvedValueOnce(detail(false)).mockResolvedValue(moved)
    vi.mocked(projectsApi.regenerateContract).mockRejectedValue(
      rejection(400, "This action is not allowed at the project's current step"),
    )
    renderView()
    await fill()
    fireEvent.click(button())
    await waitFor(() => expect(screen.queryByRole('form')).toBeNull())
    expect(screen.getByText(t('contractView.errorInvalidStep'))).toBeTruthy()
  })

  it('asks to confirm information sent before the new order, prefilled, then waits (US-118)', async () => {
    const after = waiting()
    after.data.contract!.generatedAt = '2026-01-03T00:00:00Z'
    vi.mocked(projectsApi.get).mockResolvedValueOnce(detail(true)).mockResolvedValue(after)
    vi.mocked(projectsApi.regenerateContract).mockResolvedValue(after)
    renderView()
    expect((await screen.findByRole('note')).textContent).toBe(t('sign.confirmAgain'))
    expect(input('idNumber').value).toBe(signer.idNumber)
    expect(input('address').value).toBe(signer.address)
    expect(screen.queryByRole('button', { name: t('signCode.send') })).toBeNull()
    expect(button().disabled).toBe(false)
    fireEvent.click(button())
    expect(await screen.findByText(t('sign.waitingBody'))).toBeTruthy()
    expect(projectsApi.regenerateContract).toHaveBeenCalledWith('p1', signer)
  })

  it('has no confirm-again prompt for a contract without signer information', async () => {
    renderView()
    await screen.findByRole('button', { name: t('sign.sendForVerification') })
    expect(screen.queryByRole('note')).toBeNull()
  })

  it('shows the waiting state on a later visit, with no sign action and no admin action', async () => {
    vi.mocked(projectsApi.get).mockResolvedValue(waiting())
    renderView()
    expect(
      await screen.findByText(t('step.CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION')),
    ).toBeTruthy()
    expect(screen.queryByRole('form')).toBeNull()
    expect(screen.queryByRole('button', { name: t('signCode.send') })).toBeNull()
    expect(screen.queryByRole('button', { name: /verify identity|xác minh danh tính/i })).toBeNull()
  })
})

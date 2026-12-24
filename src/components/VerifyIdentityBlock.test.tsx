import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { adminApi } from '../api/admin'
import type { ProjectDetailResponse } from '../api/types'
import { makeT } from '../data/i18n'
import { VerifyIdentityBlock } from './VerifyIdentityBlock'

vi.mock('../api/admin', () => ({ adminApi: { verifyIdentity: vi.fn() } }))

const t = makeT('en')
const verify = vi.mocked(adminApi.verifyIdentity)
const onUpdated = vi.fn()
const STEP = 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION'

function project(extra: Partial<ProjectDetailResponse> = {}): ProjectDetailResponse {
  return {
    id: 'p1',
    status: 'ACTIVE',
    step: STEP,
    contract: { number: 'FP-1', type: 'FIXED_PRICE', revision: 3 },
    ...extra,
  } as ProjectDetailResponse
}
const btn = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Verify identity' })
const reject = (code: string, data?: unknown) =>
  verify.mockRejectedValue({
    isAxiosError: true,
    response: { data: { code, message: 'raw text', data } },
  })
const methodField = () => screen.getByLabelText<HTMLSelectElement>('Method *')
const noteField = () => screen.getByLabelText<HTMLTextAreaElement>('Note *')
const confirm = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Confirm verification' })
function fillAndConfirm(note = '  Checked on Zoom  ') {
  fireEvent.click(btn())
  fireEvent.change(methodField(), { target: { value: 'VIDEO_CALL' } })
  fireEvent.change(noteField(), { target: { value: note } })
  fireEvent.click(confirm())
}

describe('VerifyIdentityBlock', () => {
  beforeEach(() => vi.resetAllMocks())
  afterEach(cleanup)

  it('shows the button at the identity step of an active project', () => {
    render(<VerifyIdentityBlock project={project()} t={t} onUpdated={onUpdated} />)
    expect(btn().disabled).toBe(false)
  })

  it.each([
    ['other step', { step: 'CONFIRM_CONTRACT_SIGNED' }],
    ['cancelled', { status: 'CANCELLED' }],
  ])('renders nothing for %s', (_n, extra) => {
    const { container } = render(
      <VerifyIdentityBlock
        project={project(extra as Partial<ProjectDetailResponse>)}
        t={t}
        onUpdated={onUpdated}
      />,
    )
    expect(container.innerHTML).toBe('')
  })

  it('shows the verified state with time and no button', () => {
    render(
      <VerifyIdentityBlock
        project={project({ identityVerifiedAt: '2026-12-15T03:00:00Z' })}
        t={t}
        onUpdated={onUpdated}
      />,
    )
    expect(screen.getByRole('status').textContent).toContain('Identity verified')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('keeps the verified time after Orivo signed (BUG-084)', () => {
    render(
      <VerifyIdentityBlock
        project={project({ step: 'CONFIRM_CONTRACT_SIGNED', identityVerifiedAt: '2026-12-15T03:00:00Z' })}
        t={t}
        onUpdated={onUpdated}
      />,
    )
    expect(screen.getByRole('status').textContent).toContain('Identity verified')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('shows nothing outside the identity step when never verified', () => {
    const { container } = render(
      <VerifyIdentityBlock project={project({ step: 'CONFIRM_CONTRACT_SIGNED' })} t={t} onUpdated={onUpdated} />,
    )
    expect(container.textContent).toBe('')
  })

  it('still offers verification for a contract signed before the new order', () => {
    render(
      <VerifyIdentityBlock
        project={project({ contract: { number: 'FP-1', type: 'FIXED_PRICE', signPlace: 'Hue' } })}
        t={t}
        onUpdated={onUpdated}
      />,
    )
    expect(btn().disabled).toBe(false)
  })

  it('requires a method and a note before anything is sent', () => {
    render(<VerifyIdentityBlock project={project()} t={t} onUpdated={onUpdated} />)
    fireEvent.click(btn())
    fireEvent.change(noteField(), { target: { value: '   ' } })
    fireEvent.click(confirm())
    expect(screen.getByText('Choose a method.')).toBeTruthy()
    expect(screen.getByText('Enter a note.')).toBeTruthy()
    fireEvent.change(noteField(), { target: { value: 'x'.repeat(1001) } })
    fireEvent.click(confirm())
    expect(screen.getByText('The note can have at most 1000 characters.')).toBeTruthy()
    expect(verify).not.toHaveBeenCalled()
  })

  it('sends method, trimmed note and revision once even on a double click', async () => {
    const updated = project({ identityVerifiedAt: '2026-12-15T03:00:00Z' })
    verify.mockResolvedValue({ success: true, message: '', data: updated })
    render(<VerifyIdentityBlock project={project()} t={t} onUpdated={onUpdated} />)
    fillAndConfirm()
    fireEvent.submit(noteField().closest('form')!)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(onUpdated).toHaveBeenCalledWith(updated)
    expect(verify).toHaveBeenCalledTimes(1)
    expect(verify).toHaveBeenCalledWith('p1', {
      method: 'VIDEO_CALL',
      note: 'Checked on Zoom',
      documentRevision: 3,
    })
  })

  it('shows server field errors under the fields and keeps the dialog', async () => {
    reject('VALIDATION_ERROR', { fieldErrors: { note: 'must be at most 1000 characters' } })
    render(<VerifyIdentityBlock project={project()} t={t} onUpdated={onUpdated} />)
    fillAndConfirm()
    expect(await screen.findByText('The note can have at most 1000 characters.')).toBeTruthy()
    expect(noteField().getAttribute('aria-invalid')).toBe('true')
    expect(onUpdated).not.toHaveBeenCalled()
  })

  it.each(['DOCUMENT_CHANGED', 'INVALID_STEP', 'PROJECT_NOT_ACTIVE', 'PROJECT_PAUSED'])(
    'closes the dialog, reloads and keeps the message after %s',
    async (code) => {
      reject(code)
      const { rerender } = render(
        <VerifyIdentityBlock project={project()} t={t} onUpdated={onUpdated} />,
      )
      fillAndConfirm()
      const alert = await screen.findByRole('alert')
      expect(alert.textContent).toBe(
        code === 'PROJECT_PAUSED'
          ? t('pause.errorPaused')
          : t(`contractView.identity.errors.${code}`),
      )
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(onUpdated).toHaveBeenCalledWith()
      rerender(
        <VerifyIdentityBlock
          project={project({ step: 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN' })}
          t={t}
          onUpdated={onUpdated}
        />,
      )
      expect(screen.getByRole('alert').textContent).toBe(alert.textContent)
    },
  )

  it('keeps the typed note after an unknown failure', async () => {
    reject('SOMETHING_ELSE')
    render(<VerifyIdentityBlock project={project()} t={t} onUpdated={onUpdated} />)
    fillAndConfirm()
    expect((await screen.findByRole('alert')).textContent).toBe(
      t('contractView.identity.errors.generic'),
    )
    expect(noteField().value).toBe('  Checked on Zoom  ')
    expect(confirm().disabled).toBe(false)
    expect(onUpdated).not.toHaveBeenCalled()
  })

  it('shows method, note and verifier of the record', () => {
    render(
      <VerifyIdentityBlock
        project={project({
          identityVerifiedAt: '2026-12-15T03:00:00Z',
          identityVerification: { method: 'IN_PERSON', note: 'Met at office', verifiedByName: 'Lan' },
        })}
        t={t}
        onUpdated={onUpdated}
      />,
    )
    for (const text of ['In person', 'Met at office', 'Lan']) expect(screen.getByText(text)).toBeTruthy()
  })

  it('says "Not recorded" for a verification from before methods and notes', () => {
    render(
      <VerifyIdentityBlock
        project={project({
          identityVerifiedAt: '2026-12-15T03:00:00Z',
          identityVerification: { method: null, note: null, verifiedByName: 'Lan' },
        })}
        t={t}
        onUpdated={onUpdated}
      />,
    )
    expect(screen.getAllByText('Not recorded')).toHaveLength(2)
  })
})

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AxiosError, AxiosHeaders } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { authApi } from '../../api/auth'
import { AuthProvider } from '../../auth/AuthContext'
import { makeT } from '../../data/i18n'
import { ScreenRegister } from './Register'

vi.mock('../../api/auth', () => ({ authApi: { register: vi.fn(), logout: vi.fn() } }))

const tVi = makeT('vi')

function httpError(status: number, data: unknown) {
  const config = { headers: new AxiosHeaders() }
  return new AxiosError('fail', String(status), config, null, { status, statusText: '', data, headers: {}, config })
}

function setup(opts: { consent?: boolean } = {}) {
  const onRegister = vi.fn()
  render(
    <MemoryRouter>
      <AuthProvider>
        <ScreenRegister onRegister={onRegister} t={tVi} lang="vi" setLang={() => {}} />
      </AuthProvider>
    </MemoryRouter>,
  )
  const field = (ph: string) => screen.getByPlaceholderText(tVi(`register.${ph}`)) as HTMLInputElement
  const type = (ph: string, value: string) => fireEvent.change(field(ph), { target: { value } })
  type('ph_name', 'Nguyen Van A')
  type('ph_email', 'a@b.co')
  const consent = () => screen.getByRole('checkbox') as HTMLInputElement
  if (opts.consent !== false) fireEvent.click(consent())
  const fillPassword = (pw: string) => {
    type('ph_password', pw)
    type('ph_confirm', pw)
  }
  // fireEvent.submit bypasses native constraint validation (pattern), like a browser that skips it.
  const submit = () => fireEvent.submit(field('ph_name').form as HTMLFormElement)
  return { onRegister, field, type, fillPassword, submit, consent }
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('register phone rule (BUG-053)', () => {
  it('sends a valid 8-digit phone to the server', async () => {
    vi.mocked(authApi.register).mockRejectedValue(httpError(409, { message: 'Email is already in use', code: 'EMAIL_ALREADY_EXISTS' }))
    const { type, fillPassword, submit } = setup()
    fillPassword('Abcdefg1')
    type('ph_phone', '12345678')
    submit()
    expect(await screen.findByText(tVi('authErrors.code.EMAIL_ALREADY_EXISTS'))).toBeTruthy()
    expect(vi.mocked(authApi.register).mock.calls[0][0].phone).toBe('12345678')
  })

  it('rejects a 7-digit phone without a request', () => {
    const { type, fillPassword, submit, field } = setup()
    fillPassword('Abcdefg1')
    type('ph_phone', '1234567')
    submit()
    expect(authApi.register).not.toHaveBeenCalled()
    expect(field('ph_phone').getAttribute('aria-invalid')).toBe('true')
  })
})

describe('register client field errors (BUG-054, BUG-055)', () => {
  it('links the password error to the input with aria-invalid and aria-describedby', () => {
    const { fillPassword, submit, field } = setup()
    fillPassword('Abc1234')
    submit()
    const input = field('ph_password')
    expect(input.getAttribute('aria-invalid')).toBe('true')
    const describedBy = input.getAttribute('aria-describedby')
    expect(describedBy).toBeTruthy()
    expect(document.getElementById(describedBy as string)?.textContent).toBe(tVi('register.errorShortPwd'))
    expect(authApi.register).not.toHaveBeenCalled()
  })

  it('clears the min-8 message once the password is edited', () => {
    const { type, fillPassword, submit, field } = setup()
    fillPassword('Abc1234')
    submit()
    expect(screen.getByText(tVi('register.errorShortPwd'))).toBeTruthy()
    type('ph_password', 'Abcdefg1')
    expect(screen.queryByText(tVi('register.errorShortPwd'))).toBeNull()
    expect(field('ph_password').getAttribute('aria-invalid')).toBeNull()
  })

  it('shows a password mismatch under the confirm field', () => {
    const { type, submit, field } = setup()
    type('ph_password', 'Abcdefg1')
    type('ph_confirm', 'Abcdefg2')
    submit()
    expect(field('ph_confirm').getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByText(tVi('register.errorPwdMismatch'))).toBeTruthy()
  })
})

describe('register server errors (BUG-056)', () => {
  it('shows localized field and summary messages instead of backend text', async () => {
    vi.mocked(authApi.register).mockRejectedValue(
      httpError(400, {
        message: 'Request validation failed',
        code: 'VALIDATION_ERROR',
        data: { fieldErrors: { password: 'must be at most 72 bytes' } },
      }),
    )
    const { fillPassword, submit, field } = setup()
    fillPassword('é'.repeat(40))
    submit()
    expect(await screen.findByText(tVi('authErrors.field.password'))).toBeTruthy()
    expect(screen.getByText(tVi('authErrors.code.VALIDATION_ERROR'))).toBeTruthy()
    expect(screen.queryByText('must be at most 72 bytes')).toBeNull()
    expect(screen.queryByText('Request validation failed')).toBeNull()
    expect(field('ph_password').getAttribute('aria-invalid')).toBe('true')
  })

  it('unknown code falls back to the generic localized message', async () => {
    vi.mocked(authApi.register).mockRejectedValue(httpError(500, { message: 'An unexpected error occurred', code: 'INTERNAL_ERROR' }))
    const { fillPassword, submit } = setup()
    fillPassword('Abcdefg1')
    submit()
    expect(await screen.findByText(tVi('authErrors.generic'))).toBeTruthy()
    expect(screen.queryByText('An unexpected error occurred')).toBeNull()
  })
})

describe('register email rule (TC-US9-006)', () => {
  it('rejects a@b under the email field without a request', () => {
    const { type, fillPassword, submit, field } = setup()
    fillPassword('Abcdefg1')
    type('ph_email', 'a@b')
    submit()
    expect(authApi.register).not.toHaveBeenCalled()
    expect(field('ph_email').getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByText(tVi('authErrors.field.email'))).toBeTruthy()
  })
})

describe('register consent (US-13)', () => {
  it('blocks submit without consent and shows the inline error', async () => {
    const { fillPassword, submit, consent } = setup({ consent: false })
    fillPassword('Abcdefg1')
    expect(consent().checked).toBe(false)
    submit()
    expect((await screen.findByRole('alert')).textContent).toBe(tVi('consent.required'))
    expect(consent().getAttribute('aria-invalid')).toBe('true')
    expect(authApi.register).not.toHaveBeenCalled()
  })

  it('sends privacyPolicyAccepted true once checked and clears the error', async () => {
    vi.mocked(authApi.register).mockResolvedValue({ success: true, message: '', data: null })
    const { fillPassword, submit, consent } = setup({ consent: false })
    fillPassword('Abcdefg1')
    submit()
    await screen.findByText(tVi('consent.required'))
    fireEvent.click(consent())
    expect(screen.queryByText(tVi('consent.required'))).toBeNull()
    submit()
    await vi.waitFor(() => expect(authApi.register).toHaveBeenCalled())
    expect(vi.mocked(authApi.register).mock.calls[0][0].privacyPolicyAccepted).toBe(true)
  })

  it('shows the localized message for a server PRIVACY_POLICY_NOT_ACCEPTED', async () => {
    vi.mocked(authApi.register).mockRejectedValue(httpError(400, { message: 'x', code: 'PRIVACY_POLICY_NOT_ACCEPTED' }))
    const { fillPassword, submit } = setup()
    fillPassword('Abcdefg1')
    submit()
    expect(await screen.findByText(tVi('authErrors.code.PRIVACY_POLICY_NOT_ACCEPTED'))).toBeTruthy()
  })

  it('opening the policy link does not toggle the checkbox', () => {
    const { consent } = setup({ consent: false })
    fireEvent.click(screen.getByRole('button', { name: tVi('consent.policy') }))
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(consent().checked).toBe(false)
  })
})

describe('register form layout (FIX-1)', () => {
  const label = (id: string) => document.querySelector(`label[for="${id}"]`)?.textContent

  it('has no account type block and always offers the company field', () => {
    setup()
    // The country choice (US-126) is the only button group left on the form.
    expect(screen.getByRole('group')).toBe(screen.getByRole('group', { name: tVi('country.label') }))
    expect(document.getElementById('reg-company')).toBeTruthy()
  })

  it('marks required fields only, without an "optional" suffix', () => {
    setup()
    for (const [id, key] of [['reg-name', 'lbl_name'], ['reg-email', 'lbl_email'], ['reg-password', 'lbl_password'], ['reg-confirm', 'lbl_confirm']])
      expect(label(id)).toBe(`${tVi(`register.${key}`)}*`)
    expect(label('reg-phone')).toBe('Số điện thoại')
    expect(label('reg-company')).toBe('Tên công ty')
  })

  it('sends the company name when filled in', async () => {
    vi.mocked(authApi.register).mockResolvedValue({ success: true, message: '', data: null })
    const { type, fillPassword, submit } = setup()
    fillPassword('Abcdefg1')
    type('ph_company', 'Acme')
    submit()
    await vi.waitFor(() => expect(authApi.register).toHaveBeenCalled())
    expect(vi.mocked(authApi.register).mock.calls[0][0].companyName).toBe('Acme')
  })
})

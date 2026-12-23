import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthLayout, AUTH_INPUT, AUTH_PRIMARY } from '../../components/AuthLayout'
import { useAuth } from '../../auth/AuthContext'
import { ConsentCheckbox } from '../../components/ConsentCheckbox'
import type { TFn, AppLang } from '../../data/i18n'
import { CountryChoice } from '../../components/CountryChoice'
import { countryForLang } from '../../data/country'
import { readStoredLang } from '../../data/uiLanguage'
import type { CustomerCountry } from '../../api/types'
import {
  PASSWORD_MAX,
  PHONE_INPUT_PATTERN,
  TEXT_MAX,
  authErrorMessage,
  isValidAccountPhone,
  isValidEmail,
  localizeFieldErrors,
  registerPasswordError,
} from '../../data/authRules'

type AccountType = 'personal' | 'business' | 'store' | 'agency'

const ACCOUNT_TYPES: { key: AccountType; hasCompany: boolean }[] = [
  { key: 'personal', hasCompany: false },
  { key: 'business', hasCompany: true },
  { key: 'store', hasCompany: true },
  { key: 'agency', hasCompany: true },
]

export function ScreenRegister({
  onRegister,
  t,
  lang,
  setLang,
  globalInvite,
}: {
  onRegister: () => void
  t: TFn
  lang: AppLang
  setLang: (l: AppLang) => void
  /** US-127: reached from the invite of a GLOBAL lead. */
  globalInvite?: boolean
}) {
  const { register } = useAuth()
  const [accountType, setAccountType] = useState<AccountType>('personal')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [consent, setConsent] = useState(false)
  const [consentError, setConsentError] = useState(false)
  const [loading, setLoading] = useState(false)
  // Follows the language until the visitor picks one (US-126).
  const [countryChoice, setCountryChoice] = useState<CustomerCountry | null>(null)
  const country = countryChoice ?? (globalInvite ? 'GLOBAL' : countryForLang(lang))

  const selectedType = ACCOUNT_TYPES.find((t) => t.key === accountType)!

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    // Client checks are shown under their field (BUG-055) and cleared when that field changes (BUG-054).
    const clientErrors: Record<string, string> = {}
    if (!isValidEmail(email)) clientErrors.email = t('authErrors.field.email')
    const pwdError = registerPasswordError(password)
    if (pwdError)
      clientErrors.password = t(
        pwdError === 'tooShort' ? 'register.errorShortPwd' : 'register.errorLongPwd',
      )
    else if (password !== confirmPassword)
      clientErrors.confirmPassword = t('register.errorPwdMismatch')
    if (phone && !isValidAccountPhone(phone)) clientErrors.phone = t('common.invalidAccountPhone')
    setFieldErrors(clientErrors)
    setConsentError(!consent)
    if (Object.keys(clientErrors).length > 0 || !consent) return
    setLoading(true)
    const language = readStoredLang()
    const result = await register({
      fullName,
      email,
      password,
      ...(phone ? { phone } : {}),
      ...(companyName ? { companyName } : {}),
      privacyPolicyAccepted: true,
      country,
      ...(language ? { language } : {}),
    })
    setLoading(false)
    if (result.success) {
      onRegister()
    } else {
      // BUG-056: localized text for known codes and fields, never the raw backend message.
      setError(authErrorMessage(result.code, t))
      setFieldErrors(localizeFieldErrors(result.fieldErrors ?? {}, t))
    }
  }

  // Editing a field drops its error (a password change also drops the mismatch error).
  const clearError = (...fields: string[]) =>
    setFieldErrors((prev) => {
      if (!fields.some((f) => prev[f])) return prev
      const next = { ...prev }
      for (const f of fields) delete next[f]
      return next
    })

  // Marks the input invalid and links it to the message shown under it.
  const errProps = (field: string) => ({
    'aria-invalid': fieldErrors[field] ? true : undefined,
    'aria-describedby': fieldErrors[field] ? `reg-err-${field}` : undefined,
  })
  const fieldError = (field: string) =>
    fieldErrors[field] ? (
      <div id={`reg-err-${field}`} role="alert" className="text-xs text-red-600">
        {fieldErrors[field]}
      </div>
    ) : null

  return (
    <AuthLayout
      lang={lang}
      setLang={setLang}
      title={t('register.title')}
      subtitle={t('register.sub')}
      visualTitle={t('register.visualTitle')}
      visualSub={t('register.visualSub')}
    >
      <div role="group" aria-labelledby="reg-type-label" className="flex flex-col gap-1.5">
        <span id="reg-type-label" className="text-[13px] font-semibold text-[var(--app-ink)]">
          {t('register.typeLabel')}
        </span>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(170px,100%),1fr))] gap-2.5">
          {ACCOUNT_TYPES.map((at) => {
            const active = accountType === at.key
            return (
              <button
                key={at.key}
                type="button"
                aria-pressed={active}
                onClick={() => setAccountType(at.key)}
                className={`flex min-h-16 cursor-pointer flex-col justify-center gap-0.5 rounded-xl border px-4 py-3.5 text-left ${
                  active
                    ? 'border-[#0B5FFF] bg-[var(--blue-50)] shadow-[inset_0_0_0_1px_#0B5FFF]'
                    : 'border-[var(--app-border)] bg-[var(--app-surface)] hover:border-[#5C82FF]'
                }`}
              >
                <b className="text-sm font-semibold text-[var(--app-ink)]">
                  {t(`register.types.${at.key}.l`)}
                </b>
                <span className="text-[13px] text-[var(--app-ink2)]">
                  {t(`register.types.${at.key}.d`)}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-[18px]">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="reg-name" className="text-[13px] font-semibold text-[var(--app-ink)]">
            {t('register.lbl_name')}
          </label>
          <input
            id="reg-name"
            className={AUTH_INPUT}
            type="text"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value)
              clearError('fullName')
            }}
            maxLength={TEXT_MAX}
            {...errProps('fullName')}
            placeholder={t('register.ph_name')}
            autoComplete="name"
            required
          />
          {fieldError('fullName')}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="reg-email" className="text-[13px] font-semibold text-[var(--app-ink)]">
            {t('register.lbl_email')}
          </label>
          <input
            id="reg-email"
            className={AUTH_INPUT}
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              clearError('email')
            }}
            maxLength={TEXT_MAX}
            {...errProps('email')}
            placeholder={t('register.ph_email')}
            autoComplete="email"
            required
          />
          {fieldError('email')}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="reg-password" className="text-[13px] font-semibold text-[var(--app-ink)]">
            {t('register.lbl_password')}
          </label>
          <input
            id="reg-password"
            className={AUTH_INPUT}
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              clearError('password', 'confirmPassword')
            }}
            maxLength={PASSWORD_MAX}
            {...errProps('password')}
            placeholder={t('register.ph_password')}
            autoComplete="new-password"
            required
          />
          <small className="text-[13px] text-[var(--app-ink3)]">{t('register.pwdHint')}</small>
          {fieldError('password')}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="reg-confirm" className="text-[13px] font-semibold text-[var(--app-ink)]">
            {t('register.lbl_confirm')}
          </label>
          <input
            id="reg-confirm"
            className={AUTH_INPUT}
            type="password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value)
              clearError('confirmPassword')
            }}
            {...errProps('confirmPassword')}
            placeholder={t('register.ph_confirm')}
            autoComplete="new-password"
            required
          />
          {fieldError('confirmPassword')}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="reg-phone" className="text-[13px] font-semibold text-[var(--app-ink)]">
            {t('register.lbl_phone')}
          </label>
          <input
            id="reg-phone"
            className={AUTH_INPUT}
            type="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value)
              clearError('phone')
            }}
            maxLength={20}
            pattern={PHONE_INPUT_PATTERN}
            {...errProps('phone')}
            placeholder={t('register.ph_phone')}
            autoComplete="tel"
          />
          {fieldError('phone')}
        </div>
        {selectedType.hasCompany && (
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reg-company"
              className="text-[13px] font-semibold text-[var(--app-ink)]"
            >
              {t('register.lbl_company')}
            </label>
            <input
              id="reg-company"
              className={AUTH_INPUT}
              type="text"
              value={companyName}
              onChange={(e) => {
                setCompanyName(e.target.value)
                clearError('companyName')
              }}
              maxLength={TEXT_MAX}
              {...errProps('companyName')}
              placeholder={t('register.ph_company')}
              autoComplete="organization"
            />
            {fieldError('companyName')}
          </div>
        )}

        <CountryChoice
          t={t}
          value={country}
          onChange={(c) => {
            setCountryChoice(c)
            clearError('country')
          }}
          hint={t('country.registerHint')}
          error={fieldErrors.country}
        />

        <ConsentCheckbox
          id="register-consent"
          t={t}
          checked={consent}
          onChange={(v) => {
            setConsent(v)
            if (v) setConsentError(false)
          }}
          error={consentError ? t('consent.required') : undefined}
        />

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/20 bg-red-500/10 px-3.5 py-2.5 text-[13px] text-red-600"
          >
            {error}
          </div>
        )}

        <button type="submit" disabled={loading} className={AUTH_PRIMARY}>
          {loading ? '…' : t('register.submit')}
        </button>
      </form>

      <p className="m-0 text-sm text-[var(--app-ink2)]">
        {t('register.haveAccount')}{' '}
        <Link
          to="/login"
          className="font-semibold text-[var(--blue-600)] no-underline hover:underline"
        >
          {t('register.signIn')}
        </Link>
      </p>
    </AuthLayout>
  )
}

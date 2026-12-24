import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Ico } from '../../components/shared'
import { AuthLayout, AUTH_INPUT, AUTH_PRIMARY, AUTH_SECONDARY } from '../../components/AuthLayout'
import { useAuth } from '../../auth/AuthContext'
import type { TFn, AppLang } from '../../data/i18n'
import { authErrorMessage } from '../../data/authRules'
import { ConsentCheckbox } from '../../components/ConsentCheckbox'
import { PRIVACY_POLICY_NOT_ACCEPTED, saveGoogleConsent, saveGoogleSignup } from '../../auth/googleConsent'
import { CountryChoice } from '../../components/CountryChoice'
import { countryForLang } from '../../data/country'
import { readStoredLang } from '../../data/uiLanguage'
import type { CustomerCountry } from '../../api/types'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string
const REDIRECT_URI = `${window.location.origin}/auth/callback`

function buildGoogleAuthUrl(): string {
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: 'email profile',
    access_type: 'offline',
    prompt: 'select_account',
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
}

export function ScreenSignIn({ onSignIn, t, lang, setLang, googleError, sessionExpired, accountNotice, globalInvite }: { onSignIn: () => void; t: TFn; lang: AppLang; setLang: (l: AppLang) => void; googleError?: string; sessionExpired?: boolean; accountNotice?: 'ACCOUNT_BANNED' | 'ACCOUNT_DISABLED'; globalInvite?: boolean }) {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const consentRefused = googleError === PRIVACY_POLICY_NOT_ACCEPTED
  const [error, setError] = useState(consentRefused ? '' : (googleError ?? ''))
  const [consent, setConsent] = useState(false)
  const [loading, setLoading] = useState(false)
  // Follows the language until the visitor picks one (US-126).
  const [countryChoice, setCountryChoice] = useState<CustomerCountry | null>(null)
  const country = countryChoice ?? (globalInvite ? 'GLOBAL' : countryForLang(lang))
  const emailRef = useRef<HTMLInputElement>(null)

  // BUG-068: after a redirect to /login, focus starts on the first field (not on body).
  useEffect(() => {
    emailRef.current?.focus()
  }, [])
  // BUG-043: a banned/disabled login shows only the localized notice, never the raw backend text.
  const [loginAccountCode, setLoginAccountCode] = useState<'ACCOUNT_BANNED' | 'ACCOUNT_DISABLED' | undefined>()
  const notice = loginAccountCode ?? accountNotice

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email || !password) return
    setError('')
    setLoginAccountCode(undefined)
    setLoading(true)
    const result = await login(email, password)
    setLoading(false)
    if (result.success) {
      onSignIn()
    } else if (result.accountCode) {
      // The 403 interceptor stored the code for the next /login render; it is shown here instead.
      sessionStorage.removeItem('orivo_session_expired')
      setLoginAccountCode(result.accountCode)
    } else {
      setError(
        // BUG-056: never show raw backend text; known codes are localized, others get a generic message.
        result.throttledMinutes != null ? t('signin.tooManyAttempts', { n: result.throttledMinutes }) : authErrorMessage(result.code, t),
      )
    }
  }

  return (
    <AuthLayout
      lang={lang}
      setLang={setLang}
      title={t('signin.welcome')}
      subtitle={t('signin.sub')}
      visualTitle={t('signin.visualTitle')}
      visualSub={t('signin.visualSub')}
    >
      {(sessionExpired || notice) && (
        <div role="alert" className="rounded-lg border border-yellow-500/35 bg-yellow-500/10 px-3.5 py-2.5 text-[13px] text-yellow-800">
          {notice === 'ACCOUNT_BANNED' ? t('signin.accountBanned') : notice === 'ACCOUNT_DISABLED' ? t('signin.accountDisabled') : t('signin.sessionExpired')}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-[18px]">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="signin-email" className="text-[13px] font-semibold text-[var(--app-ink)]">{t('signin.lbl_email')}</label>
          <input
            id="signin-email"
            ref={emailRef}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={255}
            placeholder={t('signin.ph_email')}
            autoComplete="email"
            required
            className={AUTH_INPUT}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="signin-password" className="text-[13px] font-semibold text-[var(--app-ink)]">{t('signin.lbl_password')}</label>
          <input
            id="signin-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            maxLength={72}
            placeholder={t('signin.ph_password')}
            autoComplete="current-password"
            required
            className={AUTH_INPUT}
          />
        </div>
        {error && (
          <div role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 px-3.5 py-2.5 text-[13px] text-red-600">
            {error}
          </div>
        )}
        <button type="submit" disabled={loading} className={AUTH_PRIMARY}>
          {loading ? '…' : t('signin.submit')}
        </button>
      </form>

      <div className="flex items-center gap-3 text-xs text-[var(--app-ink3)]">
        <div className="h-px flex-1 bg-[var(--app-border)]" />
        <span>{t('signin.or')}</span>
        <div className="h-px flex-1 bg-[var(--app-border)]" />
      </div>

      <CountryChoice t={t} value={country} onChange={setCountryChoice} hint={t('country.googleHint')} />

      <a
        href={buildGoogleAuthUrl()}
        onClick={() => {
          saveGoogleConsent(consent)
          const language = readStoredLang()
          saveGoogleSignup({ country, ...(language ? { language } : {}) })
        }}
        className={AUTH_SECONDARY}
      >
        <Ico.google style={{ fontSize: 20 }} /> {t('signin.google')}
      </a>

      <ConsentCheckbox
        id="signin-consent"
        t={t}
        checked={consent}
        onChange={setConsent}
        error={consentRefused && !consent ? t('authErrors.code.PRIVACY_POLICY_NOT_ACCEPTED') : undefined}
        helper={t('consent.helper')}
      />

      <p className="m-0 text-sm text-[var(--app-ink2)]">
        {t('signin.newQ')}{' '}
        <Link to="/register" className="font-semibold text-[var(--blue-600)] no-underline hover:underline">
          {t('signin.newCta')}
        </Link>
      </p>
    </AuthLayout>
  )
}

import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { getSession } from '../../auth/session'
import { takePostLoginPath, postLoginTarget } from '../../auth/postLogin'
import { peekReturnTo } from '../../auth/returnTo'
import { PRIVACY_POLICY_NOT_ACCEPTED, takeGoogleConsent, takeGoogleSignup } from '../../auth/googleConsent'

const REDIRECT_URI = `${window.location.origin}/auth/callback`

export function GoogleCallback() {
  const [searchParams] = useSearchParams()
  const { loginWithGoogle } = useAuth()
  const navigate = useNavigate()
  const called = useRef(false)

  useEffect(() => {
    if (called.current) return
    called.current = true

    const code = searchParams.get('code')
    const error = searchParams.get('error')

    const consent = takeGoogleConsent()
    const preferences = takeGoogleSignup()
    if (error || !code) {
      navigate('/login?error=google_cancelled', { replace: true })
      return
    }

    loginWithGoogle(code, REDIRECT_URI, consent, preferences).then((result) => {
      if (result.success) {
        const from = takePostLoginPath()
        navigate(peekReturnTo() ?? postLoginTarget(from, getSession()?.role), { replace: true })
      } else if (result.code === PRIVACY_POLICY_NOT_ACCEPTED) {
        // US-13: first-time user without consent; back to sign-in keeping the page to return to.
        navigate(`/login?error=${PRIVACY_POLICY_NOT_ACCEPTED}`, { replace: true, state: { from: takePostLoginPath() } })
      } else {
        navigate(`/login?error=${encodeURIComponent(result.message)}`, { replace: true })
      }
    })
  }, [searchParams, loginWithGoogle, navigate])

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--app-bg)', color: 'var(--app-ink)', fontFamily: 'var(--font-sans)',
    }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{
          width: 40, height: 40, border: '3px solid var(--app-border)',
          borderTopColor: '#2E5CFF', borderRadius: '50%',
          animation: 'spin 0.8s linear infinite', margin: '0 auto 16px',
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <p style={{ fontSize: 15, color: 'var(--app-ink2)', margin: 0 }}>Signing in with Google…</p>
      </div>
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import { useLocation, useNavigate } from 'react-router-dom'
import { projectInviteApi } from '../api/leads'
import { userApi } from '../api/user'
import type { CustomerCountry } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { COUNTRY_NOT_CONFIRMED, useRequireCountry } from '../auth/countryGateContext'
import { consumeReturnTo, saveReturnTo } from '../auth/returnTo'
import { getSession } from '../auth/session'
import { Button } from '../components/shared'
import { errorCodeOf } from '../data/authRules'
import { makeT, type AppLang, type TFn } from '../data/i18n'
import { parseServerDate } from '../data/serverDate'
import { formatUiDate } from '../data/utils'
import { useAsync } from '../hooks/useAsync'
import { usePageMeta } from '../seo/usePageMeta'
import { InviteHero } from './InviteHero'
import { InviteProject } from './InviteProject'
import { InviteShell } from './InviteShell'
import { InviteSteps } from './InviteSteps'
import { InviteLoading, InviteNotice } from './InviteStates'
import './invite.css'

interface PageProps {
  lang: AppLang
  setLang: (l: AppLang) => void
  /** US-127: tells the app which country the shared lead has. */
  onLeadCountry?: (country: CustomerCountry) => void
}

/**
 * Public page of a shared project (US-103), URL `/project-invite#{token}`. The token stays in the
 * fragment and is only ever sent in a header; it is never logged.
 */
export function ProjectInvitePage({ lang, setLang, onLeadCountry }: PageProps) {
  const t = useMemo(() => makeT(lang), [lang])
  const token = useLocation().hash.slice(1)
  const { session } = useAuth()
  // US-105: signed in and back on the invite, so the stored return address has done its job.
  const signedIn = !!session
  useEffect(() => {
    if (signedIn) consumeReturnTo()
  }, [signedIn])
  usePageMeta({ title: t('leads.invite.pageTitle'), noindex: true, lang })

  return (
    <InviteShell lang={lang} setLang={setLang} t={t}>
      {token ? (
        <Invite
          key={`${token}:${session?.userId ?? ''}`}
          token={token}
          t={t}
          onLeadCountry={onLeadCountry}
        />
      ) : (
        <InviteNotice t={t} kind="notAvailable" />
      )}
    </InviteShell>
  )
}

function Invite({
  token,
  t,
  onLeadCountry,
}: {
  token: string
  t: TFn
  onLeadCountry?: (country: CustomerCountry) => void
}) {
  const navigate = useNavigate()
  const { session, logout } = useAuth()
  const requireCountry = useRequireCountry()
  const [sending, setSending] = useState(false)
  const inFlight = useRef(false)
  const [failed, setFailed] = useState(false)
  /** A claim answer that changes what this page is. */
  const [closed, setClosed] = useState<'claimed' | 'expired' | 'notAvailable' | null>(null)
  const { data, loading, error, errorCause, refetch } = useAsync(async () => {
    // An expired access token is refreshed first: the public endpoint would treat it as anonymous.
    if (getSession()) await userApi.profile().catch(() => {})
    return projectInviteApi.get(token)
  }, [token])

  const leadCountry = data?.project?.country
  useEffect(() => {
    if (leadCountry) onLeadCountry?.(leadCountry)
  }, [leadCountry, onLeadCountry])

  /** Leave for sign-in or register, remembering this page. */
  function goTo(path: '/login' | '/register') {
    saveReturnTo(`/project-invite#${token}`)
    navigate(path)
  }

  /** The claim, asking for the country first when the account has none yet (US-126). */
  async function claim() {
    if (session?.countryConfirmed === false && !(await requireCountry())) return null
    try {
      return await projectInviteApi.claim(token)
    } catch (err) {
      if (errorCodeOf(err) !== COUNTRY_NOT_CONFIRMED) throw err
      return (await requireCountry()) ? projectInviteApi.claim(token) : null
    }
  }

  async function activate() {
    if (inFlight.current) return
    inFlight.current = true
    setSending(true)
    setFailed(false)
    try {
      const result = await claim()
      if (!result) {
        inFlight.current = false
        setSending(false)
        return
      }
      if (!result.success || !result.data) throw new Error(result.message)
      navigate(`/app/projects/${result.data.projectId}`)
      return
    } catch (err) {
      const status = axios.isAxiosError(err) ? err.response?.status : undefined
      if (errorCodeOf(err) === COUNTRY_NOT_CONFIRMED) setFailed(true)
      else if (status === 409) setClosed('claimed')
      else if (status === 410) setClosed('expired')
      else if (status === 404) setClosed('notAvailable')
      else if (status === 401) goTo('/login')
      else setFailed(true)
    }
    inFlight.current = false
    setSending(false)
  }

  async function useAnotherAccount() {
    await logout()
    // After `logout`, which drops any stored return address.
    goTo('/login')
  }

  if (closed) return <InviteNotice t={t} kind={closed} />
  if (loading) return <InviteLoading t={t} />
  if (error || !data) {
    const response = axios.isAxiosError(errorCause) ? errorCause.response : undefined
    if (response?.status === 404) return <InviteNotice t={t} kind="notAvailable" />
    if (response?.status === 410) return <InviteNotice t={t} kind="expired" />
    const wait = Number(response?.headers['retry-after']) || 60
    return (
      <InviteNotice
        t={t}
        kind={response?.status === 429 ? 'throttled' : 'error'}
        text={response?.status === 429 ? t('leads.invite.throttledText', { n: wait }) : undefined}
      >
        <Button onClick={refetch}>{t('common.retry')}</Button>
      </InviteNotice>
    )
  }
  const login = () => goTo('/login')
  if (data.state === 'CLAIMED') {
    return (
      <InviteNotice t={t} kind="claimed">
        {data.projectId ? (
          <Button onClick={() => navigate(`/app/projects/${data.projectId}`)}>
            {t('leads.invite.openProject')}
          </Button>
        ) : (
          !session && <Button onClick={login}>{t('leads.invite.login')}</Button>
        )}
      </InviteNotice>
    )
  }
  if (!data.project) return <InviteNotice t={t} kind="notAvailable" />

  const validUntil =
    data.expiresAt &&
    t('leads.invite.validUntil', { date: formatUiDate(parseServerDate(data.expiresAt), t) })

  return (
    <>
      <InviteHero project={data.project} validUntil={validUntil || null} t={t}>
        {!session && (
          <div className="inv-cta">
            <div className="inv-cta-bar">
              <div className="inv-cta-buttons">
                <Button onClick={() => goTo('/register')}>{t('leads.invite.register')}</Button>
                <Button kind="secondary" dark onClick={login}>
                  {t('leads.invite.login')}
                </Button>
              </div>
            </div>
            <p className="inv-cta-note">{t('leads.invite.noCommit')}</p>
            <p className="inv-cta-note">{t('leads.invite.browserNote')}</p>
          </div>
        )}
        {session && session.role === 'ADMIN' && (
          <p className="inv-admin">{t('leads.invite.adminNote')}</p>
        )}
        {session && session.role !== 'ADMIN' && (
          <div className="inv-cta">
            <p className="inv-signed">{t('leads.invite.signedInAs', { email: session.email })}</p>
            <div className="inv-cta-bar">
              <div className="inv-cta-buttons">
                <Button onClick={activate} disabled={sending}>
                  {sending ? t('leads.invite.activating') : t('leads.invite.activate')}
                </Button>
                <Button kind="secondary" dark onClick={useAnotherAccount} disabled={sending}>
                  {t('leads.invite.otherAccount')}
                </Button>
              </div>
              {failed && (
                <div role="alert" className="inv-failed">
                  {t('leads.invite.activateFailed')}
                </div>
              )}
            </div>
            <p className="inv-cta-note">{t('leads.invite.noCommit')}</p>
          </div>
        )}
      </InviteHero>
      <div className="inv-body">
        <InviteSteps signedIn={!!session && session.role !== 'ADMIN'} t={t} />
        <InviteProject project={data.project} t={t} />
      </div>
    </>
  )
}

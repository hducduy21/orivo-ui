import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import axios from 'axios'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { projectInviteApi } from '../api/leads'
import { userApi } from '../api/user'
import type { CustomerCountry } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { consumeReturnTo, saveReturnTo } from '../auth/returnTo'
import { getSession } from '../auth/session'
import { Button, Card } from '../components/shared'
import { makeT, type AppLang, type TFn } from '../data/i18n'
import { parseServerDate } from '../data/serverDate'
import { formatUiDate } from '../data/utils'
import { useAsync } from '../hooks/useAsync'
import { usePageMeta } from '../seo/usePageMeta'
import { InviteProject } from './InviteProject'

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
    <div className="min-h-screen bg-(--app-bg) px-4 py-6">
      <main className="mx-auto flex max-w-[760px] flex-col gap-4">
        <header className="flex items-center justify-between gap-3">
          <Link to="/" className="text-[18px] font-extrabold text-(--app-ink) no-underline">
            Orivo
          </Link>
          <div className="flex gap-1" role="group" aria-label="Language">
            {(['vi', 'en'] as const).map((l) => (
              <Button
                key={l}
                size="sm"
                kind={l === lang ? 'primary' : 'secondary'}
                onClick={() => setLang(l)}
              >
                {l.toUpperCase()}
              </Button>
            ))}
          </div>
        </header>
        {token ? (
          <Invite
            key={`${token}:${session?.userId ?? ''}`}
            token={token}
            t={t}
            onLeadCountry={onLeadCountry}
          />
        ) : (
          <Notice t={t} kind="notAvailable" />
        )}
      </main>
    </div>
  )
}

function Notice({
  t,
  kind,
  text,
  children,
}: {
  t: TFn
  kind: 'notAvailable' | 'expired' | 'claimed' | 'throttled' | 'error'
  text?: string
  children?: ReactNode
}) {
  return (
    <Card pad={28}>
      <div role="alert" className="flex flex-col items-center gap-3 text-center">
        <h1 className="m-0 text-[20px] font-bold text-(--app-ink)">
          {t(`leads.invite.${kind}Title`)}
        </h1>
        <p className="m-0 text-[14px] text-(--app-ink2)">{text ?? t(`leads.invite.${kind}Text`)}</p>
        {children}
        <Link to="/" className="text-[13px] font-semibold text-(--blue-600)">
          {t('leads.invite.home')}
        </Link>
      </div>
    </Card>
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

  async function activate() {
    if (inFlight.current) return
    inFlight.current = true
    setSending(true)
    setFailed(false)
    try {
      const result = await projectInviteApi.claim(token)
      if (!result.success || !result.data) throw new Error(result.message)
      navigate(`/app/projects/${result.data.projectId}`)
      return
    } catch (err) {
      const status = axios.isAxiosError(err) ? err.response?.status : undefined
      if (status === 409) setClosed('claimed')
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

  if (closed) return <Notice t={t} kind={closed} />
  if (loading) {
    return (
      <div role="status" className="p-20 text-center text-(--app-ink3)">
        {t('common.loading')}
      </div>
    )
  }
  if (error || !data) {
    const response = axios.isAxiosError(errorCause) ? errorCause.response : undefined
    if (response?.status === 404) return <Notice t={t} kind="notAvailable" />
    if (response?.status === 410) return <Notice t={t} kind="expired" />
    const wait = Number(response?.headers['retry-after']) || 60
    return (
      <Notice
        t={t}
        kind={response?.status === 429 ? 'throttled' : 'error'}
        text={response?.status === 429 ? t('leads.invite.throttledText', { n: wait }) : undefined}
      >
        <Button onClick={refetch}>{t('common.retry')}</Button>
      </Notice>
    )
  }
  const login = () => goTo('/login')
  if (data.state === 'CLAIMED') {
    return (
      <Notice t={t} kind="claimed">
        {data.projectId ? (
          <Button onClick={() => navigate(`/app/projects/${data.projectId}`)}>
            {t('leads.invite.openProject')}
          </Button>
        ) : (
          !session && <Button onClick={login}>{t('leads.invite.login')}</Button>
        )}
      </Notice>
    )
  }
  if (!data.project) return <Notice t={t} kind="notAvailable" />

  return (
    <>
      <div>
        <h1 className="m-0 text-[24px] font-bold text-(--app-ink)">{t('leads.invite.heading')}</h1>
        <p className="m-0 mt-1.5 text-[14px] text-(--app-ink2)">{t('leads.invite.intro')}</p>
        {data.expiresAt && (
          <p className="m-0 mt-1 text-[12.5px] text-(--app-ink3)">
            {t('leads.invite.validUntil', {
              date: formatUiDate(parseServerDate(data.expiresAt), t),
            })}
          </p>
        )}
      </div>
      <InviteProject project={data.project} t={t} />
      {!session && (
        <div className="flex flex-col items-center gap-3">
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={() => goTo('/register')}>{t('leads.invite.register')}</Button>
            <Button kind="secondary" onClick={login}>
              {t('leads.invite.login')}
            </Button>
          </div>
          <p className="m-0 text-center text-[12.5px] text-(--app-ink3)">
            {t('leads.invite.browserNote')}
          </p>
        </div>
      )}
      {session && (
        <div className="flex flex-col items-center gap-3 text-center">
          {session.role === 'ADMIN' ? (
            <p className="m-0 text-[13.5px] text-(--app-ink2)">{t('leads.invite.adminNote')}</p>
          ) : (
            <>
              <p className="m-0 text-[13.5px] break-all text-(--app-ink2)">
                {t('leads.invite.signedInAs', { email: session.email })}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Button onClick={activate} disabled={sending}>
                  {sending ? t('leads.invite.activating') : t('leads.invite.activate')}
                </Button>
                <Button kind="secondary" onClick={useAnotherAccount} disabled={sending}>
                  {t('leads.invite.otherAccount')}
                </Button>
              </div>
              {failed && (
                <div role="alert" className="text-[13px] text-red-600">
                  {t('leads.invite.activateFailed')}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </>
  )
}

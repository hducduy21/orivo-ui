import { useEffect, useMemo, type ReactNode } from 'react'
import axios from 'axios'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { projectInviteApi } from '../api/leads'
import { userApi } from '../api/user'
import { useAuth } from '../auth/AuthContext'
import { consumeReturnTo } from '../auth/returnTo'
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
}

/**
 * Public page of a shared project (US-103), URL `/project-invite#{token}`. The token stays in the
 * fragment and is only ever sent in a header; it is never logged.
 */
export function ProjectInvitePage({ lang, setLang }: PageProps) {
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
          <Invite key={`${token}:${session?.userId ?? ''}`} token={token} t={t} />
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

function Invite({ token, t }: { token: string; t: TFn }) {
  const navigate = useNavigate()
  const { session } = useAuth()
  const { data, loading, error, errorCause, refetch } = useAsync(async () => {
    // An expired access token is refreshed first: the public endpoint would treat it as anonymous.
    if (getSession()) await userApi.profile().catch(() => {})
    return projectInviteApi.get(token)
  }, [token])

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
  const login = () => navigate('/login')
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
            <Button onClick={() => navigate('/register')}>{t('leads.invite.register')}</Button>
            <Button kind="secondary" onClick={login}>
              {t('leads.invite.login')}
            </Button>
          </div>
          <p className="m-0 text-center text-[12.5px] text-(--app-ink3)">
            {t('leads.invite.browserNote')}
          </p>
        </div>
      )}
    </>
  )
}

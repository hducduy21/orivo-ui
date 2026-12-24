import { useState, useEffect, useCallback } from 'react'
import { Routes, Route, Navigate, useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { HomePage } from './landing/home/HomePage'
import { ScreenSignIn } from './app/screens/SignIn'
import { ScreenDashboard } from './app/screens/Dashboard'
import { ScreenProjects, ScreenProjectDetail } from './app/screens/Projects'
import { ScreenContractView } from './app/screens/ContractView'
import { ScreenNewProject } from './app/screens/NewProject'
import { ScreenNewChangeRequest } from './app/screens/NewChangeRequest'
import { ScreenPayments } from './app/screens/Payments'
import { ScreenNotifications } from './app/screens/Notifications'
import { ScreenSettings } from './app/screens/Settings'
import { ScreenRegister } from './app/screens/Register'
import { GoogleCallback } from './app/screens/GoogleCallback'
import { PayOsSuccess } from './app/screens/PayOsSuccess'
import { PayOsCancel } from './app/screens/PayOsCancel'
import { ScreenAdminDashboard } from './app/screens/admin/Dashboard'
import { ScreenAdminProjects } from './app/screens/admin/Projects'
import { ScreenAdminProjectDetail } from './app/screens/admin/ProjectDetail'
import { ScreenAdminClients } from './app/screens/admin/Clients'
import { ScreenAdminPayments } from './app/screens/admin/Payments'
import { ScreenAdminMessages } from './app/screens/admin/Messages'
import { ScreenAdminNotifications } from './app/screens/admin/Notifications'
import { ScreenAdminSettings } from './app/screens/admin/Settings'
import { ScreenAdminPaymentSettings } from './app/screens/admin/PaymentSettings'
import { ScreenAdminLeads } from './app/screens/admin/Leads'
import { ScreenAdminLeadNew } from './app/screens/admin/LeadNew'
import { ScreenAdminLeadDetail } from './app/screens/admin/LeadDetail'
import { MarkReadNotice } from './components/notifications/MarkReadNotice'
import { CustomerShell } from './app/shell/CustomerShell'
import { AdminSidebar, AdminTopbar } from './app/AdminLayout'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { UserProfileProvider, useUserProfile } from './auth/UserProfileContext'
import { usePageMeta } from './seo/usePageMeta'
import { LANDING_META } from './seo/landingMeta'
import { RouteMeta } from './seo/RouteMeta'
import { ProtectedRoute, AdminRoute, CustomerRoute, ZoneFallback } from './auth/ProtectedRoute'
import { fromLocationState, savePostLoginPath, postLoginTarget } from './auth/postLogin'
import { peekReturnTo } from './auth/returnTo'
import { confirmedCountry, getSession } from './auth/session'
import { CountryGate } from './auth/CountryGate'
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal'
import { ChatLinkRedirect } from './components/ChatLinkRedirect'
import { ChatWidgetProvider } from './components/ChatWidgetContext'
import { useAsync } from './hooks/useAsync'
import { useUnreadCount } from './hooks/useUnreadCount'
import { useUiLanguage } from './hooks/useUiLanguage'
import { INVITE_FLOW_PATHS, readInviteGlobal, storeInviteGlobal } from './data/inviteCountry'
import { userApi } from './api/user'
import { ProjectInvitePage } from './invite/ProjectInvitePage'
import { publicLeadsApi } from './api/leads'
import { adminApi } from './api/admin'
import { makeT } from './data/i18n'
import { CompanyPage } from './landing/pages/CompanyPage'
import type { AppLang } from './data/i18n'
import type { Lang } from './data/copy'
import type { CustomerCountry } from './api/types'

type RouteKey = 'dashboard' | 'projects' | 'project-detail' | 'contract' | 'cr-new' | 'cr-detail' | 'new' | 'payments' | 'notifications' | 'settings'

const TOPBAR: Record<RouteKey, (t: ReturnType<typeof makeT>, name?: string) => { title: string; sub?: string; breadcrumbs?: string[] }> = {
  dashboard: (t) => ({ title: t('nav.dashboard') }),
  projects: (t) => ({ title: t('nav.projects') }),
  'project-detail': (t, name) => ({ title: name ?? t('nav.projects'), breadcrumbs: [t('nav.projects'), name ?? ''] }),
  contract: (t) => ({ title: t('contractView.title'), breadcrumbs: [t('nav.projects'), t('contractView.title')] }),
  'cr-new': (t) => ({ title: t('cr.new'), breadcrumbs: [t('nav.projects'), t('cr.new')] }),
  'cr-detail': (t) => ({ title: t('cr.detail.title'), breadcrumbs: [t('nav.projects'), t('cr.detail.title')] }),
  new: (t) => ({ title: t('nav.newProject') }),
  payments: (t) => ({ title: t('nav.payments') }),
  notifications: (t) => ({ title: t('nav.notifications') }),
  settings: (t) => ({ title: t('nav.settings') }),
}

function deriveRoute(pathname: string): { key: RouteKey; projectName?: string } {
  if (pathname === '/app' || pathname === '/app/' || pathname === '/app/dashboard') return { key: 'dashboard' }
  if (pathname === '/app/projects/new') return { key: 'new' }
  if (pathname === '/app/projects') return { key: 'projects' }
  const detailMatch = pathname.match(/^\/app\/projects\/([^/]+)$/)
  if (detailMatch) return { key: 'project-detail' }
  if (/^\/app\/projects\/[^/]+\/contract$/.test(pathname)) return { key: 'contract' }
  if (/^\/app\/projects\/[^/]+\/change-requests\/new$/.test(pathname)) return { key: 'cr-new' }
  if (/^\/app\/projects\/[^/]+\/change-requests\/[^/]+$/.test(pathname)) return { key: 'cr-detail' }
  if (pathname === '/app/payments') return { key: 'payments' }
  if (pathname === '/app/notifications') return { key: 'notifications' }
  if (pathname === '/app/settings') return { key: 'settings' }
  return { key: 'dashboard' }
}

type AdminRouteKey = 'dashboard' | 'projects' | 'leads' | 'clients' | 'messages' | 'payments' | 'notifications' | 'settings' | 'paymentSettings'

function deriveAdminRoute(pathname: string): AdminRouteKey {
  if (pathname.startsWith('/admin/projects')) return 'projects'
  if (pathname.startsWith('/admin/leads')) return 'leads'
  if (pathname.startsWith('/admin/clients')) return 'clients'
  if (pathname.startsWith('/admin/messages')) return 'messages'
  if (pathname.startsWith('/admin/payments')) return 'payments'
  if (pathname.startsWith('/admin/notifications')) return 'notifications'
  if (pathname.startsWith('/admin/settings')) return 'settings'
  if (pathname.startsWith('/admin/payment-settings')) return 'paymentSettings'
  return 'dashboard'
}

/** Header/CTA targets of a signed-in user on the public pages; empty when signed out. */
function useAccountLinks() {
  const { session } = useAuth()
  const navigate = useNavigate()
  // US-107: a signed-in user never leaves a lead; each role starts a project in its own flow.
  const account = session
    ? session.role === 'ADMIN'
      ? { dashboardPath: '/admin/dashboard', start: '/admin/leads/new' }
      : { dashboardPath: '/app/dashboard', start: '/app/projects/new' }
    : null
  return {
    dashboardPath: account?.dashboardPath,
    onStartInApp: account ? () => navigate(account.start) : undefined,
  }
}

function CompanyRoute({ lang, setLang }: { lang: Lang; setLang: (l: AppLang) => void }) {
  return <CompanyPage lang={lang} setLang={setLang} {...useAccountLinks()} />
}

function LandingRoute({ lang, setLang }: { lang: Lang; setLang: (l: AppLang) => void }) {
  const account = useAccountLinks()
  usePageMeta({ ...LANDING_META[lang], path: '/', lang })
  return (
    <HomePage
      lang={lang}
      setLang={setLang}
      {...account}
      onSubmitLead={publicLeadsApi.submit}
    />
  )
}

/** Read once per visit; `null` when there is none or storage is unavailable. */
function takeSessionNotice(): string | null {
  try {
    const notice = sessionStorage.getItem('orivo_session_expired')
    if (notice) sessionStorage.removeItem('orivo_session_expired')
    return notice
  } catch {
    return null
  }
}

function LoginRoute({ lang, setLang }: { lang: AppLang; setLang: (l: AppLang) => void }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { session } = useAuth()
  const location = useLocation()
  const from = fromLocationState(location.state)
  useEffect(() => { savePostLoginPath(from) }, [from])
  // US-105: an invite to come back to wins, for every role. Read during render so that
  // `onSignIn` keeps the value even after the invite page has consumed it.
  const returnTo = peekReturnTo()
  if (session) return <Navigate to={returnTo ?? postLoginTarget(from, session.role)} replace />
  const googleError = searchParams.get('error') ?? undefined
  const notice = takeSessionNotice()
  const sessionExpired = notice === '1'
  const accountNotice = notice === 'ACCOUNT_BANNED' || notice === 'ACCOUNT_DISABLED' ? notice : undefined
  return <ScreenSignIn t={makeT(lang)} lang={lang} setLang={setLang} onSignIn={() => navigate(returnTo ?? postLoginTarget(from, getSession()?.role), { replace: true })} googleError={googleError} sessionExpired={sessionExpired} accountNotice={accountNotice} />
}

function RegisterRoute({ lang, setLang, globalInvite }: { lang: AppLang; setLang: (l: AppLang) => void; globalInvite: boolean }) {
  const navigate = useNavigate()
  const { session } = useAuth()
  const returnTo = peekReturnTo()
  if (session) return <Navigate to={returnTo ?? '/app'} replace />
  return <ScreenRegister t={makeT(lang)} lang={lang} setLang={setLang} globalInvite={globalInvite} onRegister={() => navigate(returnTo ?? '/app')} />
}

function AppShell({ dark, setDark, lang, setLang }: {
  dark: boolean; setDark: (d: boolean) => void; lang: AppLang; setLang: (l: AppLang) => void
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const { logout } = useAuth()
  const t = makeT(lang)
  const { count: unread, refetch: refetchNotifs } = useUnreadCount()

  const { profile, loading: profileLoading, refetch: refetchProfile } = useUserProfile()
  const [consentAccepted, setConsentAccepted] = useState(false)
  const showConsentModal =
    !consentAccepted && !profileLoading && profile !== null && profile.privacyPolicyAccepted !== true

  async function handleConsentAccept() {
    await userApi.consentPrivacyPolicy(true)
    setConsentAccepted(true)
    refetchProfile()
  }

  async function handleConsentDecline() {
    await userApi.consentPrivacyPolicy(false)
    await logout()
    navigate('/', { replace: true })
  }

  const { key: routeKey, projectName } = deriveRoute(location.pathname)
  const topbarMeta = TOPBAR[routeKey](t, projectName)

  return (
    <ChatWidgetProvider>
      <CustomerShell
        t={t}
        title={topbarMeta.title}
        breadcrumbs={topbarMeta.breadcrumbs}
        unread={unread}
        onNotificationsChange={refetchNotifs}
        lang={lang}
        setLang={setLang}
        dark={dark}
        setDark={setDark}
      >
        <Routes>
          <Route index element={<ZoneFallback zone="app" />} />
          <Route path="dashboard" element={<ScreenDashboard t={t} />} />
          <Route path="projects" element={<ScreenProjects t={t} />} />
          <Route path="projects/new" element={<ScreenNewProject t={t} />} />
          <Route path="projects/:id" element={<ScreenProjectDetail t={t} />} />
          <Route path="projects/:id/contract" element={<ScreenContractView t={t} />} />
          <Route path="projects/:id/change-requests/new" element={<ScreenNewChangeRequest t={t} />} />
          <Route path="projects/:projectId/change-requests/:crId" element={<ScreenProjectDetail t={t} />} />
          <Route path="messages" element={<ChatLinkRedirect />} />
          <Route path="payments" element={<ScreenPayments t={t} />} />
          <Route path="notifications" element={<ScreenNotifications t={t} onMarkRead={refetchNotifs} />} />
          <Route path="settings" element={<ScreenSettings t={t} lang={lang} setLang={setLang} />} />
          <Route path="*" element={<ZoneFallback zone="app" />} />
        </Routes>
      </CustomerShell>
      {showConsentModal && (
        <PrivacyPolicyModal t={t} onAccept={handleConsentAccept} onDecline={handleConsentDecline} />
      )}
      <MarkReadNotice t={t} />
    </ChatWidgetProvider>
  )
}

function AdminShell({ dark, setDark, lang, setLang }: {
  dark: boolean; setDark: (d: boolean) => void; lang: AppLang; setLang: (l: AppLang) => void
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const { logout } = useAuth()
  const t = makeT(lang)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const { data: dashboard } = useAsync(adminApi.dashboard)
  const { count: unread, refetch: refetchUnread } = useUnreadCount()

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  const routeKey = deriveAdminRoute(location.pathname)
  const topbarMeta = { title: t(`admin.topbar.${routeKey}.title`), sub: t(`admin.topbar.${routeKey}.sub`) }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--app-bg)' }}>
      <div
        className={`sidebar-backdrop${mobileMenuOpen ? ' open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />
      <AdminSidebar
        dark={dark}
        t={t}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        activeProjectCount={dashboard?.activeProjectCount ?? 0}
        totalClientCount={dashboard?.clientCount ?? 0}
        overdueInvoiceCount={0}
        unreadCount={unread}
      />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <AdminTopbar
          title={topbarMeta.title}
          sub={topbarMeta.sub}
          searchPlaceholder={t('admin.topbar.search')}
          dark={dark}
          lang={lang}
          setLang={setLang}
          onMenuOpen={() => setMobileMenuOpen(true)}
          actions={
            routeKey === 'dashboard' ? (
              <button
                onClick={() => setDark(!dark)}
                style={{ width: 36, height: 36, borderRadius: 8, background: 'transparent', border: '1px solid var(--app-border)', color: 'var(--app-ink)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}
              >
                {dark ? '☀' : '☾'}
              </button>
            ) : undefined
          }
        />
        <main style={{ flex: 1, overflowY: 'auto' }}>
          <Routes>
            <Route index element={<ZoneFallback zone="admin" />} />
            <Route path="dashboard" element={<ScreenAdminDashboard t={t} />} />
            <Route path="projects" element={<ScreenAdminProjects t={t} />} />
            <Route path="projects/:id" element={<ScreenAdminProjectDetail t={t} />} />
            <Route path="projects/:id/contract" element={<ScreenContractView t={t} basePath="/admin" />} />
            <Route path="projects/:projectId/change-requests/:crId" element={<ScreenAdminProjectDetail t={t} />} />
            <Route path="leads" element={<ScreenAdminLeads t={t} />} />
            <Route path="leads/new" element={<ScreenAdminLeadNew t={t} />} />
            <Route path="leads/:id" element={<ScreenAdminLeadDetail t={t} />} />
            <Route path="clients" element={<ScreenAdminClients t={t} />} />
            <Route path="messages" element={<ScreenAdminMessages t={t} />} />
            <Route path="payments" element={<ScreenAdminPayments t={t} />} />
            <Route path="notifications" element={<ScreenAdminNotifications t={t} onMarkRead={refetchUnread} />} />
            <Route path="settings" element={<ScreenAdminSettings t={t} />} />
            <Route path="payment-settings" element={<ScreenAdminPaymentSettings t={t} />} />
            <Route path="*" element={<ZoneFallback zone="admin" />} />
          </Routes>
        </main>
      </div>
      <MarkReadNotice t={t} />
    </div>
  )
}

function AppRoutes() {
  const [dark, setDark] = useState(false)
  const { session } = useAuth()
  const { pathname } = useLocation()
  // US-127: the invite of a GLOBAL lead defaults the pages around it to English and "Global".
  const [inviteGlobal, setInviteGlobal] = useState(readInviteGlobal)
  const onLeadCountry = useCallback((country: CustomerCountry) => {
    storeInviteGlobal(country === 'GLOBAL')
    setInviteGlobal(country === 'GLOBAL')
  }, [])
  const globalInvite = inviteGlobal && INVITE_FLOW_PATHS.includes(pathname)
  const [lang, setLang] = useUiLanguage(confirmedCountry(session) ?? (globalInvite ? 'GLOBAL' : undefined))

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
  }, [dark])

  return (
    <>
      <CountryGate t={makeT(lang)}>
        <RouteMeta lang={lang as Lang} />
        <Routes>
          <Route path="/" element={<LandingRoute lang={lang as Lang} setLang={setLang} />} />
          <Route path="/company" element={<CompanyRoute lang={lang as Lang} setLang={setLang} />} />
          <Route path="/about" element={<Navigate to="/company#about" replace />} />
          <Route path="/team" element={<Navigate to="/company#team" replace />} />
          <Route path="/careers" element={<Navigate to="/company#careers" replace />} />
          <Route path="/login" element={<LoginRoute lang={lang} setLang={setLang} />} />
          <Route path="/register" element={<RegisterRoute lang={lang} setLang={setLang} globalInvite={globalInvite} />} />
          <Route path="/project-invite" element={<ProjectInvitePage lang={lang} setLang={setLang} onLeadCountry={onLeadCountry} />} />
          <Route path="/auth/callback" element={<GoogleCallback />} />
          <Route path="/app/payos/success" element={<ProtectedRoute><PayOsSuccess t={makeT(lang)} /></ProtectedRoute>} />
          <Route path="/app/payos/cancel" element={<ProtectedRoute><PayOsCancel t={makeT(lang)} /></ProtectedRoute>} />
          <Route path="/app/admin/*" element={<AdminRoute t={makeT(lang)}><ZoneFallback zone="app" /></AdminRoute>} />
          <Route path="/app/*" element={<CustomerRoute t={makeT(lang)}><UserProfileProvider><AppShell dark={dark} setDark={setDark} lang={lang} setLang={setLang} /></UserProfileProvider></CustomerRoute>} />
          <Route path="/admin/*" element={<AdminRoute t={makeT(lang)}><UserProfileProvider><AdminShell dark={dark} setDark={setDark} lang={lang} setLang={setLang} /></UserProfileProvider></AdminRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </CountryGate>
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}

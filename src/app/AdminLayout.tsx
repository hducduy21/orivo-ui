import type { ReactNode, JSX } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { OrivoLockup, Avatar, Ico, LangSwitch } from '../components/shared'
import { UnreadBadge } from '../components/notifications/UnreadBadge'
import { useAuth } from '../auth/AuthContext'
import { useUserProfile } from '../auth/UserProfileContext'
import { useAvatar } from '../hooks/useAvatar'
import type { TFn } from '../data/i18n'
import type { AppLang } from '../data/i18n'

type AdminNavKey = 'dashboard' | 'projects' | 'leads' | 'clients' | 'messages' | 'payments' | 'notifications' | 'paymentSettings' | 'settings'

const NAV_PATHS: Record<AdminNavKey, string> = {
  dashboard: '/admin/dashboard',
  projects: '/admin/projects',
  leads: '/admin/leads',
  clients: '/admin/clients',
  messages: '/admin/messages',
  payments: '/admin/payments',
  notifications: '/admin/notifications',
  paymentSettings: '/admin/payment-settings',
  settings: '/admin/settings',
}

export function AdminSidebar({
  dark, t, onLogout, mobileOpen, onClose, activeProjectCount, totalClientCount, overdueInvoiceCount, unreadCount,
}: {
  dark: boolean
  t: TFn
  onLogout: () => void
  mobileOpen?: boolean
  onClose?: () => void
  activeProjectCount: number
  totalClientCount: number
  overdueInvoiceCount: number
  unreadCount: number
}) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { session } = useAuth()
  const { profile } = useUserProfile()
  const { src: avatarSrc } = useAvatar(profile?.id, profile?.avatarUrl)

  const displayName = session?.fullName ?? ''
  const displayEmail = session?.email ?? ''
  const avatarHue = profile?.avatarHue ?? 222

  const isActive = (key: AdminNavKey) => pathname.startsWith(NAV_PATHS[key])

  const items: { key: AdminNavKey; labelKey: string; icon: JSX.Element; badge?: number; count?: number; unread?: number }[] = [
    { key: 'dashboard', labelKey: 'admin.nav.dashboard', icon: <Ico.home /> },
    { key: 'projects', labelKey: 'admin.nav.projects', icon: <Ico.folder />, badge: activeProjectCount },
    { key: 'leads', labelKey: 'admin.nav.leads', icon: <Ico.spark /> },
    { key: 'clients', labelKey: 'admin.nav.clients', icon: <Ico.users />, badge: totalClientCount },
    { key: 'messages', labelKey: 'admin.nav.messages', icon: <Ico.msg /> },
    { key: 'payments', labelKey: 'admin.nav.payments', icon: <Ico.card />, count: overdueInvoiceCount },
    { key: 'notifications', labelKey: 'admin.nav.notifications', icon: <Ico.bell />, unread: unreadCount },
    { key: 'paymentSettings', labelKey: 'swift.nav', icon: <Ico.card /> },
    { key: 'settings', labelKey: 'admin.nav.settings', icon: <Ico.cog /> },
  ]

  return (
    <aside
      className={`app-sidebar${mobileOpen ? ' sidebar-open' : ''}`}
      style={{
        width: 'var(--app-sidebar-w)', height: '100vh',
        background: dark ? 'rgba(255,255,255,.02)' : '#fff',
        borderRight: '1px solid var(--app-border)',
        display: 'flex', flexDirection: 'column',
        position: 'sticky', top: 0, flexShrink: 0,
      }}
    >
      <button
        className="rsp-hamburger"
        onClick={onClose}
        aria-label="Close menu"
        style={{
          position: 'absolute', top: 14, right: 14,
          width: 32, height: 32, borderRadius: 8,
          background: 'transparent', border: '1px solid var(--app-border)',
          color: 'var(--app-ink)', cursor: 'pointer',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 18, zIndex: 1,
        }}
      >✕</button>

      {/* Brand */}
      <div style={{ height: 'var(--app-topbar-h)', display: 'flex', alignItems: 'center', flexDirection: 'column', justifyContent: 'center', gap: 2, padding: '0 20px', borderBottom: '1px solid var(--app-border)' }}>
        <OrivoLockup dark={dark} height={28} />
        <div style={{ fontSize: 10.5, color: 'var(--blue-600)', fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase' }}>{t('admin.roleLabel')}</div>
      </div>

      {/* Nav */}
      <nav style={{ padding: '16px 12px', flex: 1 }}>
        {items.map((it) => {
          const active = isActive(it.key)
          return (
            <button key={it.key} onClick={() => navigate(NAV_PATHS[it.key])} style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 12,
              padding: '9px 12px', marginBottom: 2,
              background: active ? (dark ? 'rgba(11,95,255,.18)' : 'var(--blue-50)') : 'transparent',
              color: active ? (dark ? '#8AA8FF' : 'var(--blue-700)') : 'var(--app-ink)',
              border: 'none', borderRadius: 8,
              fontFamily: 'inherit', fontSize: 14, fontWeight: active ? 600 : 500,
              cursor: 'pointer', textAlign: 'left', letterSpacing: '-0.005em',
            }}>
              <span style={{ fontSize: 18, display: 'inline-flex', opacity: active ? 1 : 0.7 }}>{it.icon}</span>
              <span style={{ flex: 1 }}>{t(it.labelKey)}</span>
              <UnreadBadge count={it.unread ?? 0} label={t('notif.unread', { n: it.unread ?? 0 })} />
              {(it.count ?? 0) > 0 && (
                <span style={{ fontSize: 11, fontWeight: 700, minWidth: 18, height: 18, padding: '0 5px', background: 'var(--accent-rose)', color: '#fff', borderRadius: 9, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{it.count}</span>
              )}
              {!it.count && (it.badge ?? 0) > 0 && (
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--app-ink3)', fontVariantNumeric: 'tabular-nums' }}>{it.badge}</span>
              )}
            </button>
          )
        })}
      </nav>

      {/* User card */}
      <div style={{ padding: '12px 14px', borderTop: '1px solid var(--app-border)', display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 10, padding: 8 }}>
          <Avatar name={displayName} size={32} hue={avatarHue} src={avatarSrc} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, letterSpacing: '-0.01em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--app-ink)' }}>{displayName}</div>
            <div style={{ fontSize: 11.5, color: 'var(--app-ink2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{displayEmail}</div>
          </div>
        </div>
        <button
          onClick={onLogout}
          title={t('set.sign_out')}
          style={{
            flexShrink: 0, width: 32, height: 32, borderRadius: 8,
            background: 'transparent', border: '1px solid var(--app-border)',
            color: 'var(--app-ink3)', cursor: 'pointer',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16,
          }}
        >
          <Ico.signOut />
        </button>
      </div>
    </aside>
  )
}

export function AdminTopbar({
  title, sub, actions, searchPlaceholder, dark, lang, setLang, onMenuOpen,
}: {
  title: string; sub?: string
  actions?: ReactNode; searchPlaceholder?: string; dark?: boolean
  lang: AppLang; setLang: (l: AppLang) => void
  onMenuOpen?: () => void
}) {
  return (
    <header style={{
      height: 'var(--app-topbar-h)', display: 'flex', alignItems: 'center', gap: 16,
      padding: '0 28px', borderBottom: '1px solid var(--app-border)',
      background: dark ? 'rgba(10,14,26,.85)' : 'rgba(255,255,255,.7)',
      backdropFilter: 'blur(12px)',
      position: 'sticky', top: 0, zIndex: 10,
    }}>
      <button
        className="rsp-hamburger"
        onClick={onMenuOpen}
        aria-label="Open menu"
        style={{
          width: 36, height: 36, borderRadius: 8,
          background: 'transparent', border: `1px solid ${dark ? 'rgba(255,255,255,.12)' : 'var(--app-border)'}`,
          color: dark ? 'rgba(255,255,255,.7)' : 'var(--app-ink)',
          cursor: 'pointer', display: 'inline-flex', alignItems: 'center',
          justifyContent: 'center', flexShrink: 0, fontSize: 16,
        }}
      >
        <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M3 6h18M3 12h18M3 18h18" />
        </svg>
      </button>

      <div style={{ flex: 1, minWidth: 0 }}>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--app-ink)' }}>{title}</h1>
        {sub && <div style={{ fontSize: 13, color: 'var(--app-ink2)', marginTop: 2 }}>{sub}</div>}
      </div>

      <div className="rsp-topbar-search" style={{ alignItems: 'center', gap: 8, padding: '7px 12px', background: dark ? 'rgba(255,255,255,.06)' : 'var(--ink-50)', border: `1px solid ${dark ? 'rgba(255,255,255,.1)' : 'var(--app-border)'}`, borderRadius: 8, width: 280, fontSize: 13, color: dark ? 'rgba(255,255,255,.45)' : 'var(--app-ink2)' }}>
        <Ico.search style={{ fontSize: 14 }} />
        <span style={{ flex: 1 }}>{searchPlaceholder ?? 'Search…'}</span>
        <span className="kbd" style={{ opacity: dark ? 0.5 : 1 }}>⌘K</span>
      </div>

      <LangSwitch lang={lang} setLang={setLang} dark={dark ?? false} />

      {actions}
    </header>
  )
}

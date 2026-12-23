import { useState } from 'react'
import type { CSSProperties, ReactNode, MouseEvent } from 'react'
import type { AppLang, TFn } from '../data/i18n'
import type { ProjectStatus } from '../api/types'

// ── Icons ──────────────────────────────────────────────────────────────────

type SvgProps = { style?: CSSProperties; className?: string }

// eslint-disable-next-line react-refresh/only-export-components -- icon map shared across the app; moving it would touch every importer (only dev fast-refresh is affected)
export const Ico = {
  arrow: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M5 12h14M13 5l7 7-7 7" />
    </svg>
  ),
  check: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M20 6L9 17l-5-5" />
    </svg>
  ),
  x: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  ),
  spark: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4 4M15 15l4 4M5 19l4-4M15 9l4-4" />
    </svg>
  ),
  cloud: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M17.5 19a4.5 4.5 0 100-9h-1.26A8 8 0 104 16.25" />
    </svg>
  ),
  wrench: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M14.7 6.3a4 4 0 015.7 5.6l-1.4 1.4a4 4 0 01-5.6 0L4 22l-2-2 8.7-9.4a4 4 0 010-5.6l1.4-1.4a4 4 0 015.6 0" />
    </svg>
  ),
  bolt: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" />
    </svg>
  ),
  shield: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6z" />
    </svg>
  ),
  star: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" {...p}>
      <path d="M12 2l3 7 7 .5-5.5 4.5L18 21l-6-3.5L6 21l1.5-7L2 9.5 9 9z" />
    </svg>
  ),
  code: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M16 18l6-6-6-6M8 6l-6 6 6 6" />
    </svg>
  ),
  home: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M3 11l9-8 9 8M5 9v11a1 1 0 001 1h4v-7h4v7h4a1 1 0 001-1V9" />
    </svg>
  ),
  folder: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
    </svg>
  ),
  plus: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  bell: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M6 8a6 6 0 1112 0v4l2 4H4l2-4zM10 20a2 2 0 004 0" />
    </svg>
  ),
  card: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <rect x="2" y="6" width="20" height="14" rx="2" />
      <path d="M2 11h20M6 16h4" />
    </svg>
  ),
  cog: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1A1.7 1.7 0 005 15a1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1A1.7 1.7 0 005 9a1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1A1.7 1.7 0 009 4.6 1.7 1.7 0 0010 3.1V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1A1.7 1.7 0 0019.4 9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" />
    </svg>
  ),
  search: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <circle cx="11" cy="11" r="8" />
      <path d="M21 21l-4.3-4.3" />
    </svg>
  ),
  msg: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
    </svg>
  ),
  doc: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6" />
    </svg>
  ),
  download: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
    </svg>
  ),
  upload: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M12 17V5M7 10l5-5 5 5M5 21h14" />
    </svg>
  ),
  more: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" {...p}>
      <circle cx="6" cy="12" r="1.5" />
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="18" cy="12" r="1.5" />
    </svg>
  ),
  google: (p: SvgProps = {}) => (
    <svg viewBox="0 0 48 48" width="1em" height="1em" {...p}>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 16 19 13 24 13c3.1 0 5.8 1.1 8 3l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.3 0 10.1-2 13.7-5.3l-6.3-5.3c-2 1.5-4.6 2.6-7.4 2.6-5.2 0-9.6-3.3-11.3-8l-6.6 5.1C9.6 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.2 4.3-4.1 5.7l6.3 5.3c-.4.4 6.5-4.7 6.5-15 0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  ),
  external: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M14 4h6v6M20 4l-8 8M10 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2v-4" />
    </svg>
  ),
  signOut: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
    </svg>
  ),
  user: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <circle cx="12" cy="7" r="4" />
      <path d="M4 21v-1a8 8 0 0116 0v1" />
    </svg>
  ),
  building: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18M9 9v12M15 9v12" />
    </svg>
  ),
  bag: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
      <path d="M3 6h18M16 10a4 4 0 01-8 0" />
    </svg>
  ),
  mobile: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <rect x="5" y="2" width="14" height="20" rx="2" />
      <path d="M12 18h.01" />
    </svg>
  ),
  grid: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  ),
  globe: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
    </svg>
  ),
  users: (p: SvgProps = {}) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
    </svg>
  ),
}

// ── Orivo logo ──────────────────────────────────────────────────────────────

/** Decorative app icon; always shown next to the brand name. */
export function OrivoMark({ size = 32 }: { size?: number }) {
  return <img src="/logo/orivo-app-icon.svg" alt="" width={size} height={size} className="block" />
}

/** Wordmark; the brand minimum width is 72px (height >= 25px). */
export function OrivoLockup({ dark = false, height = 28 }: { dark?: boolean; height?: number }) {
  const src = dark ? '/logo/orivo-wordmark-on-dark.svg' : '/logo/orivo-wordmark-on-light.svg'
  return <img src={src} alt="Orivo" height={height} className="block w-auto" style={{ height }} />
}

// ── Pill ────────────────────────────────────────────────────────────────────

export function Pill({ children, dark = false, dot = false, style }: { children: ReactNode; dark?: boolean; dot?: boolean; style?: CSSProperties }) {
  return (
    <span className="orivo-pill" style={{
      background: dark ? 'rgba(255,255,255,.06)' : 'var(--blue-50)',
      color: dark ? 'rgba(255,255,255,.85)' : 'var(--blue-700)',
      boxShadow: dark ? 'inset 0 0 0 1px rgba(255,255,255,.10)' : 'inset 0 0 0 1px var(--blue-100)',
      ...style,
    }}>
      {dot && <span style={{ width: 6, height: 6, borderRadius: 3, background: dark ? '#5C82FF' : 'var(--blue-600)', boxShadow: '0 0 0 3px rgba(11,95,255,.18)' }} />}
      {children}
    </span>
  )
}

// ── Button ──────────────────────────────────────────────────────────────────

type ButtonKind = 'primary' | 'secondary' | 'ghost' | 'dark'
type ButtonSize = 'sm' | 'md' | 'lg' | 'xl'

export function Button({
  children, kind = 'primary', size = 'md', dark = false, icon, onClick, style, disabled, type, 'aria-label': ariaLabel,
}: {
  children: ReactNode; kind?: ButtonKind; size?: ButtonSize; dark?: boolean
  icon?: ReactNode; onClick?: () => void; style?: CSSProperties; disabled?: boolean; 'aria-label'?: string
  type?: 'button' | 'submit'
}) {
  const sizes = {
    sm: { p: '8px 14px', fs: 14, r: 8 },
    md: { p: '12px 20px', fs: 15, r: 10 },
    lg: { p: '16px 26px', fs: 16, r: 12 },
    xl: { p: '18px 32px', fs: 17, r: 14 },
  }
  const s = sizes[size]
  const base: CSSProperties = {
    display: 'inline-flex', alignItems: 'center', gap: 8,
    padding: s.p, fontSize: s.fs, fontWeight: 600,
    borderRadius: s.r, border: 'none', cursor: 'pointer',
    fontFamily: 'inherit', letterSpacing: '-0.01em',
    transition: 'transform .15s, box-shadow .15s, background .15s',
    lineHeight: 1.1,
  }
  const variants: Record<ButtonKind, CSSProperties> = {
    primary: {
      background: 'linear-gradient(180deg, #2E5CFF 0%, #0B5FFF 100%)',
      color: '#fff',
      boxShadow: '0 1px 0 rgba(255,255,255,.25) inset, 0 8px 20px rgba(11,95,255,.35), 0 1px 2px rgba(11,95,255,.4)',
    },
    secondary: {
      background: dark ? 'rgba(255,255,255,.07)' : '#fff',
      color: dark ? '#fff' : 'var(--ink-900)',
      boxShadow: dark ? 'inset 0 0 0 1px rgba(255,255,255,.14)' : 'inset 0 0 0 1px var(--ink-200), 0 1px 2px rgba(11,17,47,.04)',
    },
    ghost: { background: 'transparent', color: dark ? '#fff' : 'var(--ink-900)' },
    dark: { background: 'var(--ink-950)', color: '#fff', boxShadow: '0 8px 20px rgba(0,0,0,.18)' },
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} aria-label={ariaLabel} style={{ ...base, ...variants[kind], ...style, opacity: disabled ? 0.45 : 1, cursor: disabled ? 'not-allowed' : 'pointer' }}>
      {children}
      {icon && <span style={{ display: 'inline-flex' }}>{icon}</span>}
    </button>
  )
}

// ── Avatar ──────────────────────────────────────────────────────────────────

export function Avatar({ name, size = 44, hue = 210, src }: { name: string; size?: number; hue?: number; src?: string | null }) {
  const initials = name.split(/\s+/).map((s) => s[0]).slice(0, 2).join('')
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (src && src !== failedSrc) {
    return (
      <img
        src={src} alt={name} onError={() => setFailedSrc(src)}
        style={{ width: size, height: size, borderRadius: size / 2, objectFit: 'cover', flexShrink: 0 }}
      />
    )
  }
  return (
    <div style={{
      width: size, height: size, borderRadius: size / 2,
      background: `linear-gradient(135deg, hsl(${hue} 80% 65%), hsl(${(hue + 40) % 360} 70% 50%))`,
      color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontWeight: 700, fontSize: size * 0.34, letterSpacing: '-0.02em',
      boxShadow: 'inset 0 0 0 2px rgba(255,255,255,.2)',
      flexShrink: 0,
    }}>{initials}</div>
  )
}

// ── Card (app) ──────────────────────────────────────────────────────────────

export function Card({ children, pad = 20, style, onClick }: {
  children: ReactNode; pad?: number; style?: CSSProperties; onClick?: () => void
}) {
  const handleEnter = onClick ? (e: MouseEvent<HTMLDivElement>) => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)' } : undefined
  const handleLeave = onClick ? (e: MouseEvent<HTMLDivElement>) => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '' } : undefined
  return (
    <div onClick={onClick} style={{
      background: 'var(--app-surface)', border: '1px solid var(--app-border)',
      borderRadius: 14, padding: pad, cursor: onClick ? 'pointer' : 'default',
      transition: 'transform .15s, box-shadow .15s, border-color .15s',
      ...style,
    }}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      {children}
    </div>
  )
}

// ── StageBadge ──────────────────────────────────────────────────────────────

import { STAGES } from '../data/mock'
import { projectColor } from '../data/utils'

export function StageBadge({ stage, status, size = 'md', t }: { stage: number; status?: ProjectStatus | null; size?: 'sm' | 'md' | 'lg'; t?: TFn }) {
  const s = STAGES[stage]
  const finished = status === 'CANCELLED' || status === 'COMPLETED'
  const color = projectColor(stage, status)
  const paused = status === 'PAUSED'
  const label = finished || paused
    ? (t ? t('projectStatus.' + status) : status === 'CANCELLED' ? 'Cancelled' : paused ? 'Paused' : 'Completed')
    : (t ? t('stage.' + s.key) : s.label)
  const sizes = { sm: { fs: 11, p: '3px 8px', dot: 6 }, md: { fs: 12, p: '4px 10px', dot: 7 }, lg: { fs: 13, p: '6px 12px', dot: 8 } }
  const sz = sizes[size]
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: sz.p, fontSize: sz.fs, fontWeight: 600,
      background: `color-mix(in oklab, ${color} 12%, transparent)`,
      color, borderRadius: 999, letterSpacing: '-0.005em',
    }}>
      {finished
        ? (status === 'CANCELLED' ? <Ico.x style={{ fontSize: sz.dot + 4 }} /> : <Ico.check style={{ fontSize: sz.dot + 4 }} />)
        : <span style={{ width: sz.dot, height: sz.dot, borderRadius: sz.dot / 2, background: color }} />}
      {label}
    </span>
  )
}

// ── StagePipeline ───────────────────────────────────────────────────────────

const BUILD_LOOP_STEPS = [
  { key: 'loop_analysis', fb: 'Phân tích' },
  { key: 'loop_design',   fb: 'Thiết kế'  },
  { key: 'loop_dev',      fb: 'Phát triển' },
  { key: 'loop_test',     fb: 'Kiểm thử'  },
  { key: 'loop_demo',     fb: 'Demo'       },
]

export function StagePipeline({ stage, status, compact = false, t, noHandover = false }: { stage: number; status?: ProjectStatus | null; compact?: boolean; t?: TFn; noHandover?: boolean }) {
  // Continuous development never reaches handover (US-141).
  const stages = noHandover ? STAGES.slice(0, 3) : STAGES
  const buildColor = STAGES[2].color
  const cancelled = status === 'CANCELLED'
  const completed = status === 'COMPLETED'
  const finished = cancelled || completed
  const tl = (key: string, fb: string) => t ? t('stage.' + key) : fb

  return (
    <div>
      {/* ── Main 4-stage pipeline ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 0, width: '100%' }}>
        {stages.map((stageDef, i) => {
          // Finished projects paint every step in the status colour; the current step of a cancelled project shows an ✕.
          const s = finished ? { ...stageDef, color: projectColor(stage, status) } : stageDef
          const done = finished || i < stage
          const active = !finished && i === stage
          const icon = cancelled && i === stage ? <Ico.x style={{ fontSize: compact ? 12 : 14 }} />
            : cancelled && i > stage ? i + 1
            : done ? <Ico.check style={{ fontSize: compact ? 12 : 14 }} /> : i + 1
          return (
            <div key={s.key} style={{ display: 'flex', alignItems: 'center', flex: i < stages.length - 1 ? 1 : 'none' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                <div style={{
                  width: compact ? 28 : 36, height: compact ? 28 : 36, borderRadius: '50%',
                  background: done ? s.color : (active ? `color-mix(in oklab, ${s.color} 16%, var(--app-surface))` : 'var(--ink-100)'),
                  color: done ? '#fff' : (active ? s.color : 'var(--app-ink3)'),
                  border: active ? `2px solid ${s.color}` : (done ? 'none' : '1px solid var(--app-border)'),
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 700, fontSize: compact ? 12 : 13,
                  boxShadow: active ? `0 0 0 4px color-mix(in oklab, ${s.color} 14%, transparent)` : 'none',
                  fontVariantNumeric: 'tabular-nums' as const,
                  transition: 'all .25s',
                }}>
                  {icon}
                </div>
                {!compact && (
                  <div style={{
                    fontSize: 11.5, fontWeight: active ? 600 : 500,
                    color: active ? s.color : (done ? 'var(--app-ink)' : 'var(--app-ink3)'),
                    letterSpacing: '-0.005em', whiteSpace: 'nowrap',
                  }}>{t ? t('stage.' + s.key) : s.label}</div>
                )}
              </div>
              {i < stages.length - 1 && (
                <div style={{
                  flex: 1, height: 2,
                  background: done ? s.color : (active ? `linear-gradient(90deg, ${s.color}, var(--app-border))` : 'var(--app-border)'),
                  margin: compact ? '0 6px' : '0 4px',
                  marginTop: compact ? 0 : -22,
                  borderRadius: 1, minWidth: compact ? 24 : 32,
                }} />
              )}
            </div>
          )
        })}
      </div>

      {/* ── Build loop (chỉ hiện khi đang ở bước Build, không compact) ── */}
      {stage === 2 && !compact && !finished && (
        <div style={{ marginTop: 18 }}>
          {/* Connector từ Build circle (≈ 66.67% - 7px from left) xuống */}
          <div style={{
            width: 2, height: 18,
            background: `linear-gradient(180deg, ${buildColor}, ${buildColor}55)`,
            marginLeft: noHandover ? 'calc(100% - 28px)' : 'calc(66.67% - 7px)',
          }} />

          {/* Loop container */}
          <div style={{
            border: `1.5px dashed color-mix(in oklab, ${buildColor} 38%, transparent)`,
            borderRadius: 14,
            padding: '14px 20px 18px',
            background: `color-mix(in oklab, ${buildColor} 5%, var(--app-bg, #fff))`,
          }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 16 }}>
              {/* Circular arrow icon */}
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={buildColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a9 9 0 1 1-9-9" />
                <polyline points="21 3 21 9 15 9" />
              </svg>
              <span style={{
                fontSize: 11, fontWeight: 700, color: buildColor,
                textTransform: 'uppercase', letterSpacing: '.08em',
              }}>
                {tl('loop_label', 'Vòng lặp phát triển')}
              </span>
            </div>

            {/* Steps row + loop arc */}
            <div style={{ maxWidth: 580, margin: '0 auto' }}>
              {/* Steps */}
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                {BUILD_LOOP_STEPS.map((step, i) => (
                  <div key={step.key} style={{ display: 'flex', alignItems: 'center', flex: i < BUILD_LOOP_STEPS.length - 1 ? 1 : 'none' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: '50%',
                        background: `color-mix(in oklab, ${buildColor} 13%, var(--app-surface))`,
                        color: buildColor,
                        border: `1.5px solid color-mix(in oklab, ${buildColor} 28%, transparent)`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 12, fontWeight: 700,
                      }}>{i + 1}</div>
                      <span style={{
                        fontSize: 10.5, fontWeight: 500, color: 'var(--app-ink)',
                        whiteSpace: 'nowrap',
                      }}>{tl(step.key, step.fb)}</span>
                    </div>
                    {i < BUILD_LOOP_STEPS.length - 1 && (
                      <div style={{
                        flex: 1, height: 1.5, minWidth: 10,
                        background: `color-mix(in oklab, ${buildColor} 28%, transparent)`,
                        margin: '0 4px', marginTop: -14,
                      }} />
                    )}
                  </div>
                ))}
              </div>

              {/* Loop return arc: U-shape dưới các steps, arrow ở đầu trái (quay lại Phân tích) */}
              <svg
                viewBox="0 0 580 26"
                width="100%"
                height="26"
                style={{ display: 'block', marginTop: 3, overflow: 'visible' }}
              >
                <path
                  d="M 570 5 L 570 17 Q 570 22 564 22 L 16 22 Q 10 22 10 17 L 10 5"
                  stroke={buildColor} strokeWidth="1.5" fill="none"
                  strokeOpacity="0.38" strokeDasharray="5 3.5"
                />
                {/* Arrowhead tại (10, 5) trỏ lên trên (← quay về bước đầu) */}
                <polyline
                  points="14,10 10,5 6,10"
                  stroke={buildColor} strokeWidth="1.5" fill="none"
                  strokeOpacity="0.6" strokeLinecap="round" strokeLinejoin="round"
                />
                {/* Label ở giữa cung */}
                <text
                  x="290" y="19"
                  textAnchor="middle" fontSize="8.5"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  fill={buildColor} fillOpacity="0.5" fontWeight="500" letterSpacing="0.04em"
                >
                  {tl('loop_repeat', 'lặp đến khi được duyệt')}
                </text>
              </svg>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export function LangSwitch({ lang, setLang, dark = false }: { lang: AppLang; setLang: (l: AppLang) => void; dark?: boolean }) {
  const isVi = lang === 'vi'
  const flag = isVi ? '🇻🇳' : '🇬🇧'
  const label = isVi ? 'VI' : 'EN'

  return (
    <button
      onClick={() => setLang(isVi ? 'en' : 'vi')}
      aria-label="Switch language"
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 8,
        padding: '4px 14px 4px 4px',
        background: dark
          ? 'linear-gradient(180deg, rgba(255,255,255,.10) 0%, rgba(255,255,255,.05) 100%)'
          : 'linear-gradient(180deg, #ffffff 0%, #e8eaed 100%)',
        border: `1px solid ${dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.14)'}`,
        borderRadius: 'var(--r-full)',
        boxShadow: dark
          ? 'inset 0 1px 0 rgba(255,255,255,.08), 0 1px 3px rgba(0,0,0,.4)'
          : 'inset 0 1px 0 rgba(255,255,255,.9), 0 1px 3px rgba(0,0,0,.12)',
        cursor: 'pointer', fontFamily: 'inherit',
        transition: 'opacity 0.15s',
      }}
    >
      {/* Flag circle */}
      <span style={{
        width: 30, height: 30, borderRadius: '50%',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 20, lineHeight: 1, flexShrink: 0,
        background: dark ? 'rgba(255,255,255,.06)' : '#fff',
        boxShadow: dark
          ? '0 2px 6px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.1)'
          : '0 2px 6px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.8)',
        overflow: 'hidden',
      }}>
        {flag}
      </span>

      {/* Label */}
      <span style={{
        fontSize: 13, fontWeight: 700, letterSpacing: '.04em',
        color: dark ? 'rgba(255,255,255,.85)' : 'var(--ink-700)',
      }}>
        {label}
      </span>
    </button>
  )
}

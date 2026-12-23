import type { ProjectStage, ProjectStatus, ProjectType, ProjectSummaryResponse } from '../api/types'
import { STAGES } from './mock'
import { businessToday, parseCalendarDate, parseServerDate } from './serverDate'
import type { TFn } from './i18n'
import { getDisplayLang } from './displayLang'
import { formatMoney } from './money'
import { ownPaid } from './projectBalance'

export const STAGE_ORDER: ProjectStage[] = [
  'REQUIREMENTS', 'CONFIRM', 'BUILD', 'HANDOVER',
]

export function stageIndex(stage: ProjectStage): number {
  return STAGE_ORDER.indexOf(stage)
}

export const COVER_BY_TYPE: Record<ProjectType, string> = {
  WEBSITE: 'linear-gradient(135deg, #8B5CF6, #06B6D4)',
  TOOLS: 'linear-gradient(135deg, #0B5FFF, #06B6D4)',
  BOT: 'linear-gradient(135deg, #10B981, #0B5FFF)',
  SHEET_APP: 'linear-gradient(135deg, #16A34A, #059669)',
  MOBILE_APP: 'linear-gradient(135deg, #F59E0B, #F43F5E)',
  OTHER: 'linear-gradient(135deg, #6B7280, #374151)',
}

export const TYPE_LABELS: Record<ProjectType, string> = {
  WEBSITE: 'Website',
  TOOLS: 'Tools',
  BOT: 'Bot',
  SHEET_APP: 'Sheet App',
  MOBILE_APP: 'Mobile App',
  OTHER: 'Other',
}

export function nameHue(name: string): number {
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) & 0xffff
  return h % 360
}

export function relativeTime(iso: string, t?: TFn): string {
  const diff = Date.now() - parseServerDate(iso).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return t ? t('time.justNow') : 'Just now'
  if (m < 60) return t ? t('time.minAgo', { n: m }) : `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return t ? t('time.hAgo', { n: h }) : `${h}h ago`
  const d = Math.floor(h / 24)
  if (d === 1) return t ? t('time.yesterday') : 'Yesterday'
  if (d < 7) return t ? t('time.daysAgo', { n: d }) : `${d} days ago`
  const date = parseServerDate(iso)
  return t ? formatUiDate(date, t) : date.toLocaleDateString()
}

/** `20/12/2026` in Vietnamese, `20 Dec 2026` in English. */
export function formatUiDate(date: Date, t: TFn): string {
  return formatDay(date, t('notif.lang') === 'en')
}

function formatDay(date: Date, english: boolean): string {
  const month = english ? 'short' : '2-digit'
  const day = english ? 'numeric' : '2-digit'
  return new Intl.DateTimeFormat('en-GB', { day, month, year: 'numeric' }).format(date)
}

export function getTypeLabel(type: ProjectType, t: TFn): string {
  const map: Record<ProjectType, string> = {
    WEBSITE: t('newp.types.website.l'),
    TOOLS: t('newp.types.tools.l'),
    BOT: t('newp.types.bot.l'),
    SHEET_APP: t('newp.types.sheet_app.l'),
    MOBILE_APP: t('newp.types.mobile_app.l'),
    OTHER: t('newp.types.other.l'),
  }
  return map[type] ?? type
}

/** 9–12 digits; an optional leading `+` and spaces, dots, dashes or parentheses are ignored. */
export function isValidPhone(phone: string): boolean {
  return /^\+?\d{9,12}$/.test(phone.replace(/[\s.\-()]/g, ''))
}

/** For amounts that are always VND (aggregate totals). Project amounts use `formatMoney`. */
export function formatVND(amount: number): string {
  return formatMoney(Math.round(amount), 'VND')
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = parseCalendarDate(iso) ?? parseServerDate(iso)
  if (getDisplayLang() === 'en') return formatDay(date, true)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/** List/table date per UI language (`20/12/2026` vi, `20 Dec 2026` en); accepts date-only values and timestamps. */
export function formatUiDateValue(value: string | null | undefined, t: TFn): string {
  if (!value) return '—'
  const date = parseCalendarDate(value) ?? parseServerDate(value)
  return Number.isNaN(date.getTime()) ? value : formatUiDate(date, t)
}

/** Date and time of a server timestamp in the browser zone, per UI language. */
export function formatUiDateTime(value: string, t: TFn): string {
  const date = parseServerDate(value)
  if (Number.isNaN(date.getTime())) return value
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(date)
  return `${formatUiDate(date, t)} ${time}`
}

/** For date-only values (`YYYY-MM-DD`): includes the year and never shifts with the time zone. */
export function formatCalendarDate(date: string | null | undefined): string {
  if (!date) return '—'
  const day = parseCalendarDate(date)
  if (!day) return date
  if (getDisplayLang() === 'en') return formatDay(day, true)
  return day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

const EXTENSION_MIME_TYPES: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', svg: 'image/svg+xml', pdf: 'application/pdf',
}

// `kind` from the backend is a coarse bucket (image / pdf / file), not a real MIME type.
export function mimeTypeForReference(kind: string, name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  if (EXTENSION_MIME_TYPES[ext]) return EXTENSION_MIME_TYPES[ext]
  if (kind === 'pdf') return 'application/pdf'
  if (kind === 'image') return 'image/png'
  return 'application/octet-stream'
}

export function base64ToBlob(base64: string, mimeType: string): Blob {
  const byteChars = atob(base64)
  const bytes = new Uint8Array(byteChars.length)
  for (let i = 0; i < byteChars.length; i++) bytes[i] = byteChars.charCodeAt(i)
  return new Blob([bytes], { type: mimeType })
}

export type AdminFlag = 'unpriced' | 'overdue' | 'unpaid'

/** Best-effort attention flag derived from fields already on `ProjectSummaryResponse` — the backend has no dedicated flag field. */
export function adminProjectFlag(p: ProjectSummaryResponse): AdminFlag | null {
  // US-124/125: a paused or cancelled project is never flagged.
  if (p.status === 'PAUSED' || p.status === 'CANCELLED') return null
  if (p.contractType === 'CONTINUOUS') {
    // US-141: no price and no handover; a rate takes the price's place.
    if (p.pointRate == null) return 'unpriced'
    if (p.status !== 'COMPLETED' && p.dueDate && p.dueDate < businessToday()) return 'overdue'
    return (p.billing?.outstandingAmount ?? 0) > 0 ? 'unpaid' : null
  }
  if (p.price == null) return 'unpriced'
  if (p.dueDate && p.dueDate < businessToday() && p.step !== 'HANDOVER') return 'overdue'
  if (ownPaid(p) < p.price) return 'unpaid'
  return null
}

/** Colour for a project: cancelled/completed override the stage colour so finished projects stand out. */
export function projectColor(stage: number, status?: ProjectStatus | null): string {
  if (status === 'CANCELLED') return 'var(--status-cancelled)'
  if (status === 'COMPLETED') return 'var(--status-completed)'
  if (status === 'PAUSED') return 'var(--accent-amber)'
  return STAGES[stage].color
}

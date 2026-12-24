import { useState, type ReactNode, type CSSProperties } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { Card, Button, StageBadge, StagePipeline } from '../../../components/shared'
import { activityText } from '../../../data/systemText'
import { stageIndex, getTypeLabel, relativeTime, isValidPhone, mimeTypeForReference, base64ToBlob } from '../../../data/utils'
import { parseCalendarDate, parseServerDate } from '../../../data/serverDate'
import { currencyOf, formatMoney } from '../../../data/money'
import { ownPaid } from '../../../data/projectBalance'
import { isValidEmail } from '../../../data/authRules'
import { currencyErrorText } from '../../../data/currencyErrors'
import { CONTRACT_LOCKED_MESSAGE, contractLockErrorText, isContractField } from '../../../data/contractLock'
import { PriceForm } from '../../../components/PriceForm'
import { PointRateForm } from '../../../components/PointRateForm'
import { canAdvanceProject, continuousErrorText, continuousStateText, isContinuous, rateText } from '../../../data/continuous'
import { MoneyInput } from '../../../components/MoneyInput'
import { invalidAmountKey } from '../../../data/money'
import { cleanFeatures, fieldErrorsText, localizeProjectFieldErrors, maxLengthOf, projectFieldErrors } from '../../../data/projectLimits'
import { entityPositionServerError, isEntityPositionTooLong } from '../../../data/entityPosition'
import { canSetPrice, priceStateOf, stageFromStep, projectStepLabel } from '../../../data/projectStep'
import { ENTITY_TYPE_KEYS, TIMELINE_KEYS, CONTRACT_KEYS, SELECTABLE_CONTRACT_KEYS, featureLabel } from '../../../data/projectOptions'
import { FeaturePicker } from '../../../components/FeaturePicker'
import { ActivityChanges } from '../../../components/ActivityChanges'
import { GenerateContractAction } from '../../../components/GenerateContractAction'
import { ProjectSpecList } from '../../../components/ProjectSpecList'
import { ChangeRequestsPanel } from '../../../components/projectDetail/ChangeRequestsPanel'
import { ContractDocumentsPanel } from '../../../components/projectDetail/contract/ContractDocumentsPanel'
import { AdminProgressUpload } from '../../../components/projectDetail/AdminProgressUpload'
import { AdminLifecycleActions } from '../../../components/projectDetail/AdminLifecycleActions'
import { AdminPauseActions } from '../../../components/projectDetail/AdminPauseActions'
import { AdminPausedNote } from '../../../components/projectDetail/AdminPausedNote'
import { AdminCancelAction } from '../../../components/projectDetail/AdminCancelAction'
import { AdminCancelledNote } from '../../../components/projectDetail/AdminCancelledNote'
import { isPaused, isPausedError } from '../../../data/projectPause'
import { handoverInvoiceText, lifecycleErrorText } from '../../../data/lifecycle'
import { ProjectInvoices } from '../../../components/invoices/ProjectInvoices'
import { BillingSummary } from '../../../components/invoices/BillingSummary'
import { PeriodInvoiceButton } from '../../../components/invoices/PeriodInvoiceButton'
import { ProjectDetailTabs } from '../../../components/projectDetail/ProjectDetailTabs'
import { defaultTabFor, hiddenTabsFor } from '../../../components/projectDetail/tabs'
import { useProjectTab } from '../../../components/projectDetail/useProjectTab'
import { STAGES } from '../../../data/mock'
import { OrivoSignPanel } from '../../../components/OrivoSignPanel'
import { VerifyIdentityBlock } from '../../../components/VerifyIdentityBlock'
import { useAsync } from '../../../hooks/useAsync'
import { AccessDenied } from '../../../components/AccessDenied'
import { isAccessDenied } from '../../../data/accessDenied'
import { adminApi } from '../../../api/admin'
import { leadErrorMessage } from '../../../data/leadErrors'
import { projectsApi } from '../../../api/projects'
import type { AdminUpdateProjectRequest, ProjectDetailResponse, ProjectLinks, ProjectStatus, ProjectType } from '../../../api/types'
import type { TFn } from '../../../data/i18n'

/** The form edits links as flat fields; they are nested under `links` only when loading and saving. */
type Draft = Omit<AdminUpdateProjectRequest, 'links'> & ProjectLinks & { status?: ProjectStatus }
type FieldKey = keyof Draft
type FieldKind = 'text' | 'textarea' | 'url' | 'email' | 'date' | 'money' | 'select' | 'bool' | 'features'
type Option = { value: string; label: string }
interface Field { key: FieldKey; kind: FieldKind; options?: Option[]; wide?: boolean; required?: boolean; readOnly?: boolean }
interface Section { titleKey: string; fields: Field[] }

const PROJECT_TYPES: ProjectType[] = ['WEBSITE', 'TOOLS', 'BOT', 'SHEET_APP', 'MOBILE_APP', 'OTHER']
const STATUSES = ['ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED']

function buildSections(t: TFn): Section[] {
  const opts = (values: readonly string[], label: (v: string) => string): Option[] => values.map((v) => ({ value: v, label: label(v) }))
  return [
    {
      titleKey: 'sec_overview',
      fields: [
        { key: 'name', kind: 'text', required: true },
        { key: 'type', kind: 'select', required: true, options: opts(PROJECT_TYPES, (v) => getTypeLabel(v as ProjectType, t)) },
        // US-123: the status only changes through the lifecycle actions.
        { key: 'status', kind: 'select', readOnly: true, options: opts(STATUSES, (v) => t(`admin.projectDetail.statuses.${v}`)) },
        { key: 'dueDate', kind: 'date' },
        { key: 'description', kind: 'textarea', wide: true },
      ],
    },
    {
      titleKey: 'sec_entity',
      fields: [
        { key: 'entityType', kind: 'select', options: opts(ENTITY_TYPE_KEYS, (v) => t(`newp_extra.entityTypes.${v}.l`)) },
        { key: 'entityName', kind: 'text' },
        { key: 'entityUserPosition', kind: 'text' },
        { key: 'entityPhone', kind: 'text' },
        { key: 'entityEmail', kind: 'email' },
        { key: 'entityTaxId', kind: 'text' },
        { key: 'entityTimezone', kind: 'text' },
        { key: 'entityAddress', kind: 'text', wide: true },
      ],
    },
    {
      titleKey: 'sec_scope',
      fields: [
        { key: 'timeline', kind: 'select', options: opts(TIMELINE_KEYS, (v) => t(`newp_extra.timelines.${v}.l`)) },
        { key: 'expectedUsers', kind: 'text' },
        { key: 'features', kind: 'features', wide: true },
        { key: 'currentWebsiteUrl', kind: 'url' },
        { key: 'styleDescription', kind: 'textarea', wide: true },
        { key: 'styleReferenceUrl', kind: 'url', wide: true },
      ],
    },
    {
      titleKey: 'sec_contract',
      fields: [
        { key: 'contractType', kind: 'select', options: opts(CONTRACT_KEYS, (v) => t(`newp_extra.contracts.${v}.l`)) },
        { key: 'nda', kind: 'bool' },
        { key: 'budget', kind: 'money' },
      ],
    },
    {
      titleKey: 'sec_links',
      fields: [
        { key: 'designLink', kind: 'url' },
        { key: 'documentsLink', kind: 'url' },
        { key: 'repoLink', kind: 'url' },
        { key: 'meetingLink', kind: 'url' },
        { key: 'boardLink', kind: 'url' },
      ],
    },
  ]
}

const LINK_KEYS: (keyof ProjectLinks)[] = ['designLink', 'documentsLink', 'repoLink', 'meetingLink', 'boardLink']

/** Fields where the server reads `null` as "keep" and `""` as "clear". */
const CLEARABLE_KEYS: FieldKey[] = [
  'description', 'entityType', 'entityName', 'entityUserPosition', 'entityPhone', 'entityEmail', 'entityAddress',
  'entityTaxId', 'entityTimezone', 'currentWebsiteUrl', 'styleDescription', 'styleReferenceUrl', 'expectedUsers',
  'budget', 'dueDate', 'timeline',
]

/** The project with its nested `links` spread onto the top level, so every field is looked up by its key. */
function flatProject(p: ProjectDetailResponse): Record<string, unknown> {
  return { ...p, ...p.links }
}

function pickDraft(p: ProjectDetailResponse, keys: FieldKey[]): Draft {
  const flat = flatProject(p)
  const draft: Record<string, unknown> = {}
  for (const k of keys) draft[k] = flat[k] ?? null
  return draft as Draft
}

/**
 * Turns emptied clearable fields into `""`, and nests changed link fields under `links`,
 * sending every link so the backend never drops the untouched ones.
 */
function toUpdateRequest(changes: Draft, draft: Draft): AdminUpdateProjectRequest {
  const rest: Record<string, unknown> = { ...changes }
  for (const k of CLEARABLE_KEYS) if (rest[k] === null) rest[k] = ''
  if (Array.isArray(rest.features)) rest.features = cleanFeatures(rest.features as string[])
  for (const k of LINK_KEYS) delete rest[k]
  if (!LINK_KEYS.some((k) => k in changes)) return rest
  const links: ProjectLinks = {}
  for (const k of LINK_KEYS) links[k] = (normalize(draft[k], 'url') as string | null) ?? ''
  return { ...rest, links }
}

/** Trims strings, turns blanks into `null` and dates into `YYYY-MM-DD`, so an untouched field never looks changed. */
function normalize(value: unknown, kind: FieldKind): unknown {
  if (value == null) return kind === 'features' ? [] : null
  if (kind === 'date') return String(value).slice(0, 10) || null
  if (typeof value === 'string') return value.trim() || null
  return value
}

function fullDate(iso: string): string {
  return (parseCalendarDate(iso) ?? parseServerDate(iso)).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

function errorMessage(err: unknown, fallback: string, t: TFn): string {
  if (isPausedError(err)) return t('pause.errorPaused')
  const message = axios.isAxiosError(err) ? (err.response?.data as { message?: string })?.message : undefined
  const details = fieldErrorsText(projectFieldErrors(err))
  if (details) return `${message ?? fallback}\n${details}`
  return continuousErrorText(err, t) ?? currencyErrorText(message, t) ?? contractLockErrorText(message, t) ?? message ?? fallback
}

const inputStyle: CSSProperties = {
  width: '100%', padding: '8px 11px', background: 'var(--app-bg)', color: 'var(--app-ink)',
  border: '1px solid var(--app-border)', borderRadius: 8, fontFamily: 'inherit', fontSize: 13.5,
  boxSizing: 'border-box',
}
const labelStyle: CSSProperties = { fontSize: 11.5, fontWeight: 600, color: 'var(--app-ink2)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 6 }
const smallBtn: CSSProperties = { padding: '6px 12px', background: 'var(--app-surface)', border: '1px solid var(--app-border)', borderRadius: 7, fontFamily: 'inherit', fontSize: 12.5, color: 'var(--app-ink)', cursor: 'pointer' }
const primaryBtn: CSSProperties = { ...smallBtn, background: 'var(--blue-600)', border: 'none', color: '#fff', fontWeight: 600 }

function SectionCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card pad={20}>
      <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--app-ink)', marginBottom: 16 }}>{title}</div>
      {children}
    </Card>
  )
}

/** Serves `projects/:id` and `projects/:projectId/change-requests/:crId`. */
export function ScreenAdminProjectDetail({ t }: { t: TFn }) {
  const params = useParams()
  const id = params.id ?? params.projectId ?? ''
  return <AdminProjectDetail key={id} id={id} crId={params.crId} t={t} />
}

function AdminProjectDetail({ id, crId, t }: { id: string; crId?: string; t: TFn }) {
  const navigate = useNavigate()
  const { data: project, loading, error, errorCause, refetch } = useAsync(() => projectsApi.get(id), [id])
  const { data: activity, refetch: refetchActivity } = useAsync(() => projectsApi.activity(id), [id])

  const sections = buildSections(t)
  const fields = sections.flatMap((s) => s.fields)
  const keys = fields.map((f) => f.key)

  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Draft>({})
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [positionError, setPositionError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({})

  const [busy, setBusy] = useState(false)
  const [leadValue, setLeadValue] = useState('')
  const [opening, setOpening] = useState<string | null>(null)
  const { tab, select, openCrId } = useProjectTab({
    base: `/admin/projects/${id}`,
    step: project?.step,
    crId,
    hidden: hiddenTabsFor(!!project && isContinuous(project)),
  })

  if (loading && !project) {
    return <div style={{ padding: 80, textAlign: 'center', color: 'var(--app-ink3)' }}>{t('common.loading')}</div>
  }
  if (isAccessDenied(errorCause)) return <AccessDenied t={t} />
  if (!project) {
    return (
      <div className="rsp-page">
        <button onClick={() => navigate('/admin/projects')} style={{ ...smallBtn, marginBottom: 16 }}>{t('admin.projectDetail.back')}</button>
        <Card pad={24}><div style={{ color: '#DC2626', fontSize: 14 }}>{error ?? t('admin.projectDetail.loadError')}</div></Card>
      </div>
    )
  }
  const p = project
  const currency = currencyOf(p.currency ?? p.budgetCurrency)
  const locked = p.contractDataLocked === true
  const isLocked = (key: FieldKey) => locked && isContractField(key)
  const paused = isPaused(p)
  const cancelled = p.status === 'CANCELLED'
  /** No edits while paused; a cancelled project is final. */
  const frozen = paused || cancelled

  function refreshAll() {
    refetch()
    refetchActivity()
  }

  /** Entity rules shared with NewProject: individuals have no position; others need an address. */
  const effectiveEntityType = editing && 'entityType' in draft ? draft.entityType : p.entityType
  const isIndividual = effectiveEntityType === 'individual'
  const addressRequired = !!effectiveEntityType && !isIndividual
  const isHidden = (key: FieldKey) => key === 'entityUserPosition' && isIndividual
  const isRequired = (f: Field) => f.required || (f.key === 'entityAddress' && addressRequired)

  const shownPositionError = isEntityPositionTooLong(draft.entityUserPosition ?? '')
    ? t('newp_extra.entityPositionTooLong')
    : positionError

  function setField(key: FieldKey, value: unknown) {
    if (key === 'entityUserPosition') setPositionError('')
    setDraft((d) => ({ ...d, [key]: value }))
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function changedFields(): Draft {
    const original = pickDraft(p, keys)
    const changes: Record<string, unknown> = {}
    for (const f of fields) {
      if (f.readOnly || isLocked(f.key)) continue
      const next = normalize(draft[f.key], f.kind)
      if (JSON.stringify(next) !== JSON.stringify(normalize(original[f.key], f.kind))) changes[f.key] = next
    }
    return changes as Draft
  }

  async function handleSave() {
    // NaN would be sent as null and clear the stored amount.
    if (fields.some((f) => !isLocked(f.key) && Number.isNaN(draft[f.key]))) {
      setMessage({ ok: false, text: t(invalidAmountKey(currency)) })
      return
    }
    const changes = changedFields()
    if (Object.keys(changes).length === 0) {
      setEditing(false)
      setMessage({ ok: true, text: t('admin.projectDetail.noChanges') })
      return
    }
    const invalid: Partial<Record<FieldKey, string>> = {}
    if ('name' in changes && changes.name == null) invalid.name = t('projectErrors.field.name')
    if (changes.entityEmail && !isValidEmail(changes.entityEmail)) invalid.entityEmail = t('projectErrors.field.entityEmail')
    setFieldErrors(invalid)
    if (Object.keys(invalid).length > 0) {
      setMessage({ ok: false, text: t('projectErrors.summary') })
      return
    }
    if (!locked && addressRequired) {
      const address = 'entityAddress' in changes ? changes.entityAddress : draft.entityAddress ?? p.entityAddress
      if (!String(address ?? '').trim()) {
        setFieldErrors({ entityAddress: t('newp_extra.errorEntityAddress') })
        setMessage({ ok: false, text: t('newp_extra.errorEntityAddress') })
        return
      }
    }
    const missing = fields.find((f) => f.required && f.key in changes && changes[f.key] == null)
    if (missing) {
      setMessage({ ok: false, text: t('admin.projectDetail.errorRequired', { field: t(`admin.projectDetail.f_${missing.key}`) }) })
      return
    }
    if (changes.entityPhone && !isValidPhone(changes.entityPhone)) {
      setMessage({ ok: false, text: t('common.invalidPhone') })
      return
    }
    if (!locked && !isIndividual && isEntityPositionTooLong(draft.entityUserPosition ?? '')) {
      setMessage({ ok: false, text: t('newp_extra.entityPositionTooLong') })
      return
    }
    setSaving(true)
    setMessage(null)
    setPositionError('')
    try {
      const result = await adminApi.updateProject(p.id, toUpdateRequest(changes, draft))
      if (!result.success) {
        setMessage({ ok: false, text: result.message || t('admin.projectDetail.saveFailed') })
        return
      }
      setEditing(false)
      setMessage({ ok: true, text: t('admin.projectDetail.saved', { n: Object.keys(changes).length }) })
      refreshAll()
    } catch (err) {
      setPositionError(entityPositionServerError(err) ?? '')
      const localized = localizeProjectFieldErrors(projectFieldErrors(err), t)
      setFieldErrors({ name: localized.name, entityEmail: localized.entityEmail })
      setMessage({ ok: false, text: errorMessage(err, t('admin.projectDetail.saveFailed'), t) })
      // Confirmed elsewhere in the meantime: reload so the fields turn read-only.
      if (isPausedError(err) || (axios.isAxiosError(err) && err.response?.data?.message === CONTRACT_LOCKED_MESSAGE)) refreshAll()
    } finally {
      setSaving(false)
    }
  }

  async function runAction(action: () => Promise<unknown>, onDone?: () => void, toErrorText?: (err: unknown) => string, reloadOnError = false) {
    setBusy(true)
    setMessage(null)
    try {
      await action()
      onDone?.()
      refreshAll()
    } catch (err) {
      setMessage({ ok: false, text: toErrorText ? toErrorText(err) : errorMessage(err, t('admin.projectDetail.saveFailed'), t) })
      // The page was out of date: show what the server has now, keeping the message.
      if (reloadOnError || isPausedError(err)) refreshAll()
    } finally {
      setBusy(false)
    }
  }

  function advanceStage() {
    const question = t('admin.projects.advanceStageConfirm', { name: p.name })
    // Only BUILD -> HANDOVER bills the balance.
    const invoice = p.step === 'BUILD' ? handoverInvoiceText(p, t) : null
    if (window.confirm(invoice ? `${question}\n\n${invoice}` : question)) runAction(() => adminApi.advanceStage(p.id))
  }

  async function openReference(refId: string) {
    setOpening(refId)
    try {
      const result = await projectsApi.reference(p.id, refId)
      const ref = result.data
      if (result.success && ref?.content) {
        const blobUrl = URL.createObjectURL(base64ToBlob(ref.content, mimeTypeForReference(ref.kind, ref.name)))
        window.open(blobUrl, '_blank', 'noreferrer')
        setTimeout(() => URL.revokeObjectURL(blobUrl), 10000)
      }
    } finally {
      setOpening(null)
    }
  }

  const empty = <span style={{ color: 'var(--app-ink3)' }}>—</span>

  function renderValue(f: Field): ReactNode {
    const v = flatProject(p)[f.key]
    if (v == null || v === '' || (Array.isArray(v) && v.length === 0)) return empty
    switch (f.kind) {
      case 'select': return f.options?.find((o) => o.value === v)?.label ?? String(v)
      case 'bool': return v ? t('admin.projectDetail.yes') : t('admin.projectDetail.no')
      case 'money': return formatMoney(v as number, currency)
      case 'date': return fullDate(v as string)
      case 'url': return <a href={v as string} target="_blank" rel="noreferrer" style={{ color: 'var(--blue-600)', wordBreak: 'break-all' }}>{v as string}</a>
      case 'features':
        return (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {(v as string[]).map((feat) => (
              <span key={feat} style={{ padding: '3px 9px', borderRadius: 6, background: 'var(--ink-100)', fontSize: 12.5 }}>{featureLabel(feat, t)}</span>
            ))}
          </div>
        )
      default: return <span style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{String(v)}</span>
    }
  }

  /** BUG-034: the server cannot clear `contractType` or `nda`, so a stored value has no empty option. */
  const offersEmpty = (key: FieldKey) =>
    (key !== 'contractType' && key !== 'nda') || flatProject(p)[key] == null

  function renderInput(f: Field): ReactNode {
    const v = draft[f.key]
    const id = `field-${f.key}`
    if (f.key === 'entityUserPosition') {
      return (
        <>
          <input id={id} value={(v as string) ?? ''} onChange={(e) => setField(f.key, e.target.value)} style={inputStyle}
            placeholder={t('newp_extra.entityPositionPlaceholder')}
            aria-invalid={!!shownPositionError} aria-describedby={shownPositionError ? `${id}-error` : undefined} />
          {shownPositionError && <div id={`${id}-error`} role="alert" className="mt-1 text-[12.5px] text-red-600">{shownPositionError}</div>}
        </>
      )
    }
    switch (f.kind) {
      case 'textarea':
        return <textarea id={id} value={(v as string) ?? ''} maxLength={maxLengthOf(f.key)} onChange={(e) => setField(f.key, e.target.value)} rows={4} style={{ ...inputStyle, resize: 'vertical' }} />
      case 'select':
        return (
          <select id={id} value={(v as string) ?? ''} onChange={(e) => setField(f.key, e.target.value || null)} style={{ ...inputStyle, appearance: 'auto' }}>
            {!f.required && offersEmpty(f.key) && <option value="">—</option>}
            {f.options
              ?.filter((o) => f.key !== 'contractType' || o.value === flatProject(p)[f.key] || (SELECTABLE_CONTRACT_KEYS as readonly string[]).includes(o.value))
              .map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )
      case 'bool':
        return (
          <select id={id} value={v == null ? '' : v ? 'yes' : 'no'} onChange={(e) => setField(f.key, e.target.value === '' ? null : e.target.value === 'yes')} style={{ ...inputStyle, appearance: 'auto' }}>
            {offersEmpty(f.key) && <option value="">—</option>}
            <option value="yes">{t('admin.projectDetail.yes')}</option>
            <option value="no">{t('admin.projectDetail.no')}</option>
          </select>
        )
      case 'money':
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MoneyInput id={id} currency={currency} value={v as number | null | undefined} onChange={(amount) => setField(f.key, amount)}
              label={t(`admin.projectDetail.f_${f.key}`)} style={inputStyle}
              invalidText={t(invalidAmountKey(currency))} />
            <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--app-ink2)' }}>{currency}</span>
          </div>
        )
      case 'date':
        return <input id={id} type="date" value={v ? String(v).slice(0, 10) : ''} onChange={(e) => setField(f.key, e.target.value || null)} style={inputStyle} />
      case 'features':
        return <FeaturePicker value={(v as string[] | null) ?? []} onChange={(next) => setField(f.key, next)} t={t} compact />
      default: {
        const invalid = fieldErrors[f.key]
        return (
          <>
            <input id={id} type={f.kind === 'url' ? 'url' : f.kind === 'email' ? 'email' : 'text'} value={(v as string) ?? ''} maxLength={maxLengthOf(f.key)} onChange={(e) => setField(f.key, e.target.value)} style={inputStyle}
              aria-invalid={invalid ? true : undefined} aria-describedby={invalid ? `${id}-error` : undefined} />
            {invalid && <div id={`${id}-error`} className="mt-1 text-[12.5px] text-red-600">{invalid}</div>}
          </>
        )
      }
    }
  }

  const idx = stageIndex(stageFromStep(p.step))
  const outstanding = p.price != null ? Math.max(p.price - ownPaid(p), 0) : null
  const priceConfirmed = priceStateOf(p) === 'CONFIRMED'
  const canEstimate = !locked && !cancelled && canSetPrice(p)
  const continuous = isContinuous(p)
  /** The model may only be changed during requirement analysis (US-137). */
  const modelFixed = p.step !== 'REQUIREMENT_ANALYSIS'
  // Where the admin has something to do at this step.
  const actionTab = canEstimate || defaultTabFor(p.step) === 'contract' ? defaultTabFor(p.step) : null

  return (
    <div className="rsp-page">
      <button onClick={() => navigate('/admin/projects')} style={{ ...smallBtn, marginBottom: 16 }}>{t('admin.projectDetail.back')}</button>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginBottom: 20 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 className="orivo-display" style={{ margin: 0, fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--app-ink)' }}>{p.name}</h1>
            <StageBadge stage={idx} status={p.status} size="sm" t={t} />
            {p.status === 'ACTIVE' && <span style={{ padding: '3px 9px', borderRadius: 6, background: 'var(--ink-100)', fontSize: 12, fontWeight: 600, color: 'var(--app-ink2)' }}>{t(`admin.projectDetail.statuses.${p.status}`)}</span>}
          </div>
          <div style={{ fontSize: 13, color: 'var(--app-ink2)', marginTop: 6 }}>
            {p.code} · {p.customerName} · {t(`country.${p.country ?? 'VIETNAM'}`)} · {t('admin.projectDetail.createdOn', { date: fullDate(p.createdAt) })}
          </div>
        </div>
      </div>

      {message && (
        <div style={{ marginBottom: 16, padding: '10px 14px', borderRadius: 8, fontSize: 13, whiteSpace: 'pre-line', background: message.ok ? 'rgba(16,185,129,.08)' : 'rgba(239,68,68,.08)', border: `1px solid ${message.ok ? 'rgba(16,185,129,.25)' : 'rgba(239,68,68,.2)'}`, color: message.ok ? '#047857' : '#DC2626' }}>
          {message.text}
        </div>
      )}

      {paused && <AdminPausedNote info={p.statusInfo} t={t} />}
      {cancelled && <AdminCancelledNote info={p.statusInfo} t={t} continuous={isContinuous(p)} />}

      <Card pad={24} style={{ marginBottom: 18 }}>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div style={labelStyle}>{t('dash.currentStage')}</div>
            <div className="text-lg font-bold text-(--app-ink)">
              {continuous && p.status === 'ACTIVE'
                ? continuousStateText(p, t)
                : p.status === 'ACTIVE' || paused ? t(`stage.${STAGES[idx].key}`) : t(`projectStatus.${p.status}`)}
            </div>
            {!continuous && (
              <div className="mt-1 text-[13px] text-(--app-ink2)">
                {t('admin.projectDetail.f_progress')}: {p.progress}%
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {p.status === 'ACTIVE' && actionTab && actionTab !== tab && (
              <button type="button" style={smallBtn} onClick={() => select(actionTab)}>
                {t('projectTabs.open', { tab: t(`projectTabs.${actionTab}`) })}
              </button>
            )}
            {(p.status === 'ACTIVE' || paused) && canAdvanceProject(p) && (
              <button disabled={busy || paused} style={{ ...smallBtn, opacity: busy || paused ? 0.6 : 1 }} onClick={advanceStage}>
                {t('admin.projects.advanceStage')} →
              </button>
            )}
            <AdminLifecycleActions project={p} t={t} busy={busy}
              onRun={(action) => runAction(action, undefined, (err) => lifecycleErrorText(err, t), true)} />
            <AdminPauseActions project={p} t={t} busy={busy || saving}
              onDone={() => { setEditing(false); setMessage(null); refreshAll() }}
              onError={(err) => { setMessage({ ok: false, text: lifecycleErrorText(err, t) }); refreshAll() }} />
            <AdminCancelAction project={p} t={t} busy={busy || saving}
              onDone={() => { setEditing(false); setMessage(null); refreshAll() }}
              onError={(err) => { setMessage({ ok: false, text: lifecycleErrorText(err, t) }); refreshAll() }} />
          </div>
        </div>
        <StagePipeline stage={idx} status={p.status} t={t} noHandover={continuous} />
      </Card>

      <ProjectDetailTabs
        active={tab}
        onSelect={select}
        t={t}
        hidden={hiddenTabsFor(continuous)}
        panels={{
          info: (
            <>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginBottom: 16 }}>
          {editing ? (
            <>
              <Button kind="secondary" size="sm" onClick={() => { setEditing(false); setMessage(null) }} disabled={saving}>{t('admin.projects.cancel')}</Button>
              <Button size="sm" onClick={handleSave} disabled={saving}>{saving ? t('admin.projectDetail.saving') : t('admin.projectDetail.save')}</Button>
            </>
          ) : (
            <Button size="sm" disabled={frozen} onClick={() => { setDraft(pickDraft(p, keys)); setEditing(true); setMessage(null); setPositionError(''); setFieldErrors({}) }}>{t('admin.projectDetail.edit')}</Button>
          )}
        </div>

      {locked && (
        <div role="note" className="mb-4 rounded-lg border border-(--app-border) bg-(--app-surface) px-3.5 py-2.5 text-[13px] text-(--app-ink2)">
          {t('contractLock.notice')}
        </div>
      )}

      <div className="rsp-grid-feat" style={{ gap: 20, alignItems: 'start' }}>
        {/* Fields */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          {sections.map((s) => (
            <SectionCard key={s.titleKey} title={t(`admin.projectDetail.${s.titleKey}`)}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px 20px' }}>
                {s.fields.filter((f) => !isHidden(f.key)).map((f) => {
                  const inEdit = editing && !f.readOnly && !isLocked(f.key) && !(f.key === 'contractType' && modelFixed)
                  // The feature picker is a group of controls, so it has no single input to label.
                  const Label = inEdit && f.kind !== 'features' ? 'label' : 'div'
                  return (
                    <div key={f.key} style={{ gridColumn: f.wide ? '1 / -1' : undefined, minWidth: 0 }}>
                      <Label htmlFor={Label === 'label' ? `field-${f.key}` : undefined} style={{ ...labelStyle, display: 'block' }}>{t(`admin.projectDetail.f_${f.key}`)}{inEdit && isRequired(f) ? ' *' : ''}</Label>
                      <div style={{ fontSize: 14, color: 'var(--app-ink)', lineHeight: 1.5 }}>{inEdit ? renderInput(f) : renderValue(f)}</div>
                    </div>
                  )
                })}
              </div>
            </SectionCard>
          ))}
          <ProjectSpecList key={`features-${p.id}`} kind="featureSpecs" projectId={p.id} entries={p.featureSpecs} t={t} editable={!locked && !frozen} onSaved={refreshAll} />
          <ProjectSpecList key={`nonFunctional-${p.id}`} kind="nonFunctional" projectId={p.id} entries={p.nonFunctional} t={t} editable={!locked && !frozen} onSaved={refreshAll} />
        </div>

        {/* Side: management, money, files, audit */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          <SectionCard title={t('admin.projectDetail.sec_manage')}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <div style={labelStyle}>{t('admin.projectDetail.f_lead')}</div>
                <div style={{ fontSize: 14, color: 'var(--app-ink)', marginBottom: 8 }}>{p.leadName ?? empty}</div>
                {!cancelled && <div style={{ display: 'flex', gap: 6 }}>
                  <input value={leadValue} onChange={(e) => setLeadValue(e.target.value)} placeholder={t('admin.projects.assignLeadPlaceholder')} style={inputStyle} />
                  <button disabled={busy || !leadValue.trim()} style={{ ...primaryBtn, opacity: busy || !leadValue.trim() ? 0.6 : 1, whiteSpace: 'nowrap' }}
                    onClick={() => runAction(() => adminApi.assignLead(p.id, leadValue.trim()), () => setLeadValue(''), (err) => leadErrorMessage(err, t))}>
                    {t('admin.projects.assignLead')}
                  </button>
                </div>}
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                  <div style={{ ...labelStyle, marginBottom: 0 }}>{t(continuous ? 'continuous.rateLabel' : 'admin.projectDetail.f_price')}</div>
                  <span style={{ padding: '2px 8px', borderRadius: 6, background: 'var(--ink-100)', fontSize: 11.5, fontWeight: 600, color: 'var(--app-ink2)' }}>{projectStepLabel(p, t)}</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '4px 12px', fontSize: 13.5, fontVariantNumeric: 'tabular-nums', marginBottom: canEstimate ? 12 : 0 }}>
                  {p.price != null && (
                    <>
                      <span style={{ color: 'var(--app-ink2)' }}>{t('admin.projectDetail.f_price')}</span><span style={{ textAlign: 'right', fontWeight: 600 }}>{formatMoney(p.price, currency)}</span>
                    </>
                  )}
                  {continuous ? (
                    <>
                      <span style={{ color: 'var(--app-ink2)' }}>{t('continuous.rateLabel')}</span><span data-testid="point-rate" style={{ textAlign: 'right', fontWeight: 600 }}>{rateText(p.pointRate, currency, t)}</span>
                      {!p.billing && ownPaid(p) > 0 && (
                        <>
                          <span style={{ color: 'var(--app-ink2)' }}>{t('admin.projectDetail.f_paid')}</span><span style={{ textAlign: 'right' }}>{formatMoney(ownPaid(p), currency)}</span>
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      <span style={{ color: 'var(--app-ink2)' }}>{t('contractLock.days')}</span><span data-testid="development-days" style={{ textAlign: 'right' }}>{p.developmentDays ?? empty}</span>
                    </>
                  )}
                  {p.price != null && priceConfirmed && (
                    <>
                      <span style={{ color: 'var(--app-ink2)' }}>{t('admin.projectDetail.f_paid')}</span><span style={{ textAlign: 'right' }}>{formatMoney(ownPaid(p), currency)}</span>
                      {!cancelled && (
                        <>
                          <span style={{ color: 'var(--app-ink2)' }}>{t('admin.projectDetail.f_outstanding')}</span><span style={{ textAlign: 'right' }}>{formatMoney(outstanding ?? 0, currency)}</span>
                        </>
                      )}
                    </>
                  )}
                  {!!p.crPaid && (
                    <>
                      <span className="text-(--app-ink2)">{t('cr.paidTotal')}</span><span className="text-right">{formatMoney(p.crPaid, currency)}</span>
                    </>
                  )}
                </div>
                {canEstimate && (
                  <fieldset disabled={paused} className="m-0 min-w-0 border-0 p-0">
                    {continuous ? (
                      <PointRateForm key={p.id} currency={currency} pointRate={p.pointRate} defaultPointRate={p.defaultPointRate} busy={busy} t={t}
                        onSubmit={(rate, reset) => runAction(() => adminApi.setPointRate(p.id, rate), reset)} />
                    ) : (
                      <PriceForm key={p.id} currency={currency} price={p.price} developmentDays={p.developmentDays} busy={busy} t={t}
                        onSubmit={(price, days, reset) => runAction(() => adminApi.setPrice(p.id, price, days), reset)} />
                    )}
                    <div style={{ fontSize: 12, color: 'var(--app-ink3)', marginTop: 6 }}>{t(continuous ? 'continuous.admin.note' : 'admin.projectDetail.priceNote')}</div>
                  </fieldset>
                )}
              </div>
            </div>
          </SectionCard>

          <SectionCard title={t('invoicePaid.projectTitle')}>
            {continuous && p.billing && (
              <div className="mb-3">
                <BillingSummary billing={p.billing} currency={currency} t={t} />
              </div>
            )}
            {continuous && p.status === 'ACTIVE' && p.step === 'BUILD' && p.pointRate != null && (
              <div className="mb-3">
                <PeriodInvoiceButton key={p.id} projectId={p.id} pointRate={p.pointRate} currency={currency} onCreated={refreshAll} t={t} />
              </div>
            )}
            <ProjectInvoices key={p.id} projectCode={p.code} version={`${p.step}|${p.paid}|${p.crPaid ?? 0}|${p.projectBalance?.issued ?? false}|${p.status}|${p.billing?.invoiceCount ?? 0}|${p.billing?.billedAmount ?? 0}`} onPaid={refreshAll} t={t} />
          </SectionCard>

          <SectionCard title={t('admin.projectDetail.sec_files')}>
            {!p.references?.length ? (
              <div style={{ fontSize: 13, color: 'var(--app-ink3)' }}>{t('admin.projectDetail.noFiles')}</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {p.references.map((ref) => (
                  <div key={ref.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', border: '1px solid var(--app-border)', borderRadius: 8 }}>
                    <span style={{ flex: 1, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--app-ink)' }}>{ref.name}</span>
                    {ref.fileSize && <span style={{ fontSize: 12, color: 'var(--app-ink3)' }}>{ref.fileSize}</span>}
                    <button onClick={() => openReference(ref.id)} disabled={opening === ref.id} style={smallBtn}>
                      {opening === ref.id ? '…' : t('admin.projectDetail.open')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title={t('admin.projectDetail.sec_audit')}>
            {!activity?.length ? (
              <div style={{ fontSize: 13, color: 'var(--app-ink3)' }}>{t('admin.projectDetail.noActivity')}</div>
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {activity.map((a, i) => (
                    <div key={a.id} style={{ padding: '10px 0', borderTop: i ? '1px solid var(--app-border)' : 'none' }}>
                      <div className="wrap-anywhere" style={{ fontSize: 13, color: 'var(--app-ink)', lineHeight: 1.45 }}>
                        <strong style={{ fontWeight: 600 }}>{a.actorName}</strong> {activityText(a.action, t)}
                      </div>
                      <ActivityChanges changes={a.changes} currency={currency} t={t} />
                      <div title={parseServerDate(a.createdAt).toLocaleString()} style={{ fontSize: 11.5, color: 'var(--app-ink3)', marginTop: 2 }}>{relativeTime(a.createdAt, t)}</div>
                    </div>
                  ))}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--app-ink3)', marginTop: 8 }}>{t('admin.projectDetail.auditNote')}</div>
              </>
            )}
          </SectionCard>
        </div>
      </div>
            </>
          ),
          contract: (
            <ContractDocumentsPanel project={p} isOwner={false} t={t} onChanged={refreshAll}>
              <VerifyIdentityBlock key={`identity-${p.id}`} project={p} t={t} onUpdated={refreshAll} />
              <OrivoSignPanel key={`orivo-${p.id}`} project={p} t={t} onUpdated={refreshAll} />
              <GenerateContractAction key={`generate-${p.id}`} project={p} t={t}
                onSettled={() => { refreshAll(); select('contract') }} />
            </ContractDocumentsPanel>
          ),
          progress: <AdminProgressUpload key={p.id} project={p} t={t} onUploaded={refetchActivity} />,
          'change-requests': <ChangeRequestsPanel project={p} area="admin" crId={openCrId} t={t} onInvoicePaid={refreshAll} />,
        }}
      />
    </div>
  )
}

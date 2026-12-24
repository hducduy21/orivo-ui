import { useState, useRef, useEffect } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { useIsCompact } from '../../hooks/useIsCompact'
import { useShellBack } from '../shell/mobile/shellTitle'
import { Ico } from '../../components/shared'
import { Button, Card, Dialog, Pill, Stepper } from '../../components/ui'
import { FeaturePicker } from '../../components/FeaturePicker'
import { projectsApi } from '../../api/projects'
import type { ProjectType, ProjectTimeline } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { BUDGET_MAX, cleanFeatures, isBudgetOutOfRange, localizeProjectFieldErrors, maxLengthOf, projectFieldErrors, stepOfField } from '../../data/projectLimits'
import { isEntityPositionTooLong } from '../../data/entityPosition'
import { isValidPhone } from '../../data/utils'
import { PROJECT_CURRENCIES, formatMoneyInput, invalidAmountKey, parseMoneyInput, switchInputCurrency, type ProjectCurrency } from '../../data/money'
import { currencyForCountry } from '../../data/country'
import { COUNTRY_NOT_CONFIRMED, useRequireCountry } from '../../auth/countryGateContext'
import { useUserProfile } from '../../auth/UserProfileContext'
import { getSession } from '../../auth/session'
import { currencyErrorText } from '../../data/currencyErrors'
import { ENTITY_TYPE_KEYS, TIMELINE_KEYS, SELECTABLE_CONTRACT_KEYS, type EntityTypeKey, type TimelineKey } from '../../data/projectOptions'
import { errorCodeOf, isValidAccountPhone, isValidEmail } from '../../data/authRules'
import { SELECTABLE_PROJECT_TYPES } from '../../data/projectTypes'

type Step = 0 | 1 | 2 | 3

const TYPE_ICONS: Record<ProjectType, React.ReactNode> = {
  WEBSITE: <Ico.cloud />,
  TOOLS: <Ico.wrench />,
  BOT: <Ico.msg />,
  SHEET_APP: <Ico.doc />,
  MOBILE_APP: <Ico.bolt />,
  BUSINESS_SITE: <Ico.bag />,
  OTHER: <Ico.spark />,
}

const TYPE_I18N_KEY: Record<ProjectType, string> = {
  WEBSITE: 'website', TOOLS: 'tools', BOT: 'bot',
  SHEET_APP: 'sheet_app', MOBILE_APP: 'mobile_app', BUSINESS_SITE: 'business_site', OTHER: 'other',
}


const PHONE_PREFIXES = [
  { code: '+84', label: '🇻🇳 +84' },
  { code: '+1',  label: '🇺🇸 +1'  },
  { code: '+65', label: '🇸🇬 +65' },
  { code: '+44', label: '🇬🇧 +44' },
  { code: '+61', label: '🇦🇺 +61' },
  { code: '+81', label: '🇯🇵 +81' },
  { code: '+82', label: '🇰🇷 +82' },
  { code: '+66', label: '🇹🇭 +66' },
  { code: '+86', label: '🇨🇳 +86' },
  { code: '+33', label: '🇫🇷 +33' },
  { code: '+49', label: '🇩🇪 +49' },
]

export function ScreenNewProject({ t }: { t: TFn }) {
  const navigate = useNavigate()
  const requireCountry = useRequireCountry()
  const [step, setStep] = useState<Step>(0)
  const [stepError, setStepError] = useState('')
  const [confirmLeave, setConfirmLeave] = useState(false)

  // Step 0 — entity
  const [entityType, setEntityType] = useState<EntityTypeKey | ''>('')
  const [entityName, setEntityName] = useState('')
  const [entityAddress, setEntityAddress] = useState('')
  // US-129: the country default until the customer picks a prefix.
  const [prefixChoice, setPhonePrefix] = useState<string | null>(null)
  const [entityPhone, setEntityPhone] = useState('')
  const [entityEmail, setEntityEmail] = useState('')
  const [entityTaxId, setEntityTaxId] = useState('')
  const [entityTimezone, setEntityTimezone] = useState('')
  const [entityUserPosition, setEntityUserPosition] = useState('')

  // Step 1 — general info
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [timeline, setTimeline] = useState<TimelineKey | ''>('')
  const [type, setType] = useState<ProjectType | ''>('')
  const [budget, setBudget] = useState('')
  // US-127: the country default until the customer picks a currency.
  const [currencyChoice, setCurrency] = useState<ProjectCurrency | null>(null)
  const { profile } = useUserProfile()
  const country = profile?.country ?? getSession()?.country
  const currency = currencyChoice ?? currencyForCountry(country)
  const global = country === 'GLOBAL'
  const phonePrefix = prefixChoice ?? (global ? '+1' : '+84')
  const [showDetails, setShowDetails] = useState(false)

  // Step 2 — detailed (skippable)
  const [currentWebsiteUrl, setCurrentWebsiteUrl] = useState('')
  const [styleDescription, setStyleDescription] = useState('')
  const [styleReferenceUrl, setStyleReferenceUrl] = useState('')
  const [features, setFeatures] = useState<string[]>([])
  const [expectedUsers, setExpectedUsers] = useState('')
  const [refFiles, setRefFiles] = useState<File[]>([])
  const [fileError, setFileError] = useState('')
  const [dragging, setDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Step 3 — collab
  const [contractType, setContractType] = useState<(typeof SELECTABLE_CONTRACT_KEYS)[number]>('FIXED_PRICE')
  const [nda, setNda] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  /** Localized server `fieldErrors` by field key, shown under their input (BUG-062). */
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const compact = useIsCompact()
  const rootRef = useRef<HTMLDivElement>(null)
  /** Phones: a field to reveal once its step has rendered (server errors). */
  const [reveal, setReveal] = useState<{ field: string } | null>(null)

  const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'application/pdf']
  const MAX_FILE_SIZE = 20 * 1024 * 1024
  const MAX_FILES = 6

  function addFiles(incoming: FileList | null) {
    if (!incoming) return
    setFileError('')
    const next = [...refFiles]
    for (const file of Array.from(incoming)) {
      if (next.length >= MAX_FILES) { setFileError(t('newp_extra.fileMaxError', { n: MAX_FILES })); break }
      if (file.size === 0) { setFileError(t('newp_extra.fileEmptyError')); continue }
      if (!ALLOWED_TYPES.includes(file.type)) { setFileError(t('newp_extra.fileTypeError')); continue }
      if (file.size > MAX_FILE_SIZE) { setFileError(t('newp_extra.fileSizeError')); continue }
      if (!next.find((f) => f.name === file.name && f.size === file.size)) next.push(file)
    }
    setRefFiles(next)
  }

  function removeFile(idx: number) {
    setRefFiles((prev) => prev.filter((_, i) => i !== idx))
  }

  function formatSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  /** GLOBAL numbers only have to satisfy the server rule; no Vietnamese length check (US-129). */
  function badPhone() {
    if (!entityPhone.trim()) return false
    return global ? !isValidAccountPhone(`${phonePrefix}${entityPhone.trim()}`) : !isValidPhone(entityPhone)
  }
  const phoneError = () => t(global ? 'common.invalidPhoneGlobal' : 'common.invalidPhone')

  function validateStep(s: Step): string {
    if (s === 0) {
      if (!entityType) return t('newp_extra.errorEntityType')
      if (!entityName.trim()) return t('newp_extra.errorEntityName')
      if (entityType !== 'individual' && !entityAddress.trim()) return t('newp_extra.errorEntityAddress')
      if (badPhone()) return phoneError()
      if (entityType !== 'individual' && isEntityPositionTooLong(entityUserPosition)) return t('newp_extra.entityPositionTooLong')
    }
    if (s === 1) {
      if (!name.trim()) return t('newp_extra.errorRequired')
      if (!desc.trim()) return t('newp_extra.errorRequired')
      if (!timeline) return t('newp_extra.errorTimeline')
      if (!type) return t('newp_extra.errorProductType')
    }
    return ''
  }

  /**
   * Client checks per field (required and format), shown under the field like the server
   * `fieldErrors` and marked `aria-invalid` (BUG-125). Keys follow the DOM order of the step so the
   * first one gets the focus. `entityUserPosition` has its own inline error and is not listed here.
   */
  function invalidFields(s: Step): Record<string, string> {
    const out: Record<string, string> = {}
    if (s === 0) {
      if (!entityType) out.entityType = t('projectErrors.field.entityType')
      else {
        if (!entityName.trim()) out.entityName = t('projectErrors.field.entityName')
        if (entityType !== 'individual' && !entityAddress.trim()) out.entityAddress = t('newp_extra.errorEntityAddress')
        if (badPhone()) out.entityPhone = phoneError()
        if (entityEmail && !isValidEmail(entityEmail)) out.entityEmail = t('projectErrors.field.entityEmail')
      }
    }
    if (s === 1) {
      if (!name.trim()) out.name = t('projectErrors.field.name')
      if (!desc.trim()) out.description = t('projectErrors.field.description')
      if (!timeline) out.timeline = t('projectErrors.field.timeline')
      if (!type) out.type = t('projectErrors.field.type')
      const amount = parseMoneyInput(budget, currency)
      if (Number.isNaN(amount)) out.budget = t(invalidAmountKey(currency))
      // BUG-124: the server limit (openapi: max 9,999,999,999.99) is checked here, not at submit.
      else if (isBudgetOutOfRange(amount))
        out.budget = t('newp_extra.budgetOutOfRange', { max: BUDGET_MAX.toLocaleString('en-US') })
    }
    return out
  }

  /** Focus target of a field: its input, the position input, or the first option of a card group. */
  function focusField(field: string) {
    const el =
      document.getElementById(`newp-${field}`) ??
      (field === 'entityUserPosition' ? document.getElementById('entity-position') : null) ??
      document.querySelector<HTMLElement>(`[aria-labelledby="newp-label-${field}"] button`)
    // Phones: centre the field so its message is visible above the bottom navigation.
    if (compact) el?.scrollIntoView?.({ block: 'center' })
    el?.focus(compact ? { preventScroll: true } : undefined)
  }

  /** The page scroller is the window on desktop and the shell's `main` on phones. */
  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    rootRef.current?.closest('main')?.scrollTo?.({ top: 0 })
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per reveal request
  useEffect(() => { if (reveal) focusField(reveal.field) }, [reveal])

  function goNext() {
    const invalid = invalidFields(step)
    const keys = Object.keys(invalid)
    const positionBad = step === 0 && !!entityType && entityType !== 'individual' && isEntityPositionTooLong(entityUserPosition)
    if (keys.length > 0) setServerErrors((prev) => ({ ...prev, ...invalid }))
    const err = validateStep(step) || (keys.length > 0 ? t('projectErrors.summary') : '')
    if (err) {
      setStepError(err)
      // BUG-125: focus the first invalid field in DOM order (the position input sits after the name).
      const order = keys.filter((k) => k !== 'entityType' && k !== 'entityName')
      const first = keys.includes('entityType')
        ? 'entityType'
        : keys.includes('entityName')
          ? 'entityName'
          : positionBad
            ? 'entityUserPosition'
            : order[0]
      if (first) focusField(first)
      return
    }
    setStepError('')
    setStep((s) => (s + 1) as Step)
    scrollToTop()
  }

  function goBack() {
    setStepError('')
    if (step === 0) navigate('/app/projects')
    else {
      setStep((s) => (s - 1) as Step)
      scrollToTop()
    }
  }

  async function handleSubmit() {
    if (submitting) return
    const err = validateStep(3)
    if (err) {
      setStepError(err)
      if (compact) {
        setServerErrors((prev) => ({ ...prev, contractType: err }))
        setReveal({ field: 'contractType' })
      }
      return
    }
    const budgetError = invalidFields(1).budget
    if (budgetError) {
      // Safety net: step 2 normally blocks this; go back to the budget field.
      setServerErrors((prev) => ({ ...prev, budget: budgetError }))
      setStepError(t('projectErrors.summary'))
      setStep(1)
      if (compact) setReveal({ field: 'budget' })
      return
    }
    if (!name || !desc || !type) { setError(t('newp_extra.errorMissingRequired')); return }
    setSubmitting(true)
    setError('')
    try {
      const parsedBudget = parseMoneyInput(budget, currency)
      const create = (budgetCurrency: ProjectCurrency) => projectsApi.create(
        {
          name,
          type: type as ProjectType,
          description: desc,
          ...(parsedBudget ? { budget: parsedBudget } : {}),
          budgetCurrency,
          ...(currentWebsiteUrl ? { currentWebsiteUrl } : {}),
          ...(cleanFeatures(features).length > 0 ? { features: cleanFeatures(features) } : {}),
          entityType,
          entityName,
          ...(entityAddress ? { entityAddress } : {}),
          entityPhone: entityPhone ? `${phonePrefix}${entityPhone}` : '',
          ...(entityEmail ? { entityEmail } : {}),
          ...(entityTaxId ? { entityTaxId } : {}),
          ...(entityTimezone ? { entityTimezone } : {}),
          ...(entityType !== 'individual' && entityUserPosition.trim() ? { entityUserPosition: entityUserPosition.trim() } : {}),
          ...(timeline ? { timeline: timeline as ProjectTimeline } : {}),
          ...(styleDescription ? { styleDescription } : {}),
          ...(styleReferenceUrl ? { styleReferenceUrl } : {}),
          ...(expectedUsers ? { expectedUsers } : {}),
          contractType,
          nda,
        },
        refFiles.length > 0 ? refFiles : undefined,
      )
      let result
      try {
        result = await create(currency)
      } catch (err) {
        if (errorCodeOf(err) !== COUNTRY_NOT_CONFIRMED) throw err
        const chosen = await requireCountry()
        if (!chosen) return
        // A typed amount or a picked currency stays; otherwise the new country's default.
        result = await create(currencyChoice || budget ? currency : currencyForCountry(chosen))
      }
      if (result.success && result.data) {
        navigate(`/app/projects/${result.data.id}`)
      } else {
        setError(currencyErrorText(result.message, t) ?? result.message ?? t('newp_extra.errorFailed'))
      }
    } catch (err) {
      const fieldErrors = projectFieldErrors(err)
      const fieldKeys = Object.keys(fieldErrors)
      if (fieldKeys.length > 0) {
        // BUG-062: localized message under each field (never the raw backend text), a summary,
        // and back to the step of the first failing field.
        const localized = localizeProjectFieldErrors(fieldErrors, t)
        setServerErrors(localized)
        setStepError(t('projectErrors.summary'))
        if (Object.keys(localized).some((k) => stepOfField(k) === 2)) setShowDetails(true)
        setStep(Math.min(...fieldKeys.map(stepOfField)) as Step)
        if (compact) setReveal({ field: [...fieldKeys].sort((a, b) => stepOfField(a) - stepOfField(b))[0] })
      } else {
        const message = axios.isAxiosError<{ message?: string }>(err) ? err.response?.data?.message : undefined
        setError(currencyErrorText(message, t) ?? t('newp_extra.errorRetry'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  const shownPositionError = entityType === 'individual' ? '' : isEntityPositionTooLong(entityUserPosition) ? t('newp_extra.entityPositionTooLong') : serverErrors.entityUserPosition ?? ''

  /** Editing a field drops its server error. */
  const clearServerError = (field: string) =>
    setServerErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })

  const errId = (field: string) => `newp-err-${field}`
  /** id + aria-invalid/aria-describedby for the control of `field` (label it with `htmlFor={`newp-${field}`}`). */
  const fieldProps = (field: string) => ({
    id: `newp-${field}`,
    'aria-invalid': serverErrors[field] ? true : undefined,
    'aria-describedby': serverErrors[field] ? errId(field) : undefined,
  })
  /** aria for a group of option buttons (no single input). */
  const groupProps = (field: string) => ({
    role: 'group',
    'aria-labelledby': `newp-label-${field}`,
    'aria-describedby': serverErrors[field] ? errId(field) : undefined,
  })

  const steps = [t('newp.step1'), t('newp.step2'), t('newp.step3'), t('newp.step4')]

  const dirty =
    !!(entityType || entityName || entityAddress || entityPhone || entityEmail || entityTaxId ||
      entityTimezone || entityUserPosition || name || desc || timeline || type || budget ||
      currentWebsiteUrl || styleDescription || styleReferenceUrl || expectedUsers || contractType !== 'FIXED_PRICE') ||
    features.length > 0 || refFiles.length > 0 || nda

  function leave() {
    if (dirty) setConfirmLeave(true)
    else navigate('/app/projects')
  }
  // The top bar's back button asks before discarding, like the in-page link it replaces on phones.
  useShellBack(leave)

  const req = <span className="text-(--v2-redink)"> *</span>
  const err = (field: string) =>
    serverErrors[field] ? (
      <div id={errId(field)} className="v2-error">{serverErrors[field]}</div>
    ) : null
  const lbl = (field: string, children: React.ReactNode) => (
    <label htmlFor={`newp-${field}`} className="v2-label">{children}</label>
  )
  const clear = (field: string) => clearServerError(field)

  const optionCard = (selected: boolean) =>
    `flex min-h-[44px] flex-col items-start gap-1 rounded-xl border px-3.5 py-3 text-left transition-colors ${
      selected
        ? 'border-(--v2-blue) bg-(--v2-bluebg) ring-1 ring-(--v2-blue)'
        : 'border-(--v2-line2) bg-(--v2-surface) hover:bg-(--v2-fill)'
    }`
  const notice = 'flex gap-2.5 rounded-xl border border-(--v2-line) bg-(--v2-fill) px-4 py-3 text-[13px] leading-relaxed text-(--v2-ink2)'
  const alertBox = 'rounded-xl border border-(--v2-redink)/30 bg-(--v2-redbg) px-4 py-2.5 text-[13px] text-(--v2-redink)'
  const section = 'flex flex-col gap-6'
  const sectionTitle = 'text-[18px] font-bold tracking-tight text-(--v2-ink)'

  return (
    <div ref={rootRef} className="v2-newproject v2-page mx-auto flex w-full max-w-[760px] flex-col gap-6 px-4 py-6 sm:px-8 compact:gap-[18px]">
      <div className={compact ? 'sr-only' : 'flex flex-col gap-3'}>
        {!compact && <button type="button" onClick={leave} className="inline-flex min-h-[44px] items-center self-start text-[13px] font-semibold text-(--v2-bluetext) hover:underline">
          {t('common.backToProjects')}
        </button>}
        <h2 className="m-0 text-[28px] font-bold leading-tight tracking-tight text-(--v2-ink)">{t('newp_extra.heading')}</h2>
      </div>

      <div className="v2-steps-all">
        <Stepper steps={steps} current={step} label={t('newProject.stepperLabel')} />
      </div>

      <Card padded className="flex flex-col gap-6">
        {/* Step 0: Entity */}
        {step === 0 && (
          <div className={section}>
            <div>
              <div id="newp-label-entityType" className={sectionTitle}>{t('newp_extra.entityTypeQ')}</div>
              <div className="mb-4 mt-1 text-[13px] text-(--v2-ink2)">{t('newp_extra.entityTypeSub')}</div>
              <div {...groupProps('entityType')} className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {ENTITY_TYPE_KEYS.map((key) => (
                  <button key={key} type="button" aria-pressed={entityType === key} onClick={() => { setEntityType(key); clear('entityType') }} className={optionCard(entityType === key)}>
                    <span className="text-[13px] font-semibold text-(--v2-ink)">{t(`newp_extra.entityTypes.${key}.l`)}</span>
                    <span className="text-[12px] text-(--v2-ink2)">{t(`newp_extra.entityTypes.${key}.d`)}</span>
                  </button>
                ))}
              </div>
              {err('entityType')}
            </div>

            {entityType && (
              <div className="flex flex-col gap-4 border-t border-(--v2-line) pt-6">
                <div className={notice}>
                  <Ico.shield style={{ fontSize: 16, flexShrink: 0, marginTop: 2 }} />
                  <div>{t('newp_extra.legalBanner')}</div>
                </div>
                <div className="v2-field">
                  {lbl('entityName', <>{t('newp_extra.entityNameLabel')} ({t(`newp_extra.entityTypes.${entityType}.of`)}){req}</>)}
                  <input {...fieldProps('entityName')} className="v2-input" value={entityName} maxLength={maxLengthOf('entityName')} onChange={(e) => { setEntityName(e.target.value); clear('entityName') }} placeholder={t(`newp_extra.entityTypes.${entityType}.namePh`)} />
                  {err('entityName')}
                </div>
                {entityType !== 'individual' && (
                <div className="v2-field">
                  <label htmlFor="entity-position" className="v2-label">{t('newp_extra.entityPositionLabel')}</label>
                  <input id="entity-position" className="v2-input" value={entityUserPosition} placeholder={t('newp_extra.entityPositionPlaceholder')}
                    onChange={(e) => { setEntityUserPosition(e.target.value); clear('entityUserPosition'); setStepError('') }}
                    aria-invalid={!!shownPositionError} aria-describedby={shownPositionError ? 'entity-position-error' : undefined} />
                  {shownPositionError && <div id="entity-position-error" role="alert" className="v2-error">{shownPositionError}</div>}
                </div>
                )}
                <div className="v2-field">
                  {lbl('entityAddress', <>{t('newp_extra.entityAddressLabel')} ({t(`newp_extra.entityTypes.${entityType}.of`)}){entityType !== 'individual' && req}</>)}
                  <input {...fieldProps('entityAddress')} className="v2-input" value={entityAddress} maxLength={maxLengthOf('entityAddress')} onChange={(e) => { setEntityAddress(e.target.value); clear('entityAddress') }} placeholder={t('newp_extra.addressPh')} />
                  {err('entityAddress')}
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="v2-field">
                    {lbl('entityPhone', <>{t('newp_extra.entityPhoneLabel')}</>)}
                    <div className="flex gap-2">
                      <select value={phonePrefix} aria-label={t('projectErrors.phonePrefix')} className="v2-input v2-input-auto flex-none" style={{ maxWidth: '45%' }}
                        onChange={(e) => { setPhonePrefix(e.target.value); clear('entityPhone') }}>
                        {PHONE_PREFIXES.map((p) => (<option key={p.code} value={p.code}>{p.label}</option>))}
                      </select>
                      <input type="tel" {...fieldProps('entityPhone')} className="v2-input v2-input-grow" value={entityPhone}
                        maxLength={(maxLengthOf('entityPhone') ?? 20) - phonePrefix.length}
                        onChange={(e) => { setEntityPhone(e.target.value); clear('entityPhone') }} placeholder="901 234 567" />
                    </div>
                    {err('entityPhone')}
                  </div>
                  <div className="v2-field">
                    {lbl('entityEmail', <>{t('newp_extra.entityEmailLabel')}</>)}
                    <input type="email" {...fieldProps('entityEmail')} className="v2-input" value={entityEmail} maxLength={maxLengthOf('entityEmail')} onChange={(e) => { setEntityEmail(e.target.value); clear('entityEmail') }} placeholder={t('newp_extra.emailPh')} />
                    {err('entityEmail')}
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="v2-field">
                    {lbl('entityTaxId', <>{t('newp_extra.entityTaxLabel')}</>)}
                    <input {...fieldProps('entityTaxId')} className="v2-input" value={entityTaxId} maxLength={maxLengthOf('entityTaxId')} onChange={(e) => { setEntityTaxId(e.target.value); clear('entityTaxId') }} placeholder={t('newp_extra.taxPh')} />
                    {err('entityTaxId')}
                  </div>
                  <div className="v2-field">
                    {lbl('entityTimezone', <>{t('newp_extra.entityTimezoneLabel')} <span className="font-normal text-(--v2-ink3)">{t('newp_extra.entityTimezoneHint')}</span></>)}
                    <input {...fieldProps('entityTimezone')} className="v2-input" value={entityTimezone} maxLength={maxLengthOf('entityTimezone')} onChange={(e) => { setEntityTimezone(e.target.value); clear('entityTimezone') }} placeholder={t('newp_extra.timezonePh')} />
                    {err('entityTimezone')}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 1: General info */}
        {step === 1 && (
          <div className={section}>
            <div className={sectionTitle}>{t('newp_extra.step1Title')}</div>
            <div className="v2-field">
              {lbl('name', <>{t('newp.name_l')}{req}</>)}
              <input {...fieldProps('name')} className="v2-input" value={name} maxLength={maxLengthOf('name')} onChange={(e) => { setName(e.target.value); clear('name') }} placeholder={t('newp_extra.namePh')} />
              {err('name')}
            </div>
            <div className="v2-field">
              {lbl('description', <>{t('newp_extra.describeLabel')}{req}</>)}
              <span className="v2-hint">{t('newp_extra.descHint')}</span>
              <textarea {...fieldProps('description')} className="v2-input" value={desc} maxLength={maxLengthOf('description')} onChange={(e) => { setDesc(e.target.value); clear('description') }} placeholder={t('newp_extra.descPh')} rows={5} />
              {err('description')}
            </div>
            <div className="v2-field">
              <div id="newp-label-timeline" className="v2-label">{t('newp_extra.timelineLabel')}{req}</div>
              <div {...groupProps('timeline')} className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {TIMELINE_KEYS.map((tl) => (
                  <button key={tl} type="button" aria-pressed={timeline === tl} onClick={() => { setTimeline(tl); clear('timeline') }} className={optionCard(timeline === tl)}>
                    <span className="text-[13px] font-semibold text-(--v2-ink)">{t(`newp_extra.timelines.${tl}.l`)}</span>
                    <span className="text-[12px] text-(--v2-ink2)">{t(`newp_extra.timelines.${tl}.d`)}</span>
                  </button>
                ))}
              </div>
              {err('timeline')}
              {timeline === 'URGENT' && (
                <div className="mt-2 rounded-xl border border-(--v2-warnline) bg-(--v2-warnbg) px-3 py-2.5 text-[13px] leading-snug text-(--v2-warnink)">
                  ⚠ {t('newp_extra.timelineUrgentWarn')}
                </div>
              )}
            </div>
            <div className="v2-field">
              <div id="newp-label-type" className="v2-label">{t('newp_extra.productTypeLabel')}{req}</div>
              <div {...groupProps('type')} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SELECTABLE_PROJECT_TYPES.map((tp) => {
                  const key = TYPE_I18N_KEY[tp]
                  return (
                    <button key={tp} type="button" aria-pressed={type === tp} onClick={() => { setType(tp); clear('type') }} className={`${optionCard(type === tp)} !flex-row !items-center gap-3`}>
                      <span className={`flex-none text-[20px] ${type === tp ? 'text-(--v2-blue)' : 'text-(--v2-ink2)'}`}>{TYPE_ICONS[tp]}</span>
                      <span className="flex flex-col">
                        <span className="text-[13px] font-semibold leading-snug text-(--v2-ink)">{t(`newp.types.${key}.l`)}</span>
                        <span className="mt-0.5 text-[12px] leading-snug text-(--v2-ink2)">{t(`newp.types.${key}.d`)}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
              {err('type')}
            </div>
            <div className="v2-field">
              {lbl('budget', <>{t('newp_extra.budgetLabel')}</>)}
              <span className="v2-hint">{t('newp_extra.budgetHint')}</span>
              <div className="flex gap-2.5">
                <input type="text" inputMode="decimal" value={budget} {...fieldProps('budget')} className="v2-input v2-input-grow" aria-label={t('newp_extra.budgetLabel')}
                  onChange={(e) => { setBudget(formatMoneyInput(e.target.value, currency, budget)); clear('budget') }}
                  placeholder={currency === 'VND' ? t('newp_extra.budgetPh') : t('money.usdPlaceholder')} />
                <select value={currency} aria-label={t('money.currency')} className="v2-input v2-input-auto flex-none font-semibold"
                  aria-invalid={serverErrors.budgetCurrency ? true : undefined}
                  aria-describedby={serverErrors.budgetCurrency ? errId('budgetCurrency') : undefined}
                  onChange={(e) => {
                    clear('budgetCurrency')
                    const next = e.target.value as ProjectCurrency
                    setCurrency(next)
                    setBudget(switchInputCurrency(budget, currency, next))
                  }}>
                  {PROJECT_CURRENCIES.map((code) => <option key={code} value={code}>{code}</option>)}
                </select>
              </div>
              {err('budget')}
              {err('budgetCurrency')}
            </div>
          </div>
        )}

        {/* Step 2: Details (skippable) */}
        {step === 2 && (
          <div className={section}>
            <div className="flex flex-col gap-2.5">
              <div className={sectionTitle}>{t('newp_extra.step2Title')}</div>
              <div className={notice}>
                <Ico.spark style={{ fontSize: 15, flexShrink: 0, marginTop: 1 }} />
                <div>{t('newp_extra.step2SkipNote')}</div>
              </div>
            </div>

            <button type="button" onClick={() => setShowDetails((v) => !v)} aria-expanded={showDetails}
              className="flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-xl border border-(--v2-line2) bg-(--v2-surface) px-4 py-3 text-left text-[14px] font-semibold text-(--v2-ink) hover:bg-(--v2-fill)">
              <span>{showDetails ? t('newp_extra.detailsHide') : t('newp_extra.detailsShow')}</span>
              <span className={`text-(--v2-ink3) transition-transform ${showDetails ? 'rotate-180' : ''}`}>▾</span>
            </button>

            {showDetails && (
              <>
                <div className="v2-field">
                  {lbl('currentWebsiteUrl', <>{t('newp_extra.currentWebsiteLabel2')}</>)}
                  <input type="url" {...fieldProps('currentWebsiteUrl')} className="v2-input" value={currentWebsiteUrl} maxLength={maxLengthOf('currentWebsiteUrl')} onChange={(e) => { setCurrentWebsiteUrl(e.target.value); clear('currentWebsiteUrl') }} placeholder={t('newp_extra.currentWebsitePh')} />
                  {err('currentWebsiteUrl')}
                </div>
                <div className="flex flex-col gap-3">
                  <div className="text-[14px] font-semibold text-(--v2-ink)">{t('newp_extra.styleTitle')}</div>
                  <div className="v2-field">
                    {lbl('styleDescription', <>{t('newp_extra.styleDescLabel')}</>)}
                    <textarea {...fieldProps('styleDescription')} className="v2-input" value={styleDescription} maxLength={maxLengthOf('styleDescription')} onChange={(e) => { setStyleDescription(e.target.value); clear('styleDescription') }} placeholder={t('newp_extra.styleDescPh')} rows={3} />
                    {err('styleDescription')}
                  </div>
                  <div className="v2-field">
                    {lbl('styleReferenceUrl', <>{t('newp_extra.styleRefLabel')}</>)}
                    <input type="url" {...fieldProps('styleReferenceUrl')} className="v2-input" value={styleReferenceUrl} maxLength={maxLengthOf('styleReferenceUrl')} onChange={(e) => { setStyleReferenceUrl(e.target.value); clear('styleReferenceUrl') }} placeholder={t('newp_extra.inspirationPh')} />
                    {err('styleReferenceUrl')}
                  </div>
                </div>
                <div className="v2-field">
                  {lbl('features', <>{t('newp_extra.featuresNeeded')}</>)}
                  <FeaturePicker value={features} onChange={(next) => { setFeatures(next); clear('features') }} t={t}
                    inputId="newp-features" errorId={serverErrors.features ? errId('features') : undefined} />
                  {err('features')}
                </div>
                <div className="v2-field">
                  {lbl('expectedUsers', <>{t('newp_extra.expectedUsersLabel')}</>)}
                  <input {...fieldProps('expectedUsers')} className="v2-input" value={expectedUsers} maxLength={maxLengthOf('expectedUsers')} onChange={(e) => { setExpectedUsers(e.target.value); clear('expectedUsers') }} placeholder={t('newp_extra.expectedUsersPh')} />
                  {err('expectedUsers')}
                </div>
                <div className="v2-field">
                  <label className="v2-label">{t('newp_extra.uploadLabel')}</label>
                  <span className="v2-hint">{t('newp_extra.uploadHint')}</span>
                  <input ref={fileInputRef} type="file" multiple accept=".png,.jpg,.jpeg,.pdf" className="hidden" onChange={(e) => addFiles(e.target.files)} />
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files) }}
                    className={`cursor-pointer rounded-xl border-[1.5px] border-dashed px-5 py-6 text-center transition-colors ${dragging ? 'border-(--v2-blue) bg-(--v2-bluebg)' : 'border-(--v2-line2) bg-(--v2-surface)'}`}>
                    <Ico.upload style={{ fontSize: 22, display: 'block', margin: '0 auto 8px' }} />
                    <div className="text-[13px] text-(--v2-ink2)">
                      {t('newp_extra.dragDropText')} <span className="font-semibold text-(--v2-bluetext)">{t('newp_extra.browseText')}</span>
                    </div>
                    <div className="mt-1 text-[12px] text-(--v2-ink3)">{t('newp_extra.dropFormats')}</div>
                  </div>
                  {fileError && <div role="alert" className="v2-error">{fileError}</div>}
                  {refFiles.length > 0 && (
                    <div className="mt-2 flex flex-col gap-1.5">
                      {refFiles.map((file, idx) => (
                        <div key={idx} className="flex items-center gap-2.5 rounded-lg border border-(--v2-line) bg-(--v2-surface) px-3 py-2">
                          <Ico.doc style={{ fontSize: 16, flexShrink: 0 }} />
                          <span className="min-w-0 flex-1 truncate text-[13px] text-(--v2-ink)">{file.name}</span>
                          <span className="flex-none text-[12px] text-(--v2-ink3)">{formatSize(file.size)}</span>
                          <button type="button" aria-label={`× ${file.name}`} onClick={(e) => { e.stopPropagation(); removeFile(idx) }}
                            className="flex-none px-1 text-[18px] leading-none text-(--v2-ink3) hover:text-(--v2-ink) compact:size-11">×</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Step 3: Collaboration */}
        {step === 3 && (
          <div className={section}>
            <div className={sectionTitle}>{t('newp_extra.step3Title')}</div>
            <div className="v2-field">
              <div id="newp-label-contractType" className="v2-label">{t('newp_extra.contractTypeLabel')}{req}</div>
              <div {...groupProps('contractType')} className="flex flex-col gap-3">
                {SELECTABLE_CONTRACT_KEYS.map((ck) => {
                  const selected = contractType === ck
                  const badge = t(`newp_extra.contracts.${ck}.badge`)
                  return (
                    <button key={ck} type="button" aria-pressed={selected}
                      onClick={() => { setContractType(ck); clear('contractType') }}
                      className={`flex gap-3.5 rounded-xl border px-4 py-4 text-left transition-colors ${selected ? 'border-(--v2-blue) bg-(--v2-bluebg) ring-1 ring-(--v2-blue)' : 'border-(--v2-line2) bg-(--v2-surface) hover:bg-(--v2-fill)'}`}>
                      <span aria-hidden="true" className={`mt-0.5 flex size-[18px] flex-none items-center justify-center rounded-full border-2 ${selected ? 'border-(--v2-blue)' : 'border-(--v2-line2)'}`}>
                        {selected && <span className="size-2 rounded-full bg-(--v2-blue)" />}
                      </span>
                      <span className="flex-1">
                        <span className="mb-1 flex flex-wrap items-center gap-2">
                          <span className="text-[15px] font-bold text-(--v2-ink)">{t(`newp_extra.contracts.${ck}.l`)}</span>
                          <span className="text-[12px] text-(--v2-ink3)">— {t(`newp_extra.contracts.${ck}.sublabel`)}</span>
                          {badge && <Pill tone="blue">{badge}</Pill>}
                        </span>
                        <span className="mb-2.5 block text-[13px] leading-relaxed text-(--v2-ink2)">{t(`newp_extra.contracts.${ck}.desc`)}</span>
                        <span className="mb-2 flex flex-col gap-1 text-[13px] text-(--v2-ink2)">
                          <span className="flex items-start gap-1.5"><span className="flex-none font-bold text-(--v2-okink)">✓</span>{t(`newp_extra.contracts.${ck}.pro`)}</span>
                          <span className="flex items-start gap-1.5"><span className="flex-none font-bold text-(--v2-redink)">✕</span>{t(`newp_extra.contracts.${ck}.con`)}</span>
                        </span>
                        <span className="block text-[12px] text-(--v2-ink3)">
                          <strong>{t('newp_extra.suitableLabel')}</strong> {t(`newp_extra.contracts.${ck}.suitable`)}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
              <p className="m-0 mt-1 text-[13px] text-(--v2-ink3)">{t('continuous.modelHint')}</p>
              {err('contractType')}
            </div>

            <div className="border-t border-(--v2-line) pt-5">
              <div className="mb-1 text-[14px] font-semibold text-(--v2-ink)">{t('newp_extra.ndaTitle')}</div>
              <div className="mb-3.5 text-[13px] leading-normal text-(--v2-ink2)">{t('newp_extra.ndaDesc')}</div>
              <button type="button" onClick={() => setNda((v) => !v)}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors ${nda ? 'border-(--v2-blue) bg-(--v2-bluebg)' : 'border-(--v2-line2) bg-(--v2-surface) hover:bg-(--v2-fill)'}`}>
                <span aria-hidden="true" className={`flex size-[18px] flex-none items-center justify-center rounded border-2 ${nda ? 'border-(--v2-blue) bg-(--v2-blue) text-white' : 'border-(--v2-line2)'}`}>
                  {nda && <Ico.check style={{ fontSize: 12 }} />}
                </span>
                <span>
                  <span className="block text-[13px] font-semibold text-(--v2-ink)">{t('newp_extra.ndaCheckLabel')}</span>
                  <span className="block text-[12px] text-(--v2-ink3)">{t('newp_extra.ndaCheckDesc')}</span>
                </span>
              </button>
            </div>

            {error && <div role="alert" className={alertBox}>{error}</div>}

            <div className="text-[12px] leading-relaxed text-(--v2-ink2)">
              {t('newp_extra.terms')} {t('newp_extra.termsLink')}. {contractType === 'CONTINUOUS' ? t('continuous.terms') : t('newp_extra.termsDeposit')}
            </div>
          </div>
        )}

        {stepError && (
          <div role="alert" className={`${alertBox} whitespace-pre-line`}>{stepError}</div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--v2-line) pt-5">
          <Button variant="secondary" onClick={step === 0 ? leave : goBack}>
            {step === 0 ? t('common.cancel') : t('common.back')}
          </Button>
          <div className="flex flex-wrap gap-2.5">
            {step === 2 && (
              <Button variant="secondary" onClick={() => { setStepError(''); setStep(3); scrollToTop() }}>
                {t('newp_extra.skipStep')}
              </Button>
            )}
            {step < 3 ? (
              <Button onClick={goNext} disabled={step === 0 && !entityType}>{t('common.continue')}</Button>
            ) : (
              <Button onClick={handleSubmit} disabled={submitting}>
                <Ico.spark /> {submitting ? t('newp_extra.placingOrder') : t('newp_extra.placeOrder')}
              </Button>
            )}
          </div>
        </div>
      </Card>

      <Dialog open={confirmLeave} onClose={() => setConfirmLeave(false)} title={t('newProject.cancelTitle')} labelledBy="newp-leave-title">
        <div className="flex flex-col gap-4 p-6 compact:p-0">
          <h2 id="newp-leave-title" className="m-0 text-[18px] font-bold text-(--v2-ink)">{t('newProject.cancelTitle')}</h2>
          <p className="m-0 text-[14px] leading-relaxed text-(--v2-ink2)">{t('newProject.cancelBody')}</p>
          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setConfirmLeave(false)}>{t('newProject.stay')}</Button>
            <Button onClick={() => navigate('/app/projects')}>{t('newProject.leave')}</Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}

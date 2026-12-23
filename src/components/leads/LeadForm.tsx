import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import axios from 'axios'
import { fieldErrorsOf } from '../../data/authRules'
import type { CustomerCountry, ProjectLeadRequest, ProjectType } from '../../api/types'
import type { TFn } from '../../data/i18n'
import {
  LINK_KEYS,
  formToRequest,
  localizeLeadErrors,
  validateLeadForm,
  type LeadFormState,
  type LeadTextKey,
} from '../../data/leadForm'
import {
  PROJECT_CURRENCIES,
  formatMoneyInput,
  switchInputCurrency,
  type ProjectCurrency,
} from '../../data/money'
import { CUSTOMER_COUNTRIES, currencyForCountry } from '../../data/country'
import { maxLengthOf } from '../../data/projectLimits'
import { ENTITY_TYPE_KEYS, SELECTABLE_CONTRACT_KEYS, TIMELINE_KEYS } from '../../data/projectOptions'
import { getTypeLabel } from '../../data/utils'
import { FeaturePicker } from '../FeaturePicker'
import { Button, Card } from '../shared'
import { Field, FieldError } from './LeadFields'
import { controlProps, inputClass } from './leadControls'
import { SpecEditor } from './SpecEditor'

const TYPES: ProjectType[] = ['WEBSITE', 'TOOLS', 'BOT', 'SHEET_APP', 'MOBILE_APP', 'OTHER']
const CONTACT_MAX: Partial<Record<LeadTextKey, number>> = {
  contactName: 255,
  contactEmail: 255,
  contactPhone: 20,
  internalNotes: 5000,
}
const MULTILINE: LeadTextKey[] = ['internalNotes', 'description', 'styleDescription']

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card pad={20}>
      <section>
        <h3 className="m-0 mb-3.5 text-[15px] font-bold text-(--app-ink)">{title}</h3>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">{children}</div>
      </section>
    </Card>
  )
}

/**
 * Create/edit form of a project lead (US-101/102). `onSubmit` rejects on failure: server field
 * errors are shown on the fields, anything else as a message; the input is always kept.
 */
export function LeadForm({
  initial,
  requireDescription = false,
  focusField,
  submitLabel,
  onSubmit,
  onCancel,
  t,
}: {
  initial: LeadFormState
  requireDescription?: boolean
  /** Field to focus on open, e.g. `description`. */
  focusField?: string
  submitLabel: string
  onSubmit: (request: ProjectLeadRequest) => Promise<void>
  onCancel: () => void
  t: TFn
}) {
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const focusFirstError = useRef(false)

  useEffect(() => {
    if (focusField) document.getElementById(`lead-${focusField}`)?.focus()
  }, [focusField])

  useEffect(() => {
    if (!focusFirstError.current) return
    focusFirstError.current = false
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  })

  function set<K extends keyof LeadFormState>(key: K, value: LeadFormState[K]) {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => {
      // Spec errors are index based: any edit of the list makes them stale.
      const stale = Object.keys(e).filter(
        (k) => k === key || k.startsWith(`${key}[`) || k.startsWith(`${key}.`),
      )
      if (!stale.length) return e
      return Object.fromEntries(Object.entries(e).filter(([k]) => !stale.includes(k)))
    })
  }

  function fail(next: Record<string, string>) {
    setErrors(next)
    setMessage(t('leads.errors.summary'))
    focusFirstError.current = true
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const invalid = validateLeadForm(form, requireDescription, t)
    if (Object.keys(invalid).length) return fail(invalid)
    setSaving(true)
    setMessage('')
    setErrors({})
    try {
      await onSubmit(formToRequest(form))
    } catch (err) {
      const fieldErrors = fieldErrorsOf(err)
      if (Object.keys(fieldErrors).length) fail(localizeLeadErrors(fieldErrors, t))
      else {
        const text = axios.isAxiosError<{ message?: string }>(err)
          ? err.response?.data?.message
          : undefined
        setMessage(text || t('leads.errors.save'))
      }
    } finally {
      setSaving(false)
    }
  }

  const label = (key: string) => t(`leads.field.${key}`)

  function text(
    key: LeadTextKey,
    opts: { type?: string; required?: boolean; wide?: boolean } = {},
  ) {
    const props = {
      ...controlProps(key, errors[key]),
      className: inputClass,
      value: form[key],
      maxLength: CONTACT_MAX[key] ?? maxLengthOf(key),
      onChange: (e: { target: { value: string } }) => set(key, e.target.value),
    }
    const multiline = MULTILINE.includes(key)
    return (
      <Field
        field={key}
        label={label(key)}
        error={errors[key]}
        required={opts.required}
        wide={opts.wide || multiline}
      >
        {multiline ? (
          <textarea {...props} rows={key === 'description' ? 5 : 3} />
        ) : (
          <input {...props} type={opts.type ?? 'text'} />
        )}
      </Field>
    )
  }

  function select(
    key: 'type' | 'timeline' | 'entityType' | 'contractType',
    options: [string, string][],
    required = false,
  ) {
    return (
      <Field field={key} label={label(key)} error={errors[key]} required={required}>
        <select
          {...controlProps(key, errors[key])}
          className={inputClass}
          value={form[key]}
          onChange={(e) => set(key, e.target.value as never)}
        >
          {key !== 'contractType' && <option value="">{t('leads.none')}</option>}
          {options.map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </select>
      </Field>
    )
  }

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="flex flex-col gap-4">
      <Section title={t('leads.section.contact')}>
        {text('contactName')}
        {text('contactEmail', { type: 'email' })}
        {text('contactPhone', { type: 'tel' })}
        {text('internalNotes')}
      </Section>
      <Section title={t('leads.section.project')}>
        {text('name', { required: true })}
        {select(
          'type',
          TYPES.map((v) => [v, getTypeLabel(v, t)]),
          true,
        )}
        {text('description', { required: requireDescription })}
        {select(
          'timeline',
          TIMELINE_KEYS.map((v) => [v, t(`newp_extra.timelines.${v}.l`)]),
        )}
        <Field field="country" label={label('country')} error={errors.country}>
          <select
            {...controlProps('country', errors.country)}
            className={inputClass}
            value={form.country}
            onChange={(e) => {
              const country = e.target.value as CustomerCountry
              set('country', country)
              setForm((f) => {
                if (f.currencyTouched) return f
                const next = currencyForCountry(country)
                return {
                  ...f,
                  budgetCurrency: next,
                  budget: switchInputCurrency(f.budget, f.budgetCurrency, next),
                }
              })
            }}
          >
            {CUSTOMER_COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {t(`country.${c}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field field="budget" label={label('budget')} error={errors.budget}>
          <div className="flex gap-2">
            <input
              {...controlProps('budget', errors.budget)}
              className={inputClass}
              inputMode="decimal"
              value={form.budget}
              onChange={(e) =>
                set('budget', formatMoneyInput(e.target.value, form.budgetCurrency, form.budget))
              }
            />
            <select
              aria-label={label('currency')}
              className={`${inputClass} w-auto!`}
              value={form.budgetCurrency}
              onChange={(e) => {
                const next = e.target.value as ProjectCurrency
                setForm((f) => ({
                  ...f,
                  budgetCurrency: next,
                  currencyTouched: true,
                  budget: switchInputCurrency(f.budget, f.budgetCurrency, next),
                }))
              }}
            >
              {PROJECT_CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </Field>
      </Section>
      <Section title={t('leads.section.details')}>
        {text('currentWebsiteUrl', { type: 'url' })}
        {text('styleReferenceUrl', { type: 'url' })}
        {text('styleDescription')}
        {text('expectedUsers', { wide: true })}
      </Section>
      <Section title={t('leads.section.features')}>
        <div className="min-w-0 sm:col-span-2">
          <label
            htmlFor="lead-features"
            className="mb-1 block text-[12px] font-semibold text-(--app-ink2)"
          >
            {label('features')}
          </label>
          <FeaturePicker
            value={form.features}
            onChange={(next) => set('features', next)}
            t={t}
            compact
            inputId="lead-features"
            errorId={errors.features ? 'lead-features-error' : undefined}
          />
          <FieldError field="features" error={errors.features} />
        </div>
        {(['featureSpecs', 'nonFunctional'] as const).map((kind) => (
          <div key={kind} className="min-w-0 sm:col-span-2">
            <SpecEditor
              kind={kind}
              value={form[kind]}
              onChange={(next) => set(kind, next)}
              errors={errors}
              t={t}
            />
          </div>
        ))}
      </Section>
      <Section title={t('leads.section.entity')}>
        {select(
          'entityType',
          ENTITY_TYPE_KEYS.map((v) => [v, t(`newp_extra.entityTypes.${v}.l`)]),
        )}
        {text('entityName')}
        {form.entityType !== 'individual' && text('entityUserPosition')}
        {text('entityPhone', { type: 'tel' })}
        {text('entityEmail', { type: 'email' })}
        {text('entityAddress', { required: !!form.entityType && form.entityType !== 'individual' })}
        {text('entityTaxId')}
        {text('entityTimezone')}
      </Section>
      <Section title={t('leads.section.contract')}>
        {select(
          'contractType',
          SELECTABLE_CONTRACT_KEYS.map((v) => [v, t(`newp_extra.contracts.${v}.l`)]),
        )}
        <label className="flex items-center gap-2 self-end py-2 text-[13.5px] text-(--app-ink)">
          <input
            type="checkbox"
            checked={form.nda}
            onChange={(e) => set('nda', e.target.checked)}
          />
          {label('nda')}
        </label>
        <p className="col-span-full m-0 text-[12.5px] text-(--app-ink3)">{t('continuous.modelHint')}</p>
      </Section>
      <Section title={t('leads.section.links')}>
        {LINK_KEYS.map((key) => (
          <Field key={key} field={`links.${key}`} label={label(key)} error={errors[`links.${key}`]}>
            <input
              {...controlProps(`links.${key}`, errors[`links.${key}`])}
              type="url"
              className={inputClass}
              maxLength={maxLengthOf(key)}
              value={form.links[key]}
              onChange={(e) => set('links', { ...form.links, [key]: e.target.value })}
            />
          </Field>
        ))}
      </Section>
      {message && (
        <div role="alert" className="text-[13px] text-red-600">
          {message}
        </div>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button kind="secondary" onClick={onCancel} disabled={saving}>
          {t('leads.discard')}
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? t('leads.saving') : submitLabel}
        </Button>
      </div>
    </form>
  )
}

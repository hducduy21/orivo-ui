import type {
  CustomerCountry,
  ProjectLeadDetail,
  ProjectLeadRequest,
  ProjectType,
  ProjectLinks,
} from '../api/types'
import { isValidAccountPhone, isValidEmail } from './authRules'
import { amountToInput, invalidAmountKey, parseMoneyInput, type ProjectCurrency } from './money'
import { BUDGET_MAX, cleanFeatures, isBudgetOutOfRange } from './projectLimits'
import { toDrafts, toPayload, validateSpecs, type SpecDraft } from './projectSpecs'
import type { TFn } from './i18n'

export const LINK_KEYS = [
  'designLink',
  'documentsLink',
  'repoLink',
  'meetingLink',
  'boardLink',
] as const
export type LinkKey = (typeof LINK_KEYS)[number]

const TEXT_KEYS = [
  'contactName',
  'contactEmail',
  'contactPhone',
  'internalNotes',
  'name',
  'description',
  'currentWebsiteUrl',
  'styleDescription',
  'styleReferenceUrl',
  'expectedUsers',
  'entityName',
  'entityPhone',
  'entityEmail',
  'entityAddress',
  'entityTaxId',
  'entityTimezone',
  'entityUserPosition',
] as const
export type LeadTextKey = (typeof TEXT_KEYS)[number]

export type LeadFormState = Record<LeadTextKey, string> & {
  type: ProjectType | ''
  timeline: '' | 'URGENT' | 'ORIVO_ESTIMATE' | 'LONG_TERM'
  entityType: string
  contractType: 'FIXED_PRICE' | 'CONTINUOUS'
  nda: boolean
  budget: string
  budgetCurrency: ProjectCurrency
  country: CustomerCountry
  /** A currency the admin chose (or a stored one) is never changed by the country (US-127). */
  currencyTouched: boolean
  features: string[]
  featureSpecs: SpecDraft[]
  nonFunctional: SpecDraft[]
  links: Record<LinkKey, string>
}

export function emptyLeadForm(): LeadFormState {
  return {
    ...(Object.fromEntries(TEXT_KEYS.map((k) => [k, ''])) as Record<LeadTextKey, string>),
    type: '',
    timeline: '',
    entityType: '',
    contractType: 'FIXED_PRICE',
    nda: false,
    budget: '',
    budgetCurrency: 'VND',
    country: 'VIETNAM',
    currencyTouched: false,
    features: [],
    featureSpecs: [],
    nonFunctional: [],
    links: Object.fromEntries(LINK_KEYS.map((k) => [k, ''])) as Record<LinkKey, string>,
  }
}

export function leadToForm(lead: ProjectLeadDetail): LeadFormState {
  const form = emptyLeadForm()
  for (const key of TEXT_KEYS) form[key] = lead[key] ?? ''
  form.type = lead.type
  form.timeline = lead.timeline ?? ''
  form.entityType = lead.entityType ?? ''
  form.contractType = lead.contractType === 'CONTINUOUS' ? 'CONTINUOUS' : 'FIXED_PRICE'
  form.nda = lead.nda
  form.budget = lead.budget == null ? '' : amountToInput(lead.budget)
  form.budgetCurrency = lead.budgetCurrency
  form.country = lead.country ?? 'VIETNAM'
  form.currencyTouched = true
  form.features = lead.features
  form.featureSpecs = toDrafts('featureSpecs', lead.featureSpecs)
  form.nonFunctional = toDrafts('nonFunctional', lead.nonFunctional)
  for (const key of LINK_KEYS) form.links[key] = lead.links?.[key] ?? ''
  return form
}

const orNull = (value: string) => (value.trim() ? value : null)

/** Full request: `PUT` replaces everything, so every field is sent. */
export function formToRequest(form: LeadFormState): ProjectLeadRequest {
  const budget = parseMoneyInput(form.budget, form.budgetCurrency)
  const text = Object.fromEntries(TEXT_KEYS.map((k) => [k, orNull(form[k])])) as Record<
    LeadTextKey,
    string | null
  >
  return {
    ...text,
    name: form.name.trim(),
    type: form.type as ProjectType,
    timeline: form.timeline || null,
    budget: budget === undefined || Number.isNaN(budget) ? null : budget,
    budgetCurrency: form.budgetCurrency,
    country: form.country,
    contractType: form.contractType,
    nda: form.nda,
    features: cleanFeatures(form.features),
    featureSpecs: toPayload(
      'featureSpecs',
      form.featureSpecs,
    ) as unknown as ProjectLeadRequest['featureSpecs'],
    nonFunctional: toPayload(
      'nonFunctional',
      form.nonFunctional,
    ) as unknown as ProjectLeadRequest['nonFunctional'],
    entityType: form.entityType || null,
    entityUserPosition:
      form.entityType === 'individual' ? null : orNull(form.entityUserPosition.trim()),
    links: Object.fromEntries(LINK_KEYS.map((k) => [k, orNull(form.links[k])])) as ProjectLinks,
  }
}

/** Client mirror of the API rules, keyed like the server's `fieldErrors`. */
export function validateLeadForm(
  form: LeadFormState,
  requireDescription: boolean,
  t: TFn,
): Record<string, string> {
  const out: Record<string, string> = {}
  const msg = (key: string) => t(`leads.errors.${key}`)
  const email = form.contactEmail.trim()
  const phone = form.contactPhone.trim()
  if (!email && !phone) out.contactEmail = msg('emailOrPhone')
  else if (email && !isValidEmail(email)) out.contactEmail = msg('email')
  if (phone && !isValidAccountPhone(phone)) out.contactPhone = msg('phone')
  if (!form.name.trim()) out.name = msg('name')
  if (!form.type) out.type = msg('type')
  if (requireDescription && !form.description.trim()) out.description = msg('description')
  const amount = parseMoneyInput(form.budget, form.budgetCurrency)
  if (Number.isNaN(amount)) out.budget = t(invalidAmountKey(form.budgetCurrency))
  else if (isBudgetOutOfRange(amount))
    out.budget = t('newp_extra.budgetOutOfRange', { max: BUDGET_MAX.toLocaleString('en-US') })
  if (form.entityType && form.entityType !== 'individual' && !form.entityAddress.trim())
    out.entityAddress = msg('entityAddress')
  if (form.entityPhone.trim() && !isValidAccountPhone(form.entityPhone.trim()))
    out.entityPhone = msg('phone')
  if (form.entityEmail.trim() && !isValidEmail(form.entityEmail)) out.entityEmail = msg('email')
  for (const kind of ['featureSpecs', 'nonFunctional'] as const) {
    for (const [key, e] of Object.entries(validateSpecs(kind, form[kind]))) {
      out[key] = e.code === 'required' ? t('specs.required') : t('specs.tooLong', { n: e.max })
    }
  }
  return out
}

/** Server reasons are English: show a localized message per field (spec keys keep their index). */
export function localizeLeadErrors(
  fieldErrors: Readonly<Record<string, string>>,
  t: TFn,
): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [raw, reason] of Object.entries(fieldErrors)) {
    const key = /^features\[/.test(raw) ? 'features' : raw
    let message = 'invalid'
    if (key === 'contactEmail')
      message = reason === 'email or phone is required' ? 'emailOrPhone' : 'email'
    else if (key === 'contactPhone' || key === 'entityPhone') message = 'phone'
    else if (key === 'entityEmail') message = 'email'
    else if (['name', 'type', 'description', 'entityAddress'].includes(key)) message = key
    else if (key === 'country') {
      out[key] = t('projectErrors.field.country')
      continue
    }
    out[key] = t(`leads.errors.${message}`)
  }
  return out
}

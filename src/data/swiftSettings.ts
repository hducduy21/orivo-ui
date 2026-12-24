import type { SwiftDetails } from '../api/types'
import type { TFn } from './i18n'

export type SwiftField = keyof SwiftDetails
export type SwiftForm = Record<SwiftField, string>
export type SwiftErrors = Partial<Record<SwiftField, string>>

/** Field order, limits and layout; mirrors `SwiftSettingsRequest` in openapi.yaml. */
export const SWIFT_FIELDS: {
  name: SwiftField
  max: number
  required: boolean
  multiline?: boolean
}[] = [
  { name: 'beneficiaryName', max: 255, required: true },
  { name: 'beneficiaryAddress', max: 500, required: true, multiline: true },
  { name: 'accountNumber', max: 64, required: true },
  { name: 'bankName', max: 255, required: true },
  { name: 'bankAddress', max: 500, required: true, multiline: true },
  { name: 'swiftCode', max: 11, required: true },
  { name: 'intermediaryBank', max: 500, required: false, multiline: true },
  { name: 'note', max: 1000, required: false, multiline: true },
]

const BIC = /^[A-Za-z0-9]{8}([A-Za-z0-9]{3})?$/

export function toSwiftForm(details: SwiftDetails | null | undefined): SwiftForm {
  return Object.fromEntries(
    SWIFT_FIELDS.map(({ name }) => [name, details?.[name] ?? '']),
  ) as SwiftForm
}

/** The PUT body: trimmed, BIC upper case, empty optional values as null. */
export function toSwiftRequest(form: SwiftForm): SwiftDetails {
  return {
    beneficiaryName: form.beneficiaryName.trim(),
    beneficiaryAddress: form.beneficiaryAddress.trim(),
    accountNumber: form.accountNumber.trim(),
    bankName: form.bankName.trim(),
    bankAddress: form.bankAddress.trim(),
    swiftCode: form.swiftCode.trim().toUpperCase(),
    intermediaryBank: form.intermediaryBank.trim() || null,
    note: form.note.trim() || null,
  }
}

function fieldError(name: SwiftField, value: string, t: TFn): string | undefined {
  const field = SWIFT_FIELDS.find((f) => f.name === name)!
  const text = value.trim()
  if (!text) return field.required ? t('swift.errorRequired') : undefined
  if (name === 'swiftCode') return BIC.test(text) ? undefined : t('swift.errorBic')
  return text.length > field.max ? t('swift.errorMax', { n: field.max }) : undefined
}

export function validateSwift(form: SwiftForm, t: TFn): SwiftErrors {
  const errors: SwiftErrors = {}
  for (const { name } of SWIFT_FIELDS) {
    const error = fieldError(name, form[name], t)
    if (error) errors[name] = error
  }
  return errors
}

/** Localizes the server `fieldErrors` (English reasons documented in openapi.yaml). */
export function localizeSwiftErrors(server: Record<string, string>, t: TFn): SwiftErrors {
  const errors: SwiftErrors = {}
  for (const { name, max } of SWIFT_FIELDS) {
    const reason = server[name]
    if (!reason) continue
    if (reason === 'is required') errors[name] = t('swift.errorRequired')
    else if (name === 'swiftCode') errors[name] = t('swift.errorBic')
    else if (reason.startsWith('must be at most')) errors[name] = t('swift.errorMax', { n: max })
    else errors[name] = t('swift.errorInvalid')
  }
  return errors
}

import type {
  ContractInfo,
  ContractSignerIdType,
  SignerInfoRequest,
  UserProfileResponse,
} from '../api/types'
import { isValidEmail } from './authRules'

export const SIGNER_ID_TYPES: readonly ContractSignerIdType[] = ['CCCD', 'PASSPORT', 'OTHER']
export const SIGNER_FIELDS = ['name', 'idType', 'idNumber', 'phone', 'email', 'address'] as const

export type SignerField = (typeof SIGNER_FIELDS)[number]
/** Form state; `idType` is always one of the enum values. */
export type SignerForm = SignerInfoRequest

export const SIGNER_MAX = { name: 255, email: 255, address: 500, otherId: 50 } as const

/** Error key under `contractView.error.*`. */
export type SignerError = 'required' | 'tooLong' | 'cccd' | 'passport' | 'phone' | 'email'

const ID_PATTERNS = { CCCD: /^\d{12}$/, PASSPORT: /^[A-Za-z0-9]{6,9}$/ } as const
const PHONE = /^\+?[0-9 .-]{8,20}$/

/** Saved signer information wins; otherwise name, phone and email come from the account. */
export function prefillSigner(
  profile: UserProfileResponse,
  country = profile.country,
): SignerForm {
  // US-129: a global signer usually has a passport, not a Vietnamese ID card.
  const defaultIdType: ContractSignerIdType = country === 'GLOBAL' ? 'PASSPORT' : 'CCCD'
  const saved = profile.signerInfo
  if (saved) {
    return {
      name: saved.name ?? '',
      idType: saved.idType ?? defaultIdType,
      idNumber: saved.idNumber ?? '',
      phone: saved.phone ?? '',
      email: saved.email ?? '',
      address: saved.address ?? '',
    }
  }
  return {
    name: profile.fullName ?? '',
    idType: defaultIdType,
    idNumber: '',
    phone: profile.phone ?? '',
    email: profile.email ?? '',
    address: '',
  }
}

/** The information already in this contract wins over the profile. */
export function initialSigner(
  contract: ContractInfo | null | undefined,
  profile: UserProfileResponse,
  country = profile.country,
): SignerForm {
  const signer = contract?.signer
  if (!signer) return prefillSigner(profile, country)
  return {
    name: signer.name ?? '',
    idType: signer.idType ?? (country === 'GLOBAL' ? 'PASSPORT' : 'CCCD'),
    idNumber: signer.idNumber ?? '',
    phone: signer.phone ?? '',
    email: signer.email ?? '',
    address: signer.address ?? '',
  }
}

export function trimSigner(form: SignerForm): SignerForm {
  return {
    name: form.name.trim(),
    idType: form.idType,
    idNumber: form.idNumber.trim(),
    phone: form.phone.trim(),
    email: form.email.trim(),
    address: form.address.trim(),
  }
}

/**
 * Mirrors the rules of `SignerInfoRequest`; values are checked trimmed. The email also needs a dot
 * in the domain (decisions 2026-12-13).
 */
export function validateSigner(form: SignerForm): Partial<Record<SignerField, SignerError>> {
  const v = trimSigner(form)
  const errors: Partial<Record<SignerField, SignerError>> = {}

  if (!v.name) errors.name = 'required'
  else if (v.name.length > SIGNER_MAX.name) errors.name = 'tooLong'

  if (!v.idNumber) errors.idNumber = 'required'
  else if (v.idType === 'CCCD' && !ID_PATTERNS.CCCD.test(v.idNumber)) errors.idNumber = 'cccd'
  else if (v.idType === 'PASSPORT' && !ID_PATTERNS.PASSPORT.test(v.idNumber))
    errors.idNumber = 'passport'
  else if (v.idType === 'OTHER' && v.idNumber.length > SIGNER_MAX.otherId)
    errors.idNumber = 'tooLong'

  if (!v.phone) errors.phone = 'required'
  else if (!PHONE.test(v.phone)) errors.phone = 'phone'

  if (!v.email) errors.email = 'required'
  else if (v.email.length > SIGNER_MAX.email) errors.email = 'tooLong'
  else if (!isValidEmail(v.email)) errors.email = 'email'

  if (!v.address) errors.address = 'required'
  else if (v.address.length > SIGNER_MAX.address) errors.address = 'tooLong'

  return errors
}

/**
 * Signing may proceed only when signer information was submitted for this contract and the
 * form still equals what is in it (no unsaved edits). Consumed by US-21.
 */
export function isSignerInfoReady(
  contract: ContractInfo | null | undefined,
  form: SignerForm,
): boolean {
  const signer = contract?.signer
  if (!contract?.signerInfoSubmittedAt || !signer) return false
  const current = trimSigner(form)
  return SIGNER_FIELDS.every((field) => current[field] === signer[field])
}

import { useId, useState, type ReactNode } from 'react'
import axios from 'axios'
import { projectsApi } from '../api/projects'
import type { ContractInfo, ContractSignerIdType } from '../api/types'
import type { TFn } from '../data/i18n'
import { serverFieldErrors } from '../data/projectSpecs'
import {
  SIGNER_ID_TYPES,
  SIGNER_MAX,
  isSignerInfoReady,
  trimSigner,
  validateSigner,
  type SignerField,
  type SignerForm,
} from '../data/signerInfo'
import { fieldGrid, linkButton, notice, stepLabel, stepTitle } from './sign/styles'
import { Button, Input, Select, Textarea } from './ui'

const INVALID_STEP = "This action is not allowed at the project's current step"
const NOT_ACTIVE = 'The project is not active'
const PAUSED = 'The project is paused'
/** Error responses carry only `message`, so these are matched by the exact text. */
const ERRORS: Record<string, string> = {
  [INVALID_STEP]: 'contractView.errorInvalidStep',
  [NOT_ACTIVE]: 'contractView.errorNotActive',
  [PAUSED]: 'pause.errorPaused',
  'Failed to generate the contract': 'contractView.errorGeneration',
  'The contract template (reports/contract.jrxml) is missing': 'contractView.errorGeneration',
  'Contract not found': 'contractView.notFound',
  'Invalid signer information': 'contractView.errorInvalid',
}

type Props = {
  projectId: string
  contract: ContractInfo | null | undefined
  initial: SignerForm
  /** US-129: a global signer is told what to do with a document that is not a passport. */
  global?: boolean
  /** The submitted information waits for the identity verification. */
  awaiting: boolean
  /** An admin verified the identity for the current document: it may be signed. */
  verified: boolean
  t: TFn
  onRegenerated: () => void
  /** The project moved on (wrong step / not active); the panel may be removed by the reload. */
  onStale: (message: string) => void
  /** Slot for the signing controls (US-21); `ready` is false while edits are not in the PDF. */
  children?: (ready: boolean) => ReactNode
}

/** Owner's signer information next to the contract: send, wait for verification, sign (US-116). */
export function SignerInfoPanel({
  projectId,
  contract,
  initial,
  global = false,
  awaiting,
  verified,
  t,
  onRegenerated,
  onStale,
  children,
}: Props) {
  const id = useId()
  const [form, setForm] = useState<SignerForm>(initial)
  const [touched, setTouched] = useState<Partial<Record<SignerField, boolean>>>({})
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  // Contract generation time at the last submit; equal until the reloaded project arrives.
  const [sentFrom, setSentFrom] = useState<string | null>()

  const errors = validateSigner(form)
  const valid = Object.keys(errors).length === 0
  const ready = !busy && verified && isSignerInfoReady(contract, form)
  const sent = sentFrom !== undefined && (contract?.generatedAt ?? null) === sentFrom
  const phase = editing
    ? 'form'
    : awaiting || sent
      ? 'waiting'
      : verified && contract?.signerInfoSubmittedAt
        ? 'sign'
        : 'form'
  // US-118: information sent before the verify-first order, to be confirmed once more.
  const confirmAgain = !verified && !awaiting && !!contract?.signerInfoSubmittedAt

  function stopEditing() {
    setEditing(false)
    setForm(initial)
    setTouched({})
    setServerErrors({})
    setError('')
  }

  function set(field: SignerField, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
    setTouched((prev) => ({ ...prev, [field]: true }))
    setServerErrors((prev) => {
      const next = { ...prev }
      delete next[field]
      // The ID number rule depends on the type.
      if (field === 'idType') delete next.idNumber
      return next
    })
  }

  async function regenerate() {
    if (busy || !valid) return
    setBusy(true)
    setError('')
    setServerErrors({})
    const values = trimSigner(form)
    try {
      const result = await projectsApi.regenerateContract(projectId, values)
      if (result.success) {
        setForm(values)
        setSentFrom(contract?.generatedAt ?? null)
        setEditing(false)
        onRegenerated()
      } else {
        setError(result.message || t('contractView.errorGeneration'))
      }
    } catch (err) {
      const message = axios.isAxiosError<{ message?: string }>(err)
        ? (err.response?.data?.message ?? '')
        : ''
      const text = ERRORS[message] ? t(ERRORS[message]) : message || t('common.saveFailed')
      setServerErrors(serverFieldErrors(err))
      if (message === INVALID_STEP || message === NOT_ACTIVE || message === PAUSED) onStale(text)
      else setError(text)
    } finally {
      setBusy(false)
    }
  }

  function errorOf(field: SignerField): string {
    if (serverErrors[field]) return serverErrors[field]
    const code = errors[field]
    // Missing values are only reported after editing; wrong prefilled values immediately.
    if (!code || (code === 'required' && !touched[field])) return ''
    return t(`contractView.error.${code}`)
  }

  /** Shared props of the signer inputs: label, error, and the busy lock. */
  function common(name: SignerField, hint?: string) {
    return {
      label: `${t(`contractView.field.${name}`)} *`,
      error: errorOf(name) || undefined,
      hint,
      required: true,
      disabled: busy,
    }
  }

  function textField(
    name: Exclude<SignerField, 'idType' | 'address'>,
    options: { type?: string; autoComplete: string; maxLength?: number; hint?: string },
  ) {
    const { hint, ...attrs } = options
    return (
      <Input
        {...common(name, hint)}
        {...attrs}
        value={form[name]}
        onChange={(e) => set(name, e.target.value)}
      />
    )
  }

  const summary = (
    <p className="m-0 mt-1 text-v2-ink3 wrap-anywhere">
      {t('sign.summary', {
        name: form.name,
        idType: t(`contractView.idType.${form.idType}`),
        idNumber: form.idNumber,
      })}{' '}
      <button
        type="button"
        className={`${linkButton} inline-flex min-h-11 items-center`}
        disabled={busy}
        onClick={() => setEditing(true)}
      >
        {t('sign.edit')}
      </button>
    </p>
  )

  if (phase === 'waiting')
    return (
      <div className="flex flex-col gap-3">
        <div role="status">
          <h2 className={stepTitle}>{t('step.CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION')}</h2>
          <p className="m-0 mt-1 text-v2-ink2">{t('sign.waitingBody')}</p>
        </div>
        {summary}
      </div>
    )

  if (phase === 'sign')
    return (
      <div className="flex flex-col gap-4">
        <div>
          <div className={stepLabel}>{t('sign.step', { n: 2 })}</div>
          <h2 className={stepTitle}>{t('sign.step2Title')}</h2>
          {summary}
        </div>
        {children?.(ready)}
      </div>
    )

  return (
    <form
      noValidate
      aria-labelledby={`${id}-title`}
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        void regenerate()
      }}
    >
      <div>
        <div className={stepLabel}>{t('sign.step', { n: 1 })}</div>
        <h2 id={`${id}-title`} className={stepTitle}>
          {t('contractView.panelTitle')}
        </h2>
        <p className="m-0 mt-1 text-v2-ink3">{t('sign.step1Hint')}</p>
      </div>
      {confirmAgain && (
        <div role="note" className={notice}>
          {t('sign.confirmAgain')}
        </div>
      )}
      {verified && (
        <div role="note" className={notice}>
          {t('sign.reverifyWarning')}
        </div>
      )}
      {textField('name', { autoComplete: 'name', maxLength: SIGNER_MAX.name })}
      <div className={fieldGrid}>
        <Select
          {...common('idType')}
          value={form.idType}
          onChange={(e) => set('idType', e.target.value as ContractSignerIdType)}
        >
          {SIGNER_ID_TYPES.map((type) => (
            <option key={type} value={type}>
              {t(`contractView.idType.${type}`)}
            </option>
          ))}
        </Select>
        {textField('idNumber', {
          autoComplete: 'off',
          // BUG-122: the CCCD rule hint is hidden; its validation and error message stay.
          hint:
            form.idType === 'CCCD'
              ? undefined
              : global && form.idType === 'PASSPORT'
                ? `${t('contractView.idHint.PASSPORT')} ${t('contractView.otherDocumentNote')}`
                : t(`contractView.idHint.${form.idType}`),
        })}
      </div>
      <div className={fieldGrid}>
        {textField('phone', { type: 'tel', autoComplete: 'tel' })}
        {textField('email', { type: 'email', autoComplete: 'email', maxLength: SIGNER_MAX.email })}
      </div>
      <Textarea
        {...common('address')}
        rows={3}
        autoComplete="street-address"
        maxLength={SIGNER_MAX.address}
        value={form.address}
        onChange={(e) => set('address', e.target.value)}
      />
      {error && (
        <div role="alert" className="v2-error">
          {error}
        </div>
      )}
      <Button type="submit" disabled={busy || !valid} aria-busy={busy}>
        {busy ? t('contractView.regenerating') : t('sign.sendForVerification')}
      </Button>
      {editing && (
        <button
          type="button"
          className={`${linkButton} min-h-11 self-start`}
          disabled={busy}
          onClick={stopEditing}
        >
          {t('sign.keepCurrent')}
        </button>
      )}
    </form>
  )
}

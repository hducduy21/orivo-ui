import { useId, useRef, useState } from 'react'
import type { CustomerSignRequest, SignCodeResponse } from '../api/types'
import { errorCodeOf } from '../data/authRules'
import type { TFn } from '../data/i18n'
import {
  codeErrorText,
  isDeadCode,
  requestErrorText,
  resendSeconds,
  resendTime,
  retryAfterOf,
  isCoolingDown,
  normalizeCode,
  type CodeError,
} from '../data/signCode'
import { canSign, SIGN_PLACE_MAX, toSignRequest, validatePlace } from '../data/signature'
import { Button, Checkbox, Input } from './ui'
import { SignCodeDialog } from './sign/SignCodeDialog'
import { SignaturePad } from './SignaturePad'

export type SignOutcome =
  | { ok: true }
  | { ok: false; error?: string; fieldErrors?: Record<string, string>; codeError?: CodeError }

/** The code the server holds for this document, as far as this form knows. */
type SentCode = { maskedEmail: string | null; resendAt: number; dead: boolean }

type Props = {
  /** False while the document cannot be signed yet. */
  ready: boolean
  title: string
  agreeLabel: string
  /** Says why signing is not possible yet, while `ready` is false. */
  lockedHint?: string
  /** Overrides the default "Sign" text of the confirm button (e.g. "Sign the contract"). */
  submitLabel?: string
  /** The caller already shows a heading; keep the title for assistive tech only. */
  hideTitle?: boolean
  t: TFn
  /** Emails a code for this document; rejects when it was not sent. */
  onRequestCode: () => Promise<SignCodeResponse>
  /** Return true when the refusal means the screen has moved on and is handled by the caller. */
  onRequestRefused: (err: unknown) => boolean
  /** The document behind the code may have changed: load it again. */
  onReload: () => void
  /** Sends the signature; must resolve, not reject. */
  onSubmit: (request: CustomerSignRequest) => Promise<SignOutcome>
}

/**
 * Signature, agreement and place of signing, then the emailed code (project contract and CR
 * appendix). It may be rendered inside another form, so it has none of its own and Enter must not
 * submit the outer one.
 */
export function SigningForm({
  ready,
  title,
  agreeLabel,
  lockedHint,
  submitLabel,
  hideTitle = false,
  t,
  onRequestCode,
  onRequestRefused,
  onReload,
  onSubmit,
}: Props) {
  const id = useId()
  const [signature, setSignature] = useState<string | null>(null)
  const [agreed, setAgreed] = useState(false)
  const [place, setPlace] = useState('')
  const [touched, setTouched] = useState(false)
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [signed, setSigned] = useState(false)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState<SentCode | null>(null)
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState('')
  const [notice, setNotice] = useState('')
  // Blocks a second click that arrives before the button is re-rendered as disabled.
  const pending = useRef(false)

  const disabled = !ready || busy || signed
  const placeCode = validatePlace(place)
  const placeError =
    serverErrors.signPlace ||
    (placeCode && touched ? t(`contractView.sign.placeError.${placeCode}`) : '')

  function forget(field: string) {
    setServerErrors((prev) => {
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const filled = canSign({ ready, signature, agreed, place })
  // Says why the send button is disabled; a locked form has its own hint.
  const missing = disabled
    ? []
    : [
        signature === null && 'signature',
        placeCode !== null && 'place',
        !agreed && 'agreement',
      ].filter((item) => item !== false)

  function showCodeDialog(next: SentCode, message = '') {
    setSent(next)
    setCode('')
    setCodeError('')
    setNotice(message)
    setOpen(true)
  }

  async function requestCode() {
    if (pending.current) return
    pending.current = true
    setSending(true)
    setError('')
    setCodeError('')
    setNotice('')
    try {
      const data = await onRequestCode()
      showCodeDialog(
        {
          maskedEmail: data.maskedEmail,
          resendAt: resendTime(resendSeconds(data.resendAvailableAt)),
          dead: false,
        },
        open ? t('signCode.newSent') : '',
      )
    } catch (err) {
      refused(err)
    } finally {
      pending.current = false
      setSending(false)
    }
  }

  function refused(err: unknown) {
    const reason = errorCodeOf(err)
    // Sent moments ago (e.g. before a page reload): that code can still be typed in.
    if (reason === 'SIGN_CODE_COOLDOWN') {
      const resendAt = resendTime(retryAfterOf(err))
      setSent({ maskedEmail: sent?.maskedEmail ?? null, dead: sent?.dead ?? false, resendAt })
      setNotice(t('signCode.recent'))
      setOpen(true)
      return
    }
    if (onRequestRefused(err)) {
      setOpen(false)
      setSent(null)
      return
    }
    const text = requestErrorText(err, t)
    const changed = reason === 'DOCUMENT_CHANGED' || reason === 'SIGN_CODE_VOID'
    // A failed send or a changed document also voids the code sent before.
    if (changed || reason === 'SIGN_CODE_SEND_FAILED')
      setSent((prev) => prev && { ...prev, resendAt: 0, dead: true })
    if (open) setCodeError(text)
    else setError(text)
    if (changed) onReload()
  }

  /** The form button: reopens the dialog while the sent code is fresh, else asks for a new one. */
  function start() {
    if (!filled) return
    setServerErrors({})
    if (sent && !sent.dead && isCoolingDown(sent.resendAt)) showCodeDialog(sent)
    else void requestCode()
  }

  async function sign() {
    if (pending.current || !signature || !filled) return
    pending.current = true
    setBusy(true)
    setError('')
    setCodeError('')
    setNotice('')
    setServerErrors({})
    const outcome = await onSubmit({
      ...toSignRequest(signature, agreed, place),
      otpCode: normalizeCode(code),
    })
    setBusy(false)
    if (outcome.ok) {
      // Stays locked: the document is signed even while the screen is still reloading.
      setSigned(true)
      setOpen(false)
      return
    }
    pending.current = false
    const { codeError: refusal, fieldErrors = {}, error: message } = outcome
    if (refusal) {
      setCode('')
      setCodeError(codeErrorText(refusal, t))
      if (isDeadCode(refusal)) setSent((prev) => prev && { ...prev, dead: true })
      if (refusal.code === 'SIGN_CODE_VOID') onReload()
    } else if (Object.keys(fieldErrors).length > 0) {
      setOpen(false)
      setError(message ?? '')
      setServerErrors(fieldErrors)
    } else if (message) {
      // The same code stays usable after a server failure.
      setCodeError(message)
    } else {
      setOpen(false)
      setSent(null)
    }
  }

  const fieldError = (message: string | undefined, errorId?: string) =>
    message && (
      <div id={errorId} role="alert" className="v2-error mt-1">
        {message}
      </div>
    )

  return (
    <div
      role="group"
      aria-labelledby={`${id}-title`}
      className="flex flex-col gap-[18px]"
      onKeyDown={(e) => {
        if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault()
      }}
    >
      <h2
        id={`${id}-title`}
        className={
          hideTitle ? 'sr-only' : 'm-0 text-[18px] leading-[1.3] font-bold tracking-[-0.02em]'
        }
      >
        {title}
      </h2>
      {!ready && !signed && lockedHint && (
        <p className="m-0 text-v2-sm text-v2-ink3">{lockedHint}</p>
      )}
      <div className="v2-field">
        <span className="v2-label">{t('sign.signatureLabel')}</span>
        <SignaturePad
          t={t}
          disabled={disabled}
          empty={signature === null}
          onChange={(value) => {
            setSignature(value)
            forget('signatureImage')
          }}
        />
        {fieldError(serverErrors.signatureImage)}
      </div>
      <Input
        label={`${t('contractView.sign.place')} *`}
        value={place}
        required
        maxLength={SIGN_PLACE_MAX}
        disabled={disabled}
        autoComplete="off"
        placeholder={t('sign.placePlaceholder')}
        error={placeError || undefined}
        onChange={(e) => {
          setPlace(e.target.value)
          setTouched(true)
          forget('signPlace')
        }}
      />
      <div>
        <Checkbox
          checked={agreed}
          disabled={disabled}
          label={agreeLabel}
          onChange={(e) => {
            setAgreed(e.target.checked)
            forget('agreed')
          }}
        />
        {fieldError(serverErrors.agreed)}
      </div>
      {fieldError(error)}
      {missing.length > 0 && (
        <p id={`${id}-missing`} className="m-0 text-v2-sm text-v2-ink3">
          {t('signCode.missing.intro', {
            items: missing.map((item) => t(`signCode.missing.${item}`)).join(', '),
          })}
        </p>
      )}
      <Button
        onClick={start}
        disabled={disabled || sending || !filled}
        aria-busy={sending}
        aria-describedby={missing.length > 0 ? `${id}-missing` : undefined}
        className="self-start"
      >
        {sending && !open ? t('signCode.sending') : t('signCode.send')}
      </Button>
      {open && sent && !signed && (
        <SignCodeDialog
          t={t}
          maskedEmail={sent.maskedEmail}
          resendAt={sent.resendAt}
          code={code}
          error={codeError}
          notice={notice}
          dead={sent.dead}
          ready={ready}
          busy={busy}
          sending={sending}
          confirmLabel={submitLabel ?? t('contractView.sign.submit')}
          onCode={(value) => {
            setCode(value)
            setCodeError('')
          }}
          onConfirm={() => void sign()}
          onResend={() => void requestCode()}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  )
}

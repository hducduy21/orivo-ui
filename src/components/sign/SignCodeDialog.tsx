import { useEffect, useId, useState } from 'react'
import type { TFn } from '../../data/i18n'
import { codeInputProblem } from '../../data/signCode'
import { Button, Dialog, Input } from '../ui'

type Props = {
  t: TFn
  /** Null when the code was sent before this form was opened. */
  maskedEmail: string | null
  /** Epoch ms from which a new code may be requested. */
  resendAt: number
  code: string
  error: string
  notice: string
  /** The code can no longer be used: only a new one helps. */
  dead: boolean
  ready: boolean
  busy: boolean
  sending: boolean
  confirmLabel: string
  onCode: (code: string) => void
  onConfirm: () => void
  onResend: () => void
  onClose: () => void
}

/** Emailed code step of a signature: a dialog, a bottom sheet in the phone layout. */
export function SignCodeDialog(props: Props) {
  const { t, code, dead, ready, busy, sending } = props
  const title = useId()
  const problem = codeInputProblem(code)
  const canConfirm = ready && !dead && !busy && !sending && problem === null
  const invalid =
    problem === 'digits' || problem === 'tooLong' ? t(`signCode.input.${problem}`) : ''
  const close = () => {
    if (!busy && !sending) props.onClose()
  }

  return (
    <Dialog open onClose={close} title={t('signCode.title')} labelledBy={title}>
      <div className="flex flex-col gap-4">
        <h2 id={title} className="m-0 text-[20px] leading-[1.3] font-bold tracking-[-0.02em]">
          {t('signCode.title')}
        </h2>
        <p className="m-0 text-v2-sm text-v2-ink2 wrap-anywhere">
          {props.maskedEmail
            ? t('signCode.sent', { email: props.maskedEmail })
            : t('signCode.sentUnknown')}
        </p>
        <Input
          label={t('signCode.label')}
          value={code}
          inputMode="numeric"
          autoComplete="one-time-code"
          // Not `disabled`: focus must stay inside the dialog while it is sent.
          readOnly={busy}
          className="v2-mono text-center text-[22px] tracking-[0.4em]"
          error={invalid || undefined}
          // Says why the confirm button is still disabled.
          hint={
            problem === 'incomplete' && !dead && !props.error
              ? t('signCode.input.incomplete')
              : undefined
          }
          onChange={(e) => props.onCode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.preventDefault()
            if (canConfirm) props.onConfirm()
          }}
        />
        {props.error && (
          <div role="alert" className="v2-error">
            {props.error}
          </div>
        )}
        {props.notice && (
          <div role="status" className="text-v2-sm text-v2-ink2">
            {props.notice}
          </div>
        )}
        <ResendButton
          key={props.resendAt}
          t={t}
          until={props.resendAt}
          disabled={busy || sending}
          sending={sending}
          onClick={props.onResend}
        />
        <div className="flex flex-wrap justify-end gap-3 compact:flex-col-reverse">
          <Button variant="secondary" onClick={close} disabled={busy || sending}>
            {t('signCode.cancel')}
          </Button>
          <Button onClick={props.onConfirm} disabled={!canConfirm} aria-busy={busy}>
            {busy ? t('contractView.sign.submitting') : props.confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

function ResendButton({
  t,
  until,
  disabled,
  sending,
  onClick,
}: {
  t: TFn
  until: number
  disabled: boolean
  sending: boolean
  onClick: () => void
}) {
  const [now, setNow] = useState(() => Date.now())
  const seconds = Math.max(0, Math.ceil((until - now) / 1000))
  useEffect(() => {
    if (seconds === 0) return
    const timer = setTimeout(() => setNow(Date.now()), 1000)
    return () => clearTimeout(timer)
  }, [seconds, now])

  const label = sending
    ? t('signCode.sending')
    : seconds > 0
      ? t('signCode.resendIn', { n: seconds })
      : t('signCode.resend')
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || seconds > 0}
      className="min-h-11 cursor-pointer self-start border-0 bg-transparent p-0 text-[13px] font-semibold text-v2-bluetext hover:underline disabled:cursor-not-allowed disabled:text-v2-ink3 disabled:no-underline"
    >
      {label}
    </button>
  )
}

import axios from 'axios'
import { useId, useRef, useState, type InputHTMLAttributes } from 'react'
import { adminApi } from '../../api/admin'
import type {
  ApiResult,
  InvoiceResponse,
  PeriodInvoiceRequest,
  PeriodOverlapData,
} from '../../api/types'
import { errorCodeOf, fieldErrorsOf } from '../../data/authRules'
import { textLength } from '../../data/changeRequest'
import { rateText } from '../../data/continuous'
import type { TFn } from '../../data/i18n'
import { formatMoney } from '../../data/money'
import { MAX_PERIOD_NOTE, newRequestId, parsePoints, previewAmount } from '../../data/periodInvoice'
import { formatUiDateValue } from '../../data/utils'
import { ActionDialog, primaryButton, secondaryButton } from '../changeRequests/ActionDialog'
import { PeriodInvoiceDetails } from './PeriodInvoiceDetails'

interface Props {
  projectId: string
  pointRate: number
  currency: string
  onCreated: () => void
  onClose: () => void
  t: TFn
}

type Field = 'periodStart' | 'periodEnd' | 'storyPoints' | 'note'
type Errors = Partial<Record<Field, string>>

const FAILURES = [
  'PROJECT_PAUSED',
  'PROJECT_NOT_ACTIVE',
  'WRONG_CONTRACT_MODEL',
  'INVALID_STEP',
  'DATA_CONFLICT',
]

const FIELD_ERROR_KEYS: Record<Field, string> = {
  periodStart: 'startRequired',
  periodEnd: 'endBeforeStart',
  storyPoints: 'points',
  note: 'noteTooLong',
}

const INPUT =
  'box-border w-full rounded-lg border border-(--app-border) bg-(--app-bg) px-3 py-2 font-[inherit] text-[13.5px] text-(--app-ink) aria-invalid:border-red-600'
const LABEL = 'mb-1 block text-[12px] font-semibold text-(--app-ink2)'

function FieldInput({
  label,
  error,
  ...input
}: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const id = useId()
  return (
    <div className="min-w-0 flex-1">
      <label htmlFor={id} className={LABEL}>
        {label} *
      </label>
      <input
        {...input}
        id={id}
        required
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={INPUT}
      />
      {error && (
        <div id={`${id}-error`} role="alert" className="text-[12.5px] text-red-600">
          {error}
        </div>
      )}
    </div>
  )
}

function overlapsOf(err: unknown): NonNullable<PeriodOverlapData['invoices']> {
  if (!axios.isAxiosError<ApiResult<PeriodOverlapData>>(err)) return []
  return err.response?.data?.data?.invoices ?? []
}

/** The returned invoice is not the one typed: the request id had already been used. */
function differsFrom(invoice: InvoiceResponse, sent: PeriodInvoiceRequest): boolean {
  const period = invoice.period
  return (
    !!period &&
    (period.start !== sent.periodStart ||
      period.end !== sent.periodEnd ||
      period.storyPoints !== sent.storyPoints ||
      (period.note ?? '') !== (sent.note ?? ''))
  )
}

/** Admin form that invoices the story points delivered in a period (US-140). */
export function PeriodInvoiceDialog({
  projectId,
  pointRate,
  currency,
  onCreated,
  onClose,
  t,
}: Props) {
  const noteId = useId()
  // One id per opened form, so a retry or a double submit creates one invoice.
  const [requestId] = useState(newRequestId)
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [pointsText, setPointsText] = useState('')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [overlaps, setOverlaps] = useState<NonNullable<PeriodOverlapData['invoices']> | null>(null)
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  const [created, setCreated] = useState<{ invoice: InvoiceResponse; differs: boolean } | null>(
    null,
  )
  const inFlight = useRef(false)

  const points = parsePoints(pointsText)
  const amount = points === null ? null : previewAmount(points, pointRate, currency)
  const rate = rateText(pointRate, currency, t)
  const errorText = (key: string) => t(`period.create.errors.${key}`)

  function validate(): Errors {
    const found: Errors = {}
    if (!start) found.periodStart = errorText('startRequired')
    if (!end) found.periodEnd = errorText('endRequired')
    else if (start && end < start) found.periodEnd = errorText('endBeforeStart')
    if (points === null) found.storyPoints = errorText('points')
    if (textLength(note) > MAX_PERIOD_NOTE) found.note = errorText('noteTooLong')
    return found
  }

  async function submit() {
    if (inFlight.current) return
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length || points === null) return
    const body: PeriodInvoiceRequest = {
      requestId,
      periodStart: start,
      periodEnd: end,
      storyPoints: points,
      note: note.trim() || null,
      acceptOverlap: overlaps !== null,
    }
    inFlight.current = true
    setBusy(true)
    setFailure('')
    try {
      const result = await adminApi.createPeriodInvoice(projectId, body)
      if (!result.data) throw new Error('empty response')
      setCreated({ invoice: result.data, differs: differsFrom(result.data, body) })
      onCreated()
    } catch (err) {
      const code = errorCodeOf(err)
      if (code === 'PERIOD_OVERLAP') {
        setOverlaps(overlapsOf(err))
        return
      }
      const fields = Object.keys(fieldErrorsOf(err)).filter(
        (key): key is Field => key in FIELD_ERROR_KEYS,
      )
      if (code === 'VALIDATION_ERROR' && fields.length) {
        setErrors(Object.fromEntries(fields.map((key) => [key, errorText(FIELD_ERROR_KEYS[key])])))
      } else {
        setFailure(errorText(code && FAILURES.includes(code) ? code : 'generic'))
      }
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  /** A changed period needs its own overlap check. */
  function changeDate(set: (value: string) => void, value: string) {
    set(value)
    setOverlaps(null)
  }

  return (
    <ActionDialog title={t('period.create.title')} onDismiss={() => !inFlight.current && onClose()}>
      {created ? (
        <div className="flex flex-col gap-3 text-left">
          <p role="status" className="m-0 text-[13.5px] font-semibold text-(--app-ink)">
            {t('period.create.created', { invoice: created.invoice.invoiceNumber })}
          </p>
          {created.differs && (
            <p role="alert" className="m-0 text-[13px] text-red-600">
              {t('period.create.differs', { invoice: created.invoice.invoiceNumber })}
            </p>
          )}
          <PeriodInvoiceDetails invoice={created.invoice} t={t} />
          <div className="text-base font-bold text-(--app-ink) tabular-nums">
            {formatMoney(created.invoice.amount, created.invoice.currency)}
          </div>
          <div className="flex justify-end">
            <button type="button" autoFocus className={secondaryButton} onClick={onClose}>
              {t('period.create.close')}
            </button>
          </div>
        </div>
      ) : (
        <form
          noValidate
          className="flex flex-col gap-3 text-left"
          onSubmit={(e) => {
            e.preventDefault()
            void submit()
          }}
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <FieldInput
              type="date"
              data-autofocus
              label={t('period.create.start')}
              error={errors.periodStart}
              value={start}
              onChange={(e) => changeDate(setStart, e.target.value)}
            />
            <FieldInput
              type="date"
              label={t('period.create.end')}
              error={errors.periodEnd}
              value={end}
              min={start || undefined}
              onChange={(e) => changeDate(setEnd, e.target.value)}
            />
          </div>
          <FieldInput
            type="text"
            inputMode="numeric"
            label={t('period.create.points')}
            error={errors.storyPoints}
            value={pointsText}
            onChange={(e) => setPointsText(e.target.value)}
          />
          <div>
            <label htmlFor={noteId} className={LABEL}>
              {t('period.create.note')}
            </label>
            <textarea
              id={noteId}
              rows={4}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              aria-invalid={!!errors.note}
              aria-describedby={`${noteId}-hint${errors.note ? ` ${noteId}-error` : ''}`}
              className={INPUT}
            />
            <div id={`${noteId}-hint`} className="text-[12px] text-(--app-ink2)">
              {t('period.create.noteHint')}
            </div>
            <div className="text-right text-[11.5px] text-(--app-ink3)">
              {textLength(note)}/{MAX_PERIOD_NOTE}
            </div>
            {errors.note && (
              <div id={`${noteId}-error`} role="alert" className="text-[12.5px] text-red-600">
                {errors.note}
              </div>
            )}
          </div>
          <div aria-live="polite" className="text-[13.5px] font-semibold text-(--app-ink)">
            {amount === null
              ? t('period.create.previewEmpty', { rate })
              : t(`period.create.${points === 1 ? 'previewOne' : 'preview'}`, {
                  points: points ?? 0,
                  rate,
                  amount: formatMoney(amount, currency),
                })}
          </div>
          {overlaps && (
            <div role="alert" className="text-[13px] text-red-600">
              <div className="font-semibold">{t('period.create.overlap')}</div>
              <ul className="m-0 pl-4">
                {overlaps.map((row) => (
                  <li key={row.invoiceNumber}>
                    {t('period.create.overlapRow', {
                      invoice: row.invoiceNumber,
                      from: formatUiDateValue(row.periodStart, t),
                      to: formatUiDateValue(row.periodEnd, t),
                    })}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {failure && (
            <div role="alert" className="text-[12.5px] text-red-600">
              {failure}
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={secondaryButton} disabled={busy} onClick={onClose}>
              {t('period.create.cancel')}
            </button>
            <button type="submit" className={primaryButton} disabled={busy}>
              {busy
                ? t('period.create.working')
                : overlaps
                  ? t('period.create.anyway')
                  : amount === null
                    ? t('period.create.submit')
                    : t('period.create.submitAmount', { amount: formatMoney(amount, currency) })}
            </button>
          </div>
        </form>
      )}
    </ActionDialog>
  )
}

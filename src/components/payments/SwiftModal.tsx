import { useId, useRef, useState } from 'react'
import { invoicesApi } from '../../api/invoices'
import { paymentSettingsApi } from '../../api/paymentSettings'
import type { InvoiceResponse, SwiftDetails } from '../../api/types'
import { errorCodeOf } from '../../data/authRules'
import type { TFn } from '../../data/i18n'
import { currencyOf, formatMoney } from '../../data/money'
import { useAsync } from '../../hooks/useAsync'
import { Button, Dialog, InlineError } from '../ui'
import { CopyRow } from './CopyRow'

const DETAIL_FIELDS = [
  'beneficiaryName',
  'beneficiaryAddress',
  'accountNumber',
  'bankName',
  'bankAddress',
  'swiftCode',
  'intermediaryBank',
] as const

/** Refusals of the transfer report that trying again cannot fix; the invoice list is then stale. */
const FINAL_ERRORS = [
  'PAYMENT_ALREADY_PROCESSED',
  'INVOICE_CANCELLED',
  'PAYMENT_METHOD_NOT_AVAILABLE',
  'PAYMENT_CURRENCY_NOT_SUPPORTED',
  'PAYMENT_AMOUNT_OUT_OF_RANGE',
]

const RATE = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 4 })

type Step = 'details' | 'confirm' | 'done'

/** SWIFT transfer of one invoice (US-132). Mounted per open, so the bank details are read fresh. */
export function SwiftModal({
  invoice,
  t,
  onClose,
  onChanged,
  summary,
}: {
  invoice: InvoiceResponse
  t: TFn
  onClose: () => void
  /** The invoice changed on the server; called when the dialog closes. */
  onChanged: () => void
  /** Project and description shown above the amount (phone sheet). */
  summary?: { project: string; description: string }
}) {
  const titleId = useId()
  const { data, loading, error, refetch } = useAsync(paymentSettingsApi.swift)
  const [step, setStep] = useState<Step>('details')
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const [final, setFinal] = useState(false)
  const [unconfigured, setUnconfigured] = useState(false)
  const inFlight = useRef(false)
  const stale = useRef(false)
  // Kept from the moment of opening: a reload of the list behind must not change what is shown.
  const [settlement] = useState(invoice.settlement)

  function close() {
    if (inFlight.current) return
    if (stale.current) onChanged()
    onClose()
  }

  async function report() {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setFailure(null)
    try {
      await invoicesApi.reportTransfer(invoice.id)
      stale.current = true
      setStep('done')
    } catch (err) {
      const code = errorCodeOf(err)
      if (code === 'SWIFT_NOT_CONFIGURED') {
        setUnconfigured(true)
      } else if (code && FINAL_ERRORS.includes(code)) {
        stale.current = true
        setFinal(true)
        setFailure(t(`swift.pay.errors.${code}`))
      } else {
        setFailure(t('swift.pay.error'))
      }
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  const details: SwiftDetails | null =
    !unconfigured && data?.configured ? (data.details ?? null) : null
  const amount = settlement ? formatMoney(settlement.amount, settlement.currency) : ''
  const converted = settlement?.exchangeRate != null

  return (
    <Dialog
      open
      onClose={close}
      title={t('swift.pay.title')}
      labelledBy={titleId}
      className="w-full max-w-[480px]"
    >
      <div className="flex items-start gap-4">
        <h2 id={titleId} className="m-0 flex-1 text-xl font-bold tracking-tight text-v2-ink">
          {t('swift.pay.title')}
        </h2>
        <button
          type="button"
          onClick={close}
          aria-label={t('swift.pay.close')}
          className="-mt-2 -mr-3 flex h-11 w-11 cursor-pointer items-center justify-center rounded-v2-sm border-0 bg-transparent text-xl text-v2-ink2"
        >
          <span aria-hidden="true">&times;</span>
        </button>
      </div>

      <div className="mt-2 flex flex-col gap-4">
        {summary && (
          <div className="wrap-anywhere text-center">
            <div className="font-semibold text-v2-ink">{summary.project}</div>
            <div className="text-v2-sm text-v2-ink3">{summary.description}</div>
          </div>
        )}

        {step === 'done' ? (
          <>
            <div role="status" className="py-4 text-center font-semibold text-v2-ink">
              {t('swift.pay.done')}
            </div>
            <Button onClick={close}>{t('swift.pay.close')}</Button>
          </>
        ) : loading ? (
          <div role="status" className="py-10 text-center text-v2-base text-v2-ink3">
            {t('swift.pay.loading')}
          </div>
        ) : error !== null && !unconfigured ? (
          <InlineError
            message={t('swift.pay.loadError')}
            retryLabel={t('common.retry')}
            onRetry={refetch}
          />
        ) : !details || !settlement ? (
          <div
            role="alert"
            className="rounded-v2-sm border border-(--v2-warnline) bg-(--v2-warnbg) px-4 py-3 text-v2-sm"
          >
            {t('swift.pay.notConfigured')}
          </div>
        ) : (
          <>
            {invoice.transferRejectionReason && (
              <div
                role="status"
                className="whitespace-pre-wrap rounded-v2-sm border border-(--v2-warnline) bg-(--v2-warnbg) px-4 py-3 text-v2-sm wrap-anywhere"
              >
                {t('swift.pay.returned', { reason: invoice.transferRejectionReason })}
              </div>
            )}
            <p className="m-0 text-v2-sm text-v2-ink2">{t('swift.pay.intro')}</p>

            <div className="rounded-v2-sm border border-v2-line px-4 py-1">
              <dl className="m-0">
                <CopyRow
                  label={t('swift.pay.amount')}
                  value={amount}
                  copyValue={settlement.amount.toFixed(2)}
                  strong
                  t={t}
                />
                <CopyRow
                  label={t('swift.pay.reference')}
                  value={invoice.invoiceNumber}
                  strong
                  t={t}
                />
              </dl>
              {converted && (
                <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-t border-v2-line py-2 text-v2-sm tabular-nums">
                  <dt className="text-v2-ink3">{t('swift.pay.invoiceAmount')}</dt>
                  <dd className="m-0 text-right">
                    {formatMoney(invoice.amount, currencyOf(invoice.currency))}
                  </dd>
                  <dt className="text-v2-ink3">{t('swift.pay.rate')}</dt>
                  <dd className="m-0 text-right">
                    1 USD = {RATE.format(settlement.exchangeRate as number)} VND
                  </dd>
                </dl>
              )}
            </div>
            <p className="m-0 text-v2-xs text-v2-ink3">{t('swift.pay.referenceHint')}</p>

            <dl className="m-0 rounded-v2-sm border border-v2-line px-4 py-1">
              {DETAIL_FIELDS.map((field) => {
                const value = details[field]
                return value ? (
                  <CopyRow key={field} label={t(`swift.field.${field}`)} value={value} t={t} />
                ) : null
              })}
            </dl>
            {details.note && (
              <p className="m-0 whitespace-pre-wrap text-v2-sm text-v2-ink2 wrap-anywhere">
                {details.note}
              </p>
            )}

            {failure && (
              <div
                role="alert"
                className="rounded-v2-sm bg-v2-red/10 px-4 py-3 text-v2-sm text-v2-red"
              >
                {failure}
              </div>
            )}

            {final ? (
              <Button onClick={close}>{t('swift.pay.close')}</Button>
            ) : step === 'details' ? (
              <Button onClick={() => setStep('confirm')}>{t('swift.pay.transferred')}</Button>
            ) : (
              <div className="flex flex-col gap-3">
                <p role="status" className="m-0 text-v2-sm font-semibold text-v2-ink wrap-anywhere">
                  {t('swift.pay.confirmText', { amount, reference: invoice.invoiceNumber })}
                </p>
                <Button onClick={() => void report()} disabled={busy}>
                  {busy ? t('swift.pay.submitting') : t('swift.pay.confirm')}
                </Button>
                <Button variant="secondary" onClick={() => setStep('details')} disabled={busy}>
                  {t('swift.pay.back')}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </Dialog>
  )
}

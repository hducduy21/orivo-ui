import { useEffect, useState } from 'react'
import axios from 'axios'
import { QRCodeSVG } from 'qrcode.react'
import { invoicesApi } from '../api/invoices'
import type { InvoiceResponse, PayOsPaymentResponse } from '../api/types'
import type { TFn } from '../data/i18n'
import { formatVND } from '../data/utils'
import { parseServerDate } from '../data/serverDate'
import { errorCodeOf } from '../data/authRules'
import { currencyOf } from '../data/money'
import { finalPayErrorText } from '../data/payment'
import { rememberPayOsOrder } from '../data/payosOrders'
import { ConversionSummary } from './ConversionSummary'
import { Button, Dialog } from './ui'

const POLL_INTERVAL_MS = 5000

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function PayOsModal({
  invoiceId,
  t,
  onClose,
  onPaid,
  summary,
  invoice,
}: {
  invoiceId: string
  /** The invoice being paid; a converted quote is shown before the link is created (US-131). */
  invoice?: Pick<InvoiceResponse, 'amount' | 'currency' | 'settlement'>
  t: TFn
  onClose: () => void
  onPaid: () => void
  /** Project and description shown above the amount (phone sheet). */
  summary?: { project: string; description: string }
}) {
  const rate = invoice?.settlement?.exchangeRate
  const [confirmed, setConfirmed] = useState(false)
  const quoting = rate != null && !confirmed
  const [final, setFinal] = useState(false)
  const [data, setData] = useState<PayOsPaymentResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [paid, setPaid] = useState(false)
  const [cancelled, setCancelled] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  async function fetchLink() {
    try {
      const result = await invoicesApi.payos(invoiceId)
      if (result.success && result.data) {
        rememberPayOsOrder(result.data.orderCode, invoiceId)
        setData(result.data)
      } else {
        setError(result.message)
      }
    } catch (err) {
      const code = errorCodeOf(err)
      const finalText = finalPayErrorText(code, t)
      if (code === 'INVOICE_CANCELLED') {
        setCancelled(true)
      } else if (finalText) {
        setFinal(true)
        setError(finalText)
      } else if (axios.isAxiosError(err) && err.response?.status === 409) {
        setPaid(true)
      } else {
        const message = axios.isAxiosError(err)
          ? (err.response?.data as { message?: string } | undefined)?.message
          : undefined
        setError(
          code === 'PAYOS_REQUEST_FAILED' || !message ? t('pay.payos_createError') : message,
        )
      }
    } finally {
      setLoading(false)
    }
  }

  function createLink() {
    setLoading(true)
    setError(null)
    setFinal(false)
    setPaid(false)
    setCancelled(false)
    void fetchLink()
  }

  // A different invoice restarts the flow (adjust state during render).
  const [linkInvoiceId, setLinkInvoiceId] = useState(invoiceId)
  if (linkInvoiceId !== invoiceId) {
    setLinkInvoiceId(invoiceId)
    setLoading(true)
    setError(null)
    setFinal(false)
    setConfirmed(false)
    setPaid(false)
    setCancelled(false)
  }

  useEffect(() => {
    if (quoting) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch: state is only set after the awaited request (initial state is already loading)
    void fetchLink()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetchLink only reads invoiceId and t; re-run per invoice and once the quote is accepted, not per render
  }, [invoiceId, quoting])

  useEffect(() => {
    if (!data || paid || cancelled) return
    const interval = window.setInterval(async () => {
      const result = await invoicesApi.list()
      if (!result.success || !result.data) return
      const invoice = result.data.find((inv) => inv.id === invoiceId)
      if (invoice?.status === 'PAID') setPaid(true)
      if (invoice?.status === 'CANCELLED') setCancelled(true)
    }, POLL_INTERVAL_MS)
    return () => window.clearInterval(interval)
  }, [data, paid, cancelled, invoiceId])

  const expiredAt = data?.expiredAt ?? null
  useEffect(() => {
    if (!expiredAt || paid) return
    const interval = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [expiredAt, paid])

  useEffect(() => {
    if (!paid) return
    onPaid()
    const timeout = window.setTimeout(onClose, 2000)
    return () => window.clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when paid flips; onPaid/onClose identities change every render
  }, [paid])

  // The project was cancelled: the parent reloads, so the invoice loses its Pay button.
  useEffect(() => {
    if (cancelled) onPaid()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when cancelled flips
  }, [cancelled])

  async function handleIvePaid() {
    setLoading(true)
    const result = await invoicesApi.list()
    setLoading(false)
    if (!result.success || !result.data) return
    const invoice = result.data.find((inv) => inv.id === invoiceId)
    if (invoice?.status === 'PAID') setPaid(true)
    if (invoice?.status === 'CANCELLED') setCancelled(true)
  }

  const expiresInMs = data?.expiredAt ? parseServerDate(data.expiredAt).getTime() - now : null
  const isExpired = expiresInMs !== null && expiresInMs <= 0

  return (
    <Dialog open onClose={onClose} title={t('pay.payos_title')} labelledBy="payos-dialog-title" className="w-full max-w-[440px]">
      <div className="flex items-start gap-4">
        <h2 id="payos-dialog-title" className="m-0 flex-1 text-xl font-bold tracking-tight text-v2-ink">
          {t('pay.payos_title')}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('pay.payos_close')}
          className="-mt-2 -mr-3 flex h-11 w-11 cursor-pointer items-center justify-center rounded-v2-sm border-0 bg-transparent text-v2-ink2"
        >
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <div className="mt-2 flex flex-col items-center gap-4 text-center">
        {quoting && invoice?.settlement && rate != null && (
          <>
            {summary && (
              <div className="wrap-anywhere">
                <div className="font-semibold text-v2-ink">{summary.project}</div>
                <div className="text-v2-sm text-v2-ink3">{summary.description}</div>
              </div>
            )}
            <ConversionSummary
              invoiceAmount={invoice.amount}
              invoiceCurrency={currencyOf(invoice.currency)}
              exchangeRate={rate}
              amount={invoice.settlement.amount}
              t={t}
            />
            <Button className="w-full" onClick={() => setConfirmed(true)}>
              {t('pay.convert_continue')}
            </Button>
          </>
        )}

        {!quoting && loading && !data && (
          <div role="status" className="py-10 text-v2-base text-v2-ink3">
            {t('pay.payos_creating')}
          </div>
        )}

        {error && (
          <div className="flex w-full flex-col items-center gap-4">
            <div
              role="alert"
              className="w-full rounded-v2-sm bg-v2-red/10 px-4 py-3 text-v2-sm text-v2-red"
            >
              {error}
            </div>
            {!final && <Button onClick={createLink}>{t('pay.payos_tryAgain')}</Button>}
          </div>
        )}

        {cancelled && (
          <div
            role="alert"
            className="w-full rounded-v2-sm bg-v2-red/10 px-4 py-3 text-v2-sm text-v2-red"
          >
            {t('projectCancel.invoiceCancelled')}
          </div>
        )}

        {paid && (
          <div role="status" className="flex flex-col items-center gap-3 py-5">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--v2-okbg)] text-v2-ok">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 6L9 17l-5-5" />
              </svg>
            </span>
            <div className="text-v2-base font-semibold text-v2-ink">{t('pay.payos_success')}</div>
          </div>
        )}

        {data && !paid && !cancelled && !error && (
          <>
            {summary && (
              <div className="wrap-anywhere">
                <div className="font-semibold text-v2-ink">{summary.project}</div>
                <div className="text-v2-sm text-v2-ink3">{summary.description}</div>
              </div>
            )}
            <div className="text-v2-sm text-v2-ink2">{t('pay.payos_subtitle')}</div>
            <div className="v2-num text-v2-2xl font-bold leading-none tracking-tight text-v2-ink">
              {formatVND(data.amount)}
            </div>

            {data.exchangeRate != null && data.invoiceAmount != null && (
              <ConversionSummary
                invoiceAmount={data.invoiceAmount}
                invoiceCurrency={currencyOf(data.invoiceCurrency)}
                exchangeRate={data.exchangeRate}
                amount={data.amount}
                t={t}
              />
            )}

            <div className="rounded-v2-xl border border-v2-line bg-white p-4">
              {isExpired ? (
                <div className="flex h-[200px] w-[200px] items-center justify-center p-3 text-v2-sm text-v2-ink3">
                  {t('pay.payos_expired')}
                </div>
              ) : (
                <QRCodeSVG value={data.qrCode} size={200} />
              )}
            </div>

            {!isExpired && expiresInMs !== null && (
              <div className="text-v2-sm text-v2-ink3">
                {t('pay.payos_expiresIn', { d: formatCountdown(expiresInMs) })}
              </div>
            )}

            {isExpired ? (
              <Button onClick={createLink}>{t('pay.payos_refresh')}</Button>
            ) : (
              <Button className="w-full" onClick={handleIvePaid} disabled={loading}>
                {loading ? '…' : t('pay.payos_ivePaid')}
              </Button>
            )}

            <p className="m-0 max-w-[34ch] text-v2-sm text-v2-ink3">{t('payments.qrHelp')}</p>
            <div className="text-v2-xs text-v2-ink3">{t('pay.payos_waiting')}</div>

            <div className="w-full border-t border-v2-line pt-3.5">
              <div className="mb-2 text-v2-sm text-v2-ink3">{t('pay.payos_checkoutFallback')}</div>
              <a
                href={data.checkoutUrl}
                target="_blank"
                rel="noreferrer"
                className="v2-btn v2-btn-secondary no-underline"
              >
                {t('pay.payos_openCheckout')}
              </a>
            </div>
          </>
        )}
      </div>
    </Dialog>
  )
}

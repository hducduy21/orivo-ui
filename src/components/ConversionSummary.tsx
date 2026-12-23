import type { TFn } from '../data/i18n'
import { formatMoney } from '../data/money'

const RATE = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 4 })

/** A converted payment as the server states it (US-131); nothing is calculated here. */
export function ConversionSummary({
  invoiceAmount,
  invoiceCurrency,
  exchangeRate,
  amount,
  t,
}: {
  invoiceAmount: number
  invoiceCurrency: string
  exchangeRate: number
  /** Whole VND to pay. */
  amount: number
  t: TFn
}) {
  return (
    <dl className="m-0 grid w-full grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-v2-sm border border-v2-line px-4 py-3 text-left text-v2-sm tabular-nums">
      <dt className="text-v2-ink3">{t('pay.convert_invoiceAmount')}</dt>
      <dd className="m-0 text-right text-v2-ink">{formatMoney(invoiceAmount, invoiceCurrency)}</dd>
      <dt className="text-v2-ink3">{t('pay.convert_rate')}</dt>
      <dd className="m-0 text-right text-v2-ink">1 USD = {RATE.format(exchangeRate)} VND</dd>
      <dt className="text-v2-ink3">{t('pay.convert_toPay')}</dt>
      <dd className="m-0 text-right font-bold text-v2-ink">{formatMoney(amount, 'VND')}</dd>
    </dl>
  )
}

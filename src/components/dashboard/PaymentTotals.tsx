import { Link } from 'react-router-dom'
import type { InvoiceStatsResponse } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { currencyOf, currencyRows, formatMoney } from '../../data/money'
import { ProgressBar } from '../ui'

interface Row {
  currency: string
  paid: number
  total: number
}

/**
 * BUG-107: the paid amount is `GET /api/invoices/stats` `byCurrency[c].totalPaid`, the same source
 * as the Payments page, so both screens show the same figures. The "of" total is paid + upcoming
 * (what has been invoiced); amounts of different currencies are never added (VND first).
 */
function paymentRows(stats: InvoiceStatsResponse | null | undefined): Row[] {
  const paid = new Map(currencyRows(stats?.byCurrency, (c) => c.totalPaid))
  const upcoming = new Map(currencyRows(stats?.byCurrency, (c) => c.upcomingAmount))
  return [...paid].map(([currency, amount]) => ({
    currency,
    paid: amount,
    total: amount + (upcoming.get(currency) ?? 0),
  }))
}

/** "Paid" card: one block per currency (VND, USD, ...) from the invoice stats. */
export function PaymentTotals({
  t,
  stats,
  failed = false,
  onRetry,
}: {
  t: TFn
  stats: InvoiceStatsResponse | null
  failed?: boolean
  onRetry?: () => void
}) {
  const rows = paymentRows(stats)
  return (
    <section aria-labelledby="dash-paid" className="v2-card v2-card-pad">
      <div className="mb-3.5 flex flex-wrap items-center gap-x-4 gap-y-1">
        <h2 id="dash-paid" className="flex-1 text-lg font-bold tracking-[-0.02em]">
          {t('dashboard.paid')}
        </h2>
        <Link
          to="/app/payments"
          className="inline-flex min-h-11 items-center font-semibold text-(--v2-bluetext) hover:underline"
        >
          {t('common.details')}
        </Link>
      </div>
      {failed && (
        <div role="alert" className="mb-3 flex flex-wrap items-center gap-2 text-(--v2-ink2)">
          <span>{t('dashboard.loadError')}</span>
          {onRetry && (
            <button type="button" className="v2-btn v2-btn-secondary" onClick={onRetry}>
              {t('common.retry')}
            </button>
          )}
        </div>
      )}
      <div className="flex flex-col gap-5">
        {rows.map((r, i) => (
          <div key={r.currency} className={i > 0 ? 'border-t border-(--v2-line) pt-4' : ''}>
            <div className="text-[28px] leading-tight font-bold tracking-[-0.03em] wrap-anywhere tabular-nums">
              {formatMoney(r.paid, r.currency)}
            </div>
            <div className="text-(--v2-ink3)">
              {t('dashboard.paidOf', { n: formatMoney(r.total, currencyOf(r.currency)) })}
            </div>
            <div className="mt-3.5">
              <ProgressBar
                value={r.total > 0 ? (r.paid / r.total) * 100 : 0}
                label={`${t('dashboard.paid')} ${r.currency}`}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

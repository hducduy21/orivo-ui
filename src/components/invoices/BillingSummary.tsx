import type { ProjectBilling } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { formatMoney } from '../../data/money'

interface Props {
  billing: ProjectBilling
  currency: string | null | undefined
  t: TFn
}

/** Totals of the period invoices of a continuous project (US-140). */
export function BillingSummary({ billing, currency, t }: Props) {
  if (!billing.invoiceCount) {
    return <p className="m-0 text-[13px] text-(--app-ink3)">{t('period.billing.empty')}</p>
  }
  const rows = [
    ['points', String(billing.pointsBilled)],
    ['billed', formatMoney(billing.billedAmount, currency)],
    ['paid', formatMoney(billing.paidAmount, currency)],
    ['outstanding', formatMoney(billing.outstandingAmount, currency)],
  ]
  return (
    <dl aria-label={t('period.billing.title')} className="m-0 flex flex-col gap-1 text-[13px]">
      {rows.map(([key, value]) => (
        <div key={key} className="flex flex-wrap justify-between gap-x-3">
          <dt className="text-(--app-ink2)">{t(`period.billing.${key}`)}</dt>
          <dd className="m-0 font-semibold text-(--app-ink) tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

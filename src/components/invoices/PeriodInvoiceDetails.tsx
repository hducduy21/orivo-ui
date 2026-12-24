import type { InvoiceResponse } from '../../api/types'
import { rateText } from '../../data/continuous'
import type { TFn } from '../../data/i18n'
import { formatUiDateValue } from '../../data/utils'

/** Period, points, rate and note of a period invoice, and why it was voided (US-140). */
export function PeriodInvoiceDetails({ invoice, t }: { invoice: InvoiceResponse; t: TFn }) {
  const { period, cancelReason, currency } = invoice
  if (!period) return null
  return (
    <div className="text-[12px] font-normal text-(--app-ink2) wrap-anywhere">
      <div>
        {t('period.details.period', {
          from: formatUiDateValue(period.start, t),
          to: formatUiDateValue(period.end, t),
        })}
      </div>
      <div>
        {t(`period.details.${period.storyPoints === 1 ? 'calcOne' : 'calc'}`, {
          points: period.storyPoints,
          rate: rateText(period.pointRate, currency, t),
        })}
      </div>
      {period.note && <div className="whitespace-pre-wrap">{period.note}</div>}
      {cancelReason && (
        <div className="whitespace-pre-wrap font-semibold">
          {t('period.details.voided', { reason: cancelReason })}
        </div>
      )}
    </div>
  )
}

import type { InvoiceSettlement } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { formatMoney } from '../../data/money'
import { formatUiDateTime } from '../../data/utils'

interface Props {
  invoice: {
    transferReportedAt?: string | null
    settlement?: InvoiceSettlement | null
    transferRejectionReason?: string | null
  }
  t: TFn
}

/** What an admin checks against the bank account: claim time and amount, or the last return. */
export function TransferClaimInfo({ invoice, t }: Props) {
  const { transferReportedAt, settlement, transferRejectionReason } = invoice
  if (transferReportedAt) {
    return (
      <div className="text-[12px] text-(--app-ink2)">
        <div>{t('swift.admin.reported', { time: formatUiDateTime(transferReportedAt, t) })}</div>
        {settlement && (
          <div className="font-semibold text-(--app-ink) tabular-nums">
            {t('swift.admin.expected', {
              amount: formatMoney(settlement.amount, settlement.currency),
            })}
          </div>
        )}
      </div>
    )
  }
  if (!transferRejectionReason) return null
  return (
    <div className="text-[12px] text-(--app-ink2) wrap-anywhere">
      {t('swift.admin.returned', { reason: transferRejectionReason })}
    </div>
  )
}

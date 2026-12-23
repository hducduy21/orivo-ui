import { Link } from 'react-router-dom'
import type { ChangeRequestDetail, ChangeRequestInvoice } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { isOpenInvoice } from '../../data/invoiceStatus'
import { formatMoney } from '../../data/money'
import { paidMethodLabel } from '../../data/paymentMethod'
import { parseServerDate } from '../../data/serverDate'
import { formatUiDate } from '../../data/utils'
import { MarkAsPaidButton } from '../invoices/MarkAsPaidButton'
import { CrPayButton } from './CrPayButton'

interface Props {
  invoice: ChangeRequestInvoice
  kind: 'deposit' | 'balance'
  cr: ChangeRequestDetail
  area: 'app' | 'admin'
  onPaid: () => void
  t: TFn
}

const STATUS_KEYS = {
  PENDING: 'statusPending',
  PAID: 'statusPaid',
  OVERDUE: 'statusOverdue',
  CANCELLED: 'statusCancelled',
}

/** A CR's deposit or balance invoice: the owner pays it, an admin can mark it paid. */
export function CrInvoiceCard({ invoice, kind, cr, area, onPaid, t }: Props) {
  const unpaid = isOpenInvoice(invoice)
  const method = paidMethodLabel(
    { status: invoice.status, paymentMethod: invoice.paymentMethod ?? null },
    t,
  )
  const title = t(`cr.invoices.${kind}`)

  return (
    <section
      aria-label={title}
      className="rounded-lg border border-(--app-border) bg-(--app-surface) px-4 py-3 text-sm text-(--app-ink)"
    >
      <h2 className="m-0 text-sm font-semibold">{title}</h2>
      <dl className="mt-2.5 mb-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13.5px] tabular-nums">
        <dt className="text-(--app-ink2)">{t('cr.invoices.number')}</dt>
        <dd className="m-0 text-right font-mono">{invoice.invoiceNumber}</dd>
        <dt className="text-(--app-ink2)">{t('cr.invoices.amount')}</dt>
        <dd className="m-0 text-right font-semibold">{formatMoney(invoice.amount, cr.currency)}</dd>
        {invoice.dueAt && (
          <>
            <dt className="text-(--app-ink2)">{t('cr.orivoSign.due')}</dt>
            <dd className="m-0 text-right">{formatUiDate(parseServerDate(invoice.dueAt), t)}</dd>
          </>
        )}
        <dt className="text-(--app-ink2)">{t('cr.orivoSign.status')}</dt>
        <dd className="m-0 text-right">{t(`pay.${STATUS_KEYS[invoice.status]}`)}</dd>
        {method && (
          <>
            <dt className="text-(--app-ink2)">{t('cr.invoices.method')}</dt>
            <dd className="m-0 text-right">{method}</dd>
          </>
        )}
      </dl>
      <div className="mt-2.5 flex flex-wrap items-center gap-3">
        {unpaid && area === 'app' && <CrPayButton invoiceId={invoice.id} onPaid={onPaid} t={t} />}
        {unpaid && area === 'admin' && (
          <MarkAsPaidButton
            invoice={invoice}
            currency={cr.currency}
            project={`${cr.projectCode} "${cr.projectName}" · ${cr.code}`}
            onChanged={onPaid}
            t={t}
          />
        )}
        <Link to={`/${area}/payments`} className="text-[13px] font-semibold text-(--blue-600)">
          {t('cr.orivoSign.payments')}
        </Link>
      </div>
    </section>
  )
}

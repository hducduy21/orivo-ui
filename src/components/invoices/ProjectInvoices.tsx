import { adminApi } from '../../api/admin'
import { useAsync } from '../../hooks/useAsync'
import type { TFn } from '../../data/i18n'
import { invoiceKindKey, invoiceTypeLabel } from '../../data/invoiceLabel'
import { formatMoney } from '../../data/money'
import { INVOICE_STATUS_KEYS, isPaidAfterCancel } from '../../data/invoiceStatus'
import { paidMethodLabel } from '../../data/paymentMethod'
import { LoadError } from '../LoadError'
import { MarkAsPaidButton } from './MarkAsPaidButton'
import { PeriodInvoiceDetails } from './PeriodInvoiceDetails'
import { VoidInvoiceButton } from './VoidInvoiceButton'
import { RejectTransferButton } from './RejectTransferButton'
import { TransferClaimInfo } from './TransferClaimInfo'

interface Props {
  projectCode: string
  /** Changes when the project's money or step changes, so the list is read again. */
  version: string
  onPaid: () => void
  t: TFn
}

/** The invoices of one project on the admin project detail (US-68). */
export function ProjectInvoices({ projectCode, version, onPaid, t }: Props) {
  const { data, loading, error, refetch } = useAsync(adminApi.invoices, [version])

  if (error) return <LoadError t={t} message={t('invoicePaid.loadError')} onRetry={refetch} />
  if (loading && !data) {
    return (
      <div role="status" className="text-[13px] text-(--app-ink3)">
        {t('common.loading')}
      </div>
    )
  }
  const invoices = (data ?? []).filter((invoice) => invoice.projectCode === projectCode)
  if (!invoices.length) {
    return <div className="text-[13px] text-(--app-ink3)">{t('invoicePaid.projectEmpty')}</div>
  }

  function changed() {
    refetch()
    onPaid()
  }

  const kindLabel = ({ kind }: { kind: string }) => t(`admin.payments.${invoiceKindKey(kind)}`)

  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {invoices.map((invoice) => (
        <li
          key={invoice.id}
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-(--app-border) px-2.5 py-2"
        >
          <div className="min-w-0">
            <div className="font-mono text-[12px] text-(--app-ink)">{invoice.invoiceNumber}</div>
            <div className="text-[12px] text-(--app-ink2)">
              {invoiceTypeLabel(invoice, kindLabel(invoice), kindLabel(invoice))}
              {' · '}
              {paidMethodLabel(invoice, t) ??
                t(`admin.payments.${INVOICE_STATUS_KEYS[invoice.status]}`)}
            </div>
            <PeriodInvoiceDetails invoice={invoice} t={t} />
            <TransferClaimInfo invoice={invoice} t={t} />
            {isPaidAfterCancel(invoice) && (
              <div className="text-[12px] font-semibold text-red-600">
                {t('admin.payments.paidAfterCancel')}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-semibold text-(--app-ink) tabular-nums">
              {formatMoney(invoice.amount, invoice.currency)}
            </span>
            <MarkAsPaidButton
              invoice={invoice}
              currency={invoice.currency}
              project={`${invoice.projectCode} "${invoice.projectName}"`}
              customer={invoice.customerName}
              onChanged={changed}
              t={t}
            />
            <RejectTransferButton invoice={invoice} onChanged={changed} t={t} />
            <VoidInvoiceButton invoice={invoice} onChanged={changed} t={t} />
          </div>
        </li>
      ))}
    </ul>
  )
}

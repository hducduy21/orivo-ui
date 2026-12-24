import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, EmptyState, Pill, Skeleton, Table, TableCaption } from '../../components/ui'
import type { PillTone } from '../../components/ui'
import { PayOsModal } from '../../components/PayOsModal'
import { LoadError } from '../../components/LoadError'
import { MoneyTotals } from '../../components/MoneyTotals'
import { useAsync } from '../../hooks/useAsync'
import { useIsCompact } from '../../hooks/useIsCompact'
import { invoicesApi } from '../../api/invoices'
import { formatUiDateValue } from '../../data/utils'
import { PeriodInvoiceDetails } from '../../components/invoices/PeriodInvoiceDetails'
import { invoiceKindKey, invoiceTypeLabel } from '../../data/invoiceLabel'
import { INVOICE_STATUS_KEYS, returnReason } from '../../data/invoiceStatus'
import { SwiftModal } from '../../components/payments/SwiftModal'
import { currencyRows, formatMoney } from '../../data/money'
import { payMethodOf } from '../../data/payment'
import type { PayMethod } from '../../data/payment'
import { dueSoonInvoices, isInvoiceOverdue } from '../../data/dueSoon'
import type { InvoiceResponse } from '../../api/types'
import type { TFn } from '../../data/i18n'

const STATUS_TONE: Record<string, PillTone> = {
  PAID: 'green',
  PENDING: 'amber',
  OVERDUE: 'red',
  CANCELLED: 'gray',
  AWAITING_CONFIRMATION: 'blue',
}

function ReturnReason({ invoice, t }: { invoice: InvoiceResponse; t: TFn }) {
  const reason = returnReason(invoice)
  return reason ? (
    <div className="whitespace-pre-wrap text-v2-xs text-v2-warn wrap-anywhere">
      {t('swift.pay.returned', { reason })}
    </div>
  ) : null
}

function PaymentsSkeleton({ t }: { t: TFn }) {
  return (
    <div role="status" aria-label={t('common.loading')} className="flex flex-col gap-6">
      <Skeleton width={180} height={32} />
      <Card padded>
        <Skeleton height={64} />
      </Card>
      <Card padded>
        <Skeleton height={120} />
      </Card>
    </div>
  )
}

export function ScreenPayments({ t }: { t: TFn }) {
  const {
    data: invoices,
    loading: loadingInvoices,
    error: invoicesError,
    refetch,
  } = useAsync(invoicesApi.list)
  const {
    data: stats,
    loading: loadingStats,
    error: statsError,
    refetch: refetchStats,
  } = useAsync(invoicesApi.stats)
  const [payment, setPayment] = useState<{ id: string; method: PayMethod } | null>(null)
  const compact = useIsCompact()

  if ((loadingInvoices && invoices === null) || (loadingStats && stats === null))
    return <PaymentsSkeleton t={t} />

  const list: InvoiceResponse[] = invoices ?? []
  const dueSoon = dueSoonInvoices(list)
  const paid = currencyRows(stats?.byCurrency, (c) => c.totalPaid)
  const outstanding = currencyRows(stats?.byCurrency, (c) => c.upcomingAmount)
  const unpaidCount = stats?.upcomingCount ?? 0

  function typeLabel(inv: InvoiceResponse): string {
    const label = t(`pay.${invoiceKindKey(inv.kind)}`)
    const crLabel = inv.kind === 'DEPOSIT' ? t('pay.typeCrDeposit') : label
    return invoiceTypeLabel(inv, label, crLabel)
  }

  function statusLabel(status: InvoiceResponse['status']): string {
    return t(`pay.${INVOICE_STATUS_KEYS[status]}`)
  }

  function payButton(inv: InvoiceResponse, primary: boolean, className?: string) {
    const method = payMethodOf(inv)
    if (!method) return null
    const label = t(method === 'swift' ? 'swift.pay.button' : primary ? 'pay.payNow' : 'pay.payBtn')
    return (
      <Button
        className={className}
        variant={primary ? undefined : 'secondary'}
        aria-label={`${label} ${inv.invoiceNumber}`}
        onClick={() => setPayment({ id: inv.id, method })}
      >
        {label}
      </Button>
    )
  }

  // Phones: the QR sheet names the invoice it pays.
  const paying = list.find((inv) => inv.id === payment?.id)

  function handlePaid() {
    refetch()
    refetchStats()
  }

  return (
    <div className="v2-page mx-auto flex w-full max-w-[1100px] flex-col gap-6 p-4 sm:p-6 compact:gap-[18px]">
      <h2 className="m-0 text-v2-2xl font-bold tracking-tight text-v2-ink compact:text-[26px]">
        {t('payments.title')}
      </h2>

      {statsError !== null && !stats ? (
        <Card>
          <LoadError t={t} message={statsError} onRetry={refetchStats} />
        </Card>
      ) : (
        <Card
          padded
          className="flex flex-wrap gap-x-8 gap-y-5 wrap-anywhere compact:flex-col compact:gap-y-3"
        >
          <div className="min-w-[220px] flex-1 compact:min-w-0">
            <div className="text-v2-sm text-v2-ink3">{t('payments.outstanding')}</div>
            <div className="text-xl font-bold text-v2-warn">
              <MoneyTotals rows={outstanding} />
            </div>
            <div className="text-v2-sm text-v2-ink3">
              {t(unpaidCount === 1 ? 'payments.outstandingSubOne' : 'payments.outstandingSub', {
                n: unpaidCount,
              })}
            </div>
          </div>
          <div className="min-w-[220px] flex-1 compact:min-w-0 compact:border-t compact:border-v2-line compact:pt-3">
            <div className="text-v2-sm text-v2-ink3">{t('payments.paid')}</div>
            <div className="text-xl font-bold text-v2-ink">
              <MoneyTotals rows={paid} />
            </div>
            <div className="text-v2-sm text-v2-ink3">{t('payments.paidSub')}</div>
          </div>
        </Card>
      )}

      {dueSoon.length > 0 && (
        <Card>
          <h2 className="m-0 px-6 pt-4 pb-2 text-v2-lg font-semibold text-v2-ink compact:px-4">
            {t('payments.dueSoon')}
          </h2>
          <ul className="m-0 list-none p-0">
            {dueSoon.map((inv) => (
              <li
                key={inv.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-v2-line px-6 py-3 compact:grid compact:grid-cols-[minmax(0,1fr)_auto] compact:justify-items-start compact:gap-x-3 compact:gap-y-1 compact:px-4 compact:py-3.5"
              >
                <div className="min-w-[200px] flex-1 wrap-anywhere compact:col-start-1 compact:min-w-0">
                  <div className="font-semibold text-v2-ink">{inv.projectName}</div>
                  <div className="text-v2-sm text-v2-ink3">{typeLabel(inv)}</div>
                  <PeriodInvoiceDetails invoice={inv} t={t} />
                  <ReturnReason invoice={inv} t={t} />
                </div>
                <span className="text-v2-sm text-v2-ink3 compact:col-start-1">
                  {inv.dueAt
                    ? t('payments.dueOn', { d: formatUiDateValue(inv.dueAt, t) })
                    : t('payments.noDue')}
                </span>
                {inv.status === 'AWAITING_CONFIRMATION' && (
                  <span className="compact:col-start-1">
                    <Pill tone={STATUS_TONE[inv.status]}>{statusLabel(inv.status)}</Pill>
                  </span>
                )}
                {isInvoiceOverdue(inv) && (
                  <span className="compact:col-start-1">
                    <Pill tone="red">{t('pay.statusOverdue')}</Pill>
                  </span>
                )}
                <span className="min-w-[120px] text-right font-bold tabular-nums text-v2-ink wrap-anywhere compact:col-span-2 compact:col-start-1 compact:min-w-0 compact:text-left">
                  {formatMoney(inv.amount, inv.currency)}
                </span>
                {payButton(
                  inv,
                  true,
                  'compact:col-start-2 compact:row-start-1 compact:row-span-2 compact:self-center',
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <h2 className="m-0 px-6 pt-4 pb-1 text-v2-lg font-semibold text-v2-ink compact:px-4 compact:pb-3">
          {t('payments.history')}
        </h2>
        {invoicesError !== null && !invoices ? (
          <LoadError t={t} message={invoicesError} onRetry={refetch} />
        ) : list.length === 0 ? (
          <EmptyState
            title={t('emptyStates.paymentsTitle')}
            description={t('emptyStates.paymentsMsg')}
            action={
              <Link to="/app/projects/new" className="v2-btn v2-btn-primary">
                {t('emptyStates.createProject')}
              </Link>
            }
          />
        ) : compact ? (
          <ul aria-label={t('payments.history')} className="m-0 list-none p-0">
            {list.map((inv) => (
              <li
                key={inv.id}
                className="flex items-start gap-3 border-t border-v2-line px-4 py-3.5"
              >
                <div className="min-w-0 flex-1 wrap-anywhere">
                  <div className="font-semibold text-v2-ink">{typeLabel(inv)}</div>
                  <div className="text-v2-sm text-v2-ink3">{inv.projectName}</div>
                  <div className="text-v2-xs text-v2-ink3">
                    <span className="v2-mono">{inv.invoiceNumber}</span>,{' '}
                    {formatUiDateValue(inv.paidAt ?? inv.createdAt, t)}
                  </div>
                  <PeriodInvoiceDetails invoice={inv} t={t} />
                  <ReturnReason invoice={inv} t={t} />
                </div>
                <div className="flex max-w-[55%] flex-col items-end gap-1.5 text-right">
                  <b className="wrap-anywhere tabular-nums">
                    {formatMoney(inv.amount, inv.currency)}
                  </b>
                  <Pill tone={STATUS_TONE[inv.status] ?? 'gray'}>{statusLabel(inv.status)}</Pill>
                  {payButton(inv, false)}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Table>
            <TableCaption>{t('payments.history')}</TableCaption>
            <thead>
              <tr>
                <th scope="col">{t('pay.col_invoice')}</th>
                <th scope="col">{t('pay.col_project')}</th>
                <th scope="col">{t('pay.col_date')}</th>
                <th scope="col">{t('pay.col_type')}</th>
                <th scope="col" className="text-right">
                  {t('pay.col_amount')}
                </th>
                <th scope="col">{t('pay.col_status')}</th>
                <th scope="col">
                  <span className="sr-only">{t('pay.payBtn')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.map((inv) => (
                <tr key={inv.id}>
                  <th scope="row">
                    <span className="v2-mono text-v2-sm">{inv.invoiceNumber}</span>
                  </th>
                  <td>{inv.projectName}</td>
                  <td>{formatUiDateValue(inv.paidAt ?? inv.createdAt, t)}</td>
                  <td>
                    {typeLabel(inv)}
                    <PeriodInvoiceDetails invoice={inv} t={t} />
                  </td>
                  <td className="text-right font-bold tabular-nums">
                    {formatMoney(inv.amount, inv.currency)}
                  </td>
                  <td>
                    <Pill tone={STATUS_TONE[inv.status] ?? 'gray'}>{statusLabel(inv.status)}</Pill>
                    <ReturnReason invoice={inv} t={t} />
                  </td>
                  <td className="text-right">{payButton(inv, false)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {payment?.method === 'payos' && (
        <PayOsModal
          invoiceId={payment.id}
          invoice={paying}
          summary={
            compact && paying
              ? { project: paying.projectName, description: typeLabel(paying) }
              : undefined
          }
          t={t}
          onClose={() => setPayment(null)}
          onPaid={handlePaid}
        />
      )}
      {payment?.method === 'swift' && paying && (
        <SwiftModal
          invoice={paying}
          summary={
            compact ? { project: paying.projectName, description: typeLabel(paying) } : undefined
          }
          t={t}
          onClose={() => setPayment(null)}
          onChanged={handlePaid}
        />
      )}
    </div>
  )
}

import { Card } from '../../../components/shared'
import { LoadError } from '../../../components/LoadError'
import { MarkAsPaidButton } from '../../../components/invoices/MarkAsPaidButton'
import { INVOICE_STATUS_KEYS, isPaidAfterCancel, isUnpaidInvoice } from '../../../data/invoiceStatus'
import { RejectTransferButton } from '../../../components/invoices/RejectTransferButton'
import { TransferClaimInfo } from '../../../components/invoices/TransferClaimInfo'
import { paidMethodLabel } from '../../../data/paymentMethod'
import { useState } from 'react'
import { useAsync } from '../../../hooks/useAsync'
import { adminApi } from '../../../api/admin'
import { formatDate } from '../../../data/utils'
import { invoiceKindKey, invoiceTypeLabel } from '../../../data/invoiceLabel'
import { PeriodInvoiceDetails } from '../../../components/invoices/PeriodInvoiceDetails'
import { VoidInvoiceButton } from '../../../components/invoices/VoidInvoiceButton'
import { formatMoney, formatTotals, sumByCurrency } from '../../../data/money'
import type { InvoiceResponse, InvoiceStatus } from '../../../api/types'
import type { TFn } from '../../../data/i18n'

function Spinner({ t }: { t: TFn }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 80, color: 'var(--app-ink3)' }}>
      {t('common.loading')}
    </div>
  )
}

const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  PAID: { bg: '#ECFDF5', color: '#10B981' },
  PENDING: { bg: '#FFF7ED', color: '#F59E0B' },
  OVERDUE: { bg: '#FEF2F2', color: '#EF4444' },
  CANCELLED: { bg: 'var(--ink-100)', color: 'var(--app-ink2)' },
  AWAITING_CONFIRMATION: { bg: '#EFF6FF', color: '#2563EB' },
}

const SECTION_COLS = 'minmax(0,1fr) 96px 110px 110px 120px'

function Section({ t, title, rows, onChanged }: {
  t: TFn; title: string; rows: InvoiceResponse[]; onChanged: () => void
}) {
  function getStatusLabel(status: InvoiceStatus): string {
    return t(`admin.payments.${INVOICE_STATUS_KEYS[status]}`)
  }

  function getKindLabel(kind: string): string {
    return t(`admin.payments.${invoiceKindKey(kind)}`)
  }

  return (
    <Card pad={0} style={{ marginBottom: 16 }}>
      <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--app-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--app-ink)' }}>{title}</h3>
        <span style={{ fontSize: 12, color: 'var(--app-ink2)', fontWeight: 600 }}>{rows.length}</span>
      </div>
      {rows.length === 0 ? (
        <div style={{ padding: '32px 20px', textAlign: 'center', fontSize: 13, color: 'var(--app-ink3)' }}>{t('admin.payments.noInvoices')}</div>
      ) : (
        <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
        <div style={{ minWidth: 700 }}>
        <div style={{ display: 'grid', gridTemplateColumns: SECTION_COLS, gap: 16, padding: '10px 20px', borderBottom: '1px solid var(--app-border)', fontSize: 11, color: 'var(--app-ink2)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em' }}>
          <div>{t('admin.payments.col_client')}</div>
          <div>{t('admin.payments.col_type')}</div>
          <div>{t('admin.payments.col_date')}</div>
          <div style={{ textAlign: 'right' }}>{t('admin.payments.col_amount')}</div>
          <div style={{ textAlign: 'right' }}>{t('admin.payments.col_actions')}</div>
        </div>
        {rows.map((iv, i) => {
          const st = STATUS_COLORS[iv.status] ?? STATUS_COLORS.PENDING
          return (
            <div key={iv.id} style={{ display: 'grid', gridTemplateColumns: SECTION_COLS, gap: 16, padding: '13px 20px', borderBottom: i < rows.length - 1 ? '1px solid var(--app-border)' : 'none', alignItems: 'center' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--app-ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{iv.projectName}</div>
                <div style={{ fontSize: 12, color: 'var(--app-ink2)', marginTop: 2 }}><span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{iv.invoiceNumber}</span></div>
                <PeriodInvoiceDetails invoice={iv} t={t} />
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--app-ink)' }}>{invoiceTypeLabel(iv, getKindLabel(iv.kind), getKindLabel(iv.kind))}</div>
              <div style={{ fontSize: 12.5, color: 'var(--app-ink2)' }}>{formatDate(iv.paidAt ?? iv.dueAt ?? iv.createdAt)}</div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--app-ink)', fontVariantNumeric: 'tabular-nums' }}>{formatMoney(iv.amount, iv.currency)}</span>
                <div style={{ marginTop: 2 }}><span style={{ padding: '2px 8px', background: st.bg, color: st.color, borderRadius: 6, fontSize: 11, fontWeight: 600 }}>{getStatusLabel(iv.status)}</span></div>
                <TransferClaimInfo invoice={iv} t={t} />
              </div>
              <div style={{ textAlign: 'right' }}>
                <MarkAsPaidButton
                  invoice={iv}
                  currency={iv.currency}
                  project={`${iv.projectCode} "${iv.projectName}"`}
                  customer={iv.customerName}
                  onChanged={onChanged}
                  t={t}
                />
                {iv.status === 'AWAITING_CONFIRMATION' && (
                  <div style={{ marginTop: 6 }}>
                    <RejectTransferButton invoice={iv} onChanged={onChanged} t={t} />
                  </div>
                )}
                <div className="mt-1.5 empty:hidden">
                  <VoidInvoiceButton invoice={iv} onChanged={onChanged} t={t} />
                </div>
                {iv.status === 'PAID' && (
                  <span className="text-xs text-(--app-ink2)">{paidMethodLabel(iv, t)}</span>
                )}
                {isPaidAfterCancel(iv) && (
                  <div className="text-xs font-semibold text-red-600">{t('admin.payments.paidAfterCancel')}</div>
                )}
              </div>
            </div>
          )
        })}
        </div>
        </div>
      )}
    </Card>
  )
}

export function ScreenAdminPayments({ t }: { t: TFn }) {
  const { data: invoices, loading, error, refetch } = useAsync(adminApi.invoices)
  const [status, setStatus] = useState<InvoiceStatus | ''>('')

  // A reload keeps the table (and an open dialog) on screen.
  if (loading && !invoices) return <Spinner t={t} />
  if (error) {
    return <LoadError t={t} message={t('invoicePaid.loadError')} onRetry={refetch} />
  }

  const list: InvoiceResponse[] = invoices ?? []
  const paid = list.filter((i) => i.status === 'PAID')
  const open = list.filter(isUnpaidInvoice)
  const history = list.filter((i) => !isUnpaidInvoice(i))
  // The filter narrows the lists only; the totals above stay about everything.
  const shown = (rows: InvoiceResponse[]) => (status ? rows.filter((i) => i.status === status) : rows)
  const overdue = list.filter((i) => i.status === 'OVERDUE')
  const collected = formatTotals(sumByCurrency(paid, (i) => i.amount))
  const outstanding = formatTotals(sumByCurrency(open, (i) => i.amount))

  const kpis = [
    { label: t('admin.payments.kpi_collected'), value: collected, sub: t('admin.payments.kpi_collected_sub', { n: paid.length }) },
    { label: t('admin.payments.kpi_outstanding'), value: outstanding, sub: t('admin.payments.kpi_outstanding_sub', { n: open.length }) },
    { label: t('admin.payments.kpi_overdue'), value: overdue.length, sub: overdue.length ? formatTotals(sumByCurrency(overdue, (i) => i.amount)) : t('admin.payments.kpi_overdue_none') },
  ]

  return (
    <div className="rsp-page">
      <p style={{ margin: '0 0 18px', fontSize: 14, color: 'var(--app-ink2)' }}>{t('admin.payments.sub')}</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 18 }}>
        {kpis.map((s, i) => (
          <Card key={i} pad={18}>
            <div style={{ fontSize: 12, color: 'var(--app-ink3)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 8 }}>{s.label}</div>
            <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.025em', color: 'var(--app-ink)' }}>{s.value}</div>
            <div style={{ fontSize: 12, color: 'var(--app-ink3)', marginTop: 2 }}>{s.sub}</div>
          </Card>
        ))}
      </div>

      <label className="mb-3 flex flex-wrap items-center gap-2 text-[13px] font-semibold text-(--app-ink)">
        {t('swift.admin.filter')}
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as InvoiceStatus | '')}
          className="rounded-lg border border-(--app-border) bg-(--app-surface) px-3 py-2 font-[inherit] text-[13px] text-(--app-ink)"
        >
          <option value="">{t('swift.admin.filterAll')}</option>
          {(Object.keys(INVOICE_STATUS_KEYS) as InvoiceStatus[]).map((s) => (
            <option key={s} value={s}>
              {t(`admin.payments.${INVOICE_STATUS_KEYS[s]}`)}
            </option>
          ))}
        </select>
      </label>

      <Section t={t} title={t('admin.payments.section_pending')} rows={shown(open)} onChanged={refetch} />
      <Section t={t} title={t('admin.payments.section_history')} rows={shown(history)} onChanged={refetch} />
    </div>
  )
}

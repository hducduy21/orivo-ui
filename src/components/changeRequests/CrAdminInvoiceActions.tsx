import { adminApi } from '../../api/admin'
import type { ChangeRequestDetail, ChangeRequestInvoice } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { useAsync } from '../../hooks/useAsync'
import { MarkAsPaidButton } from '../invoices/MarkAsPaidButton'
import { RejectTransferButton } from '../invoices/RejectTransferButton'
import { TransferClaimInfo } from '../invoices/TransferClaimInfo'

interface Props {
  invoice: ChangeRequestInvoice
  cr: ChangeRequestDetail
  onChanged: () => void
  t: TFn
}

/** Admin actions of a CR invoice. The CR payload has no transfer claim, so it is read from the invoice list. */
export function CrAdminInvoiceActions({ invoice, cr, onChanged, t }: Props) {
  const mayHaveClaim = invoice.status === 'AWAITING_CONFIRMATION' || invoice.status === 'CANCELLED'
  const { data, error, refetch } = useAsync(adminApi.invoices, [invoice.status], {
    enabled: mayHaveClaim,
  })
  const full = data?.find((i) => i.id === invoice.id)

  function changed() {
    refetch()
    onChanged()
  }

  return (
    <>
      {mayHaveClaim && error !== null && !data && (
        <span role="alert" className="text-[13px] text-red-600">
          {t('invoicePaid.loadError')}{' '}
          <button
            type="button"
            onClick={refetch}
            className="cursor-pointer border-0 bg-transparent p-0 font-[inherit] font-semibold text-(--blue-600) underline"
          >
            {t('common.retry')}
          </button>
        </span>
      )}
      {full && <TransferClaimInfo invoice={full} t={t} />}
      <MarkAsPaidButton
        invoice={{ ...full, ...invoice }}
        currency={cr.currency}
        project={`${cr.projectCode} "${cr.projectName}" · ${cr.code}`}
        onChanged={changed}
        t={t}
      />
      <RejectTransferButton invoice={invoice} onChanged={changed} t={t} />
    </>
  )
}

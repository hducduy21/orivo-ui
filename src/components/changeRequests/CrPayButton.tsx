import { useState } from 'react'
import { invoicesApi } from '../../api/invoices'
import { useAsync } from '../../hooks/useAsync'
import type { TFn } from '../../data/i18n'
import { canPayByPayOs } from '../../data/payment'
import { PayOsModal } from '../PayOsModal'

/**
 * Pay action of a CR invoice. The CR payload has no payment quote, so it is read from the
 * invoice list (US-131).
 */
export function CrPayButton({
  invoiceId,
  onPaid,
  t,
}: {
  invoiceId: string
  onPaid: () => void
  t: TFn
}) {
  const [paying, setPaying] = useState(false)
  const { data, error, refetch } = useAsync(invoicesApi.list)
  const invoice = data?.find((i) => i.id === invoiceId)

  if (error !== null && !data)
    return (
      <span role="alert" className="text-[13px] text-(--accent-rose)">
        {t('pay.errors.options')}{' '}
        <button
          type="button"
          onClick={refetch}
          className="cursor-pointer border-0 bg-transparent p-0 font-[inherit] font-semibold text-(--blue-600) underline"
        >
          {t('common.retry')}
        </button>
      </span>
    )

  return (
    <>
      {canPayByPayOs(invoice) && (
        <button
          type="button"
          onClick={() => setPaying(true)}
          className="cursor-pointer rounded-md border-0 bg-(--blue-600) px-3 py-1.5 text-xs font-semibold text-white"
        >
          {t('pay.payBtn')}
        </button>
      )}
      {paying && (
        <PayOsModal
          invoiceId={invoiceId}
          invoice={invoice}
          t={t}
          onClose={() => setPaying(false)}
          onPaid={onPaid}
        />
      )}
    </>
  )
}

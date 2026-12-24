import { useState } from 'react'
import { invoicesApi } from '../../api/invoices'
import { useAsync } from '../../hooks/useAsync'
import type { TFn } from '../../data/i18n'
import { returnReason } from '../../data/invoiceStatus'
import { payMethodOf } from '../../data/payment'
import type { PayMethod } from '../../data/payment'
import { PayOsModal } from '../PayOsModal'
import { SwiftModal } from '../payments/SwiftModal'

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
  // The method is fixed when the dialog opens, so a reload cannot swap dialogs.
  const [paying, setPaying] = useState<PayMethod | null>(null)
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

  const method = payMethodOf(invoice)
  const reason = returnReason(invoice)

  function changed() {
    refetch()
    onPaid()
  }

  return (
    <>
      {reason && (
        <span role="status" className="w-full whitespace-pre-wrap text-[13px] wrap-anywhere">
          {t('swift.pay.returned', { reason })}
        </span>
      )}
      {method && (
        <button
          type="button"
          onClick={() => setPaying(method)}
          className="cursor-pointer rounded-md border-0 bg-(--blue-600) px-3 py-1.5 text-xs font-semibold text-white"
        >
          {t(method === 'swift' ? 'swift.pay.button' : 'pay.payBtn')}
        </button>
      )}
      {paying === 'payos' && (
        <PayOsModal
          invoiceId={invoiceId}
          invoice={invoice}
          t={t}
          onClose={() => setPaying(null)}
          onPaid={onPaid}
        />
      )}
      {paying === 'swift' && invoice && (
        <SwiftModal invoice={invoice} t={t} onClose={() => setPaying(null)} onChanged={changed} />
      )}
    </>
  )
}

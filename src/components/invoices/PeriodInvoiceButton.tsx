import { useState } from 'react'
import type { TFn } from '../../data/i18n'
import { primaryButton } from '../changeRequests/ActionDialog'
import { PeriodInvoiceDialog } from './PeriodInvoiceDialog'

interface Props {
  projectId: string
  pointRate: number
  currency: string
  onCreated: () => void
  t: TFn
}

/** Opens the period invoice form; each opening is a new form with its own request id. */
export function PeriodInvoiceButton({ t, ...props }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={primaryButton} onClick={() => setOpen(true)}>
        {t('period.create.button')}
      </button>
      {open && <PeriodInvoiceDialog t={t} {...props} onClose={() => setOpen(false)} />}
    </>
  )
}

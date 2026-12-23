import type { TFn } from '../../../data/i18n'
import { Dialog } from '../../ui'

/** Confirm / re-estimate dialog (US-78, G4: no reason field). */
export function PriceDecisionDialog({
  t,
  kind,
  price,
  busy,
  message,
  onConfirm,
  onClose,
}: {
  t: TFn
  kind: 'CONFIRMED' | 'RE_ESTIMATE' | null
  price: string
  busy: boolean
  /** Replaces the Fixed Price wording (continuous projects, US-137). */
  message?: string
  onConfirm: () => void
  onClose: () => void
}) {
  const reEstimate = kind === 'RE_ESTIMATE'
  return (
    <Dialog
      open={kind !== null}
      onClose={onClose}
      title={t(
        reEstimate ? 'projectDetail.reEstimateDialog.title' : 'projectDetail.confirmDialog.title',
      )}
    >
      <p className="mt-0">
        {message ?? (reEstimate ? t('detail.reEstimateConfirm') : t('detail.confirmPriceConfirm', { price }))}
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className="v2-btn v2-btn-secondary" onClick={onClose}>
          {t(
            reEstimate
              ? 'projectDetail.reEstimateDialog.cancel'
              : 'projectDetail.confirmDialog.cancel',
          )}
        </button>
        <button type="button" disabled={busy} className="v2-btn v2-btn-solid" onClick={onConfirm}>
          {t(reEstimate ? 'projectDetail.reEstimateDialog.confirm' : 'detail.confirmPrice')}
        </button>
      </div>
    </Dialog>
  )
}

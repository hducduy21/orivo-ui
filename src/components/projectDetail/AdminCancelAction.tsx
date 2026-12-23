import { useState } from 'react'
import { adminApi } from '../../api/admin'
import type { ProjectDetailResponse } from '../../api/types'
import { isContinuous } from '../../data/continuous'
import type { TFn } from '../../data/i18n'
import { useAsync } from '../../hooks/useAsync'
import { dangerButton, secondaryButton } from '../changeRequests/ActionDialog'
import { ProjectReasonDialog } from './ProjectReasonDialog'

interface Props {
  project: ProjectDetailResponse
  t: TFn
  busy: boolean
  onDone: () => void
  onError: (err: unknown) => void
}

/** Admin: cancel an ACTIVE or PAUSED project, final (US-125). */
export function AdminCancelAction({ project: p, t, busy, onDone, onError }: Props) {
  const [open, setOpen] = useState(false)
  const allowed = p.status === 'ACTIVE' || p.status === 'PAUSED'
  const continuous = isContinuous(p)
  // Read on open, so the dialog counts the transfers reported up to now (US-134). A continuous
  // project keeps its period invoices (US-141), so there is nothing to count.
  const invoices = useAsync(adminApi.invoices, [], { enabled: open && !continuous })
  const unconfirmed = (invoices.data ?? []).filter(
    (i) => i.projectCode === p.code && i.status === 'AWAITING_CONFIRMATION',
  ).length

  function close(then?: () => void) {
    setOpen(false)
    then?.()
  }

  return (
    <>
      {allowed && (
        <button
          type="button"
          className={`${secondaryButton} text-red-600!`}
          disabled={busy}
          onClick={() => setOpen(true)}
        >
          {t('projectCancel.action')}
        </button>
      )}
      {open && (
        <ProjectReasonDialog
          t={t}
          title={t('projectCancel.title', { name: p.name })}
          body={t(continuous ? 'continuous.cancel.body' : 'projectCancel.body')}
          submitLabel={t('projectCancel.action')}
          submitClass={dangerButton}
          onSubmit={(reason) => adminApi.cancelProject(p.id, reason)}
          onDone={() => close(onDone)}
          onError={(err) => close(() => onError(err))}
          onDismiss={() => close()}
          submitDisabled={invoices.loading}
        >
          {invoices.loading ? (
            <p role="status" className="m-0 text-[13px] text-(--app-ink3)">
              {t('projectCancel.unconfirmedLoading')}
            </p>
          ) : invoices.error !== null ? (
            <p role="alert" className="m-0 text-[13px] font-semibold text-red-600">
              {t('projectCancel.unconfirmedError')}
            </p>
          ) : unconfirmed > 0 ? (
            <p role="alert" className="m-0 text-[13px] font-semibold text-red-600">
              {t('projectCancel.unconfirmed', { n: unconfirmed })}
            </p>
          ) : null}
        </ProjectReasonDialog>
      )}
    </>
  )
}

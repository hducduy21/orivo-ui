import { useState } from 'react'
import { adminApi } from '../../api/admin'
import type { ProjectDetailResponse } from '../../api/types'
import type { TFn } from '../../data/i18n'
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
          body={t('projectCancel.body')}
          submitLabel={t('projectCancel.action')}
          submitClass={dangerButton}
          onSubmit={(reason) => adminApi.cancelProject(p.id, reason)}
          onDone={() => close(onDone)}
          onError={(err) => close(() => onError(err))}
          onDismiss={() => close()}
        />
      )}
    </>
  )
}

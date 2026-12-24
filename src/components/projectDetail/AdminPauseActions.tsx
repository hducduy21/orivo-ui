import { useState } from 'react'
import { adminApi } from '../../api/admin'
import type { ProjectDetailResponse } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { primaryButton, secondaryButton } from '../changeRequests/ActionDialog'
import { ProjectReasonDialog } from './ProjectReasonDialog'

interface Props {
  project: ProjectDetailResponse
  t: TFn
  busy: boolean
  onDone: () => void
  onError: (err: unknown) => void
}

/** Admin: pause an ACTIVE project or resume a PAUSED one (US-124). */
export function AdminPauseActions({ project: p, t, busy, onDone, onError }: Props) {
  // Kept from the click, so a refetch cannot turn an open "pause" dialog into "resume".
  const [open, setOpen] = useState<'pause' | 'resume' | null>(null)
  const action = p.status === 'ACTIVE' ? 'pause' : p.status === 'PAUSED' ? 'resume' : null

  function close(then?: () => void) {
    setOpen(null)
    then?.()
  }

  return (
    <>
      {action && (
        <button
          type="button"
          className={action === 'pause' ? secondaryButton : primaryButton}
          disabled={busy}
          onClick={() => setOpen(action)}
        >
          {t(`pause.${action}`)}
        </button>
      )}
      {open && (
        <ProjectReasonDialog
          t={t}
          title={t(`pause.${open}Title`, { name: p.name })}
          body={t(`pause.${open}Body`)}
          submitLabel={t(`pause.${open}`)}
          onSubmit={(reason) =>
            open === 'pause'
              ? adminApi.pauseProject(p.id, reason)
              : adminApi.resumeProject(p.id, reason)
          }
          onDone={() => close(onDone)}
          onError={(err) => close(() => onError(err))}
          onDismiss={() => close()}
        />
      )}
    </>
  )
}

import axios from 'axios'
import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import { changeRequestsApi } from '../../../api/changeRequests'
import type { ChangeRequestDetail } from '../../../api/types'
import {
  appendixWaitingStep,
  canSignAppendix,
  crActionError,
  isStaleCrError,
} from '../../../data/changeRequestActions'
import type { TFn } from '../../../data/i18n'
import { isCrFrozen } from '../../../data/projectPause'
import { useAsync } from '../../../hooks/useAsync'
import { AppendixGeneration } from '../../changeRequests/AppendixGeneration'
import { AppendixIdentity } from '../../changeRequests/AppendixIdentity'
import { AppendixOrivoSign } from '../../changeRequests/AppendixOrivoSign'
import { AppendixSection } from '../../changeRequests/AppendixSection'
import { AppendixSignSuccess } from '../../changeRequests/AppendixSignSuccess'
import { AppendixSigning } from '../../changeRequests/AppendixSigning'
import { LoadError } from '../../LoadError'
import { Card } from '../../shared'

interface Props {
  crId: string
  projectId: string
  area: 'app' | 'admin'
  t: TFn
  /** An action changed the CR: reload the document list and the project. */
  onChanged: () => void
}

/** One CR appendix of the Contract tab: its PDF and the signing actions of that document (US-61). */
export function AppendixDocumentPane({ crId, projectId, area, t, onChanged }: Props) {
  const { data, loading, errorCause, refetch } = useAsync(() => changeRequestsApi.get(crId), [crId])
  const [updated, setUpdated] = useState<{
    base: ChangeRequestDetail | null
    cr: ChangeRequestDetail
  } | null>(null)
  const [failure, setFailure] = useState('')
  // BUG-127: success panel in place of the signing form once the owner signed here.
  const [signed, setSigned] = useState(false)
  const latest = updated && updated.base === data ? updated.cr : data
  const cr = latest?.id === crId ? latest : null

  if (loading && !cr) {
    return (
      <div role="status" className="p-6 text-center text-[13px] text-(--app-ink3)">
        {t('common.loading')}
      </div>
    )
  }
  if (errorCause || !cr) {
    const gone = axios.isAxiosError(errorCause) && errorCause.response?.status === 404
    return (
      <Card pad={0}>
        <LoadError
          t={t}
          message={t(gone ? 'cr.detail.notFound' : 'contractDocs.appendixError')}
          onRetry={refetch}
        />
      </Card>
    )
  }

  const allowed = cr.status === 'ACTIVE' && !isCrFrozen(cr)
  const waitingStep = area === 'app' && allowed ? appendixWaitingStep(cr) : null
  const actions = {
    t,
    cr,
    reloading: loading,
    onReload: () => {
      refetch()
      onChanged()
    },
    onStart: () => setFailure(''),
    onUpdated: (next: ChangeRequestDetail) => {
      setUpdated({ base: data, cr: next })
      // The appendix is generated after the action commits: the response can be one step behind.
      if (next.step === 'CONFIRM_CONTRACT_GENERATING') refetch()
      onChanged()
    },
    onError: (err: unknown) => {
      setFailure(crActionError(err, t))
      if (isStaleCrError(err)) {
        refetch()
        onChanged()
      }
    },
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {failure && (
        <div
          role="alert"
          className="rounded-lg border border-red-600 bg-(--app-surface) px-3.5 py-2.5 text-[13px] text-red-600"
        >
          {failure}
        </div>
      )}
      {cr.projectCancelled && (
        <div
          role="note"
          className="rounded-lg border border-(--accent-amber) bg-(--app-surface) px-3.5 py-2.5 text-[13px] text-(--app-ink)"
        >
          {t('cr.detail.frozen')}
        </div>
      )}
      {cr.projectStatus === 'PAUSED' && (
        <div
          role="note"
          className="rounded-lg border border-(--accent-amber) bg-(--app-surface) px-3.5 py-2.5 text-[13px] text-(--app-ink)"
        >
          {t('pause.crNote')}
        </div>
      )}
      {allowed && (
        <AppendixGeneration
          {...actions}
          admin={area === 'admin'}
          onRefresh={() => {
            refetch()
            onChanged()
          }}
        />
      )}
      {area === 'admin' && (
        <Fragment key={cr.id}>
          <AppendixIdentity key={`identity-${cr.id}`} {...actions} />
          <AppendixOrivoSign key={`orivo-${cr.id}`} {...actions} />
        </Fragment>
      )}
      {waitingStep && (
        <div
          role="status"
          className="rounded-lg border border-(--app-border) bg-(--app-surface) px-4 py-3 text-sm font-semibold text-(--app-ink)"
        >
          {t(`step.${waitingStep}`)}
        </div>
      )}
      {cr.appendixAvailable ? (
        <AppendixSection
          key={[cr.id, cr.appendixGeneratedAt, cr.customerSignedAt, cr.orivoSignedAt].join('|')}
          cr={cr}
          t={t}
          aside={
            area === 'app' && signed
              ? () => <AppendixSignSuccess cr={cr} t={t} />
              : area === 'app' && allowed && canSignAppendix(cr)
                ? (viewable) => (
                    <AppendixSigning
                      viewable={viewable}
                      {...actions}
                      onSigned={() => setSigned(true)}
                    />
                  )
                : undefined
          }
        />
      ) : null}
      <Link
        to={`/${area}/projects/${projectId}/change-requests/${cr.id}`}
        className="text-[13px] font-semibold text-(--blue-600) compact:flex compact:min-h-11 compact:items-center"
      >
        {t('contractDocs.openCr', { code: cr.code })}
      </Link>
    </div>
  )
}

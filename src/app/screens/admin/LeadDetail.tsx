import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import axios from 'axios'
import { adminLeadsApi } from '../../../api/leads'
import { LeadForm } from '../../../components/leads/LeadForm'
import { LeadData } from '../../../components/leads/LeadData'
import { LeadSharePanel } from '../../../components/leads/LeadSharePanel'
import { LeadStatusBadge } from '../../../components/leads/LeadStatusBadge'
import { LoadError } from '../../../components/LoadError'
import { Button } from '../../../components/shared'
import type { ProjectLeadDetail, ProjectLeadRequest } from '../../../api/types'
import { leadToForm } from '../../../data/leadForm'
import { errorCodeOf } from '../../../data/authRules'
import { isLeadClosed } from '../../../data/leadState'
import type { TFn } from '../../../data/i18n'
import { parseServerDate } from '../../../data/serverDate'
import { formatUiDate, getTypeLabel } from '../../../data/utils'
import { useAsync } from '../../../hooks/useAsync'

export function ScreenAdminLeadDetail({ t }: { t: TFn }) {
  const { id = '' } = useParams()
  // Keyed by id: moving to another lead starts with fresh edit state.
  return <LeadDetail key={id} id={id} t={t} />
}

function LeadDetail({ id, t }: { id: string; t: TFn }) {
  const { data, loading, error, errorCause, refetch } = useAsync(() => adminLeadsApi.get(id), [id])
  /** The response of the last change, newer than `data`. */
  const [changed, setChanged] = useState<ProjectLeadDetail | null>(null)
  const [editing, setEditing] = useState(false)
  const [focusField, setFocusField] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const lead = changed ?? data

  function reload() {
    setChanged(null)
    refetch()
  }

  function apply(next: ProjectLeadDetail) {
    setChanged(next)
    setEditing(false)
  }

  /** 409: claimed or cancelled meanwhile; show the current state, read only. */
  function closedMeanwhile(err: unknown): boolean {
    if (!axios.isAxiosError(err) || err.response?.status !== 409) return false
    const code = errorCodeOf(err)
    if (code === 'PROJECT_LEAD_LINK_REQUIRED' || code === 'MAIL_NOT_AVAILABLE') return false
    setMessage({ ok: false, text: t('leads.closedChanged') })
    setEditing(false)
    reload()
    return true
  }

  async function save(request: ProjectLeadRequest) {
    setMessage(null)
    try {
      const result = await adminLeadsApi.update(id, request)
      if (!result.success || !result.data) throw new Error(result.message)
      apply(result.data)
      setMessage({ ok: true, text: t('leads.saved') })
    } catch (err) {
      if (!closedMeanwhile(err)) throw err
    }
  }

  async function cancel() {
    if (!window.confirm(t('leads.cancelConfirm'))) return
    setMessage(null)
    setBusy(true)
    try {
      const result = await adminLeadsApi.cancel(id)
      if (!result.success || !result.data) throw new Error(result.message)
      apply(result.data)
    } catch (err) {
      if (!closedMeanwhile(err)) setMessage({ ok: false, text: t('leads.cancelFailed') })
    } finally {
      setBusy(false)
    }
  }

  const back = (
    <Link
      to="/admin/leads"
      className="mb-3 inline-block text-[13px] font-semibold text-(--blue-600)"
    >
      {t('leads.back')}
    </Link>
  )
  const status = axios.isAxiosError(errorCause) ? errorCause.response?.status : undefined

  if (!lead) {
    return (
      <div className="rsp-page-md">
        {back}
        {loading ? (
          <div className="p-20 text-center text-(--app-ink3)">{t('common.loading')}</div>
        ) : status === 404 || status === 400 ? (
          <p role="alert" className="text-[14px] text-(--app-ink2)">
            {t('leads.notFound')}
          </p>
        ) : (
          error && <LoadError t={t} message={t('leads.loadFailed')} onRetry={reload} />
        )}
      </div>
    )
  }

  const closed = isLeadClosed(lead.status)

  return (
    <div className="rsp-page-md flex flex-col gap-4">
      <div>
        {back}
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="m-0 text-[22px] font-bold break-words text-(--app-ink)">
            {lead.name || t('leads.unnamed', { type: getTypeLabel(lead.type, t) })}
          </h2>
          <LeadStatusBadge status={lead.status} t={t} />
          {!closed && !editing && (
            <div className="ml-auto flex gap-2">
              <Button
                size="sm"
                kind="secondary"
                onClick={() => {
                  setMessage(null)
                  setFocusField(undefined)
                  setEditing(true)
                }}
                disabled={busy}
              >
                {t('leads.edit')}
              </Button>
              <Button size="sm" kind="secondary" onClick={cancel} disabled={busy}>
                {t('leads.cancelLead')}
              </Button>
            </div>
          )}
        </div>
        <p className="m-0 mt-1 text-[12.5px] text-(--app-ink2)">
          {t(`leads.source.${lead.source}`)} · {t('leads.createdAt')}{' '}
          {formatUiDate(parseServerDate(lead.createdAt), t)}
          {lead.createdByName && ` ${t('leads.createdBy', { name: lead.createdByName })}`}
        </p>
      </div>

      {message && (
        <div
          role={message.ok ? 'status' : 'alert'}
          className={`text-[13px] ${message.ok ? 'text-emerald-700' : 'text-red-600'}`}
        >
          {message.text}
        </div>
      )}
      {lead.status === 'CLAIMED' && (
        <div className="rounded-lg border border-(--app-border) p-3.5 text-[13.5px] text-(--app-ink)">
          {t('leads.claimedNotice', {
            name: lead.claimedByName ?? '',
            email: lead.claimedByEmail ?? '',
          })}{' '}
          {lead.projectId && (
            <Link
              to={`/admin/projects/${lead.projectId}`}
              className="font-semibold text-(--blue-600)"
            >
              {t('leads.openProject', { code: lead.projectCode ?? '' })}
            </Link>
          )}
        </div>
      )}
      {lead.status === 'CANCELLED' && (
        <div className="rounded-lg border border-(--app-border) p-3.5 text-[13.5px] text-(--app-ink)">
          {t('leads.cancelledNotice')}
        </div>
      )}

      {!closed && !editing && (
        <LeadSharePanel
          lead={lead}
          t={t}
          onChanged={(next) => {
            setMessage(null)
            setChanged(next)
          }}
          onConflict={closedMeanwhile}
          onFix={(field) => {
            setFocusField(field)
            setEditing(true)
          }}
        />
      )}

      {editing && !closed ? (
        <LeadForm
          initial={leadToForm(lead)}
          requireDescription={lead.status === 'SHARED'}
          focusField={focusField}
          submitLabel={t('leads.saveChanges')}
          onSubmit={save}
          onCancel={() => setEditing(false)}
          t={t}
        />
      ) : (
        <LeadData lead={lead} t={t} />
      )}
    </div>
  )
}

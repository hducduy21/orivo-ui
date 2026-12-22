import { Link, useParams } from 'react-router-dom'
import axios from 'axios'
import { adminLeadsApi } from '../../../api/leads'
import { LeadData } from '../../../components/leads/LeadData'
import { LeadStatusBadge } from '../../../components/leads/LeadStatusBadge'
import { LoadError } from '../../../components/LoadError'
import type { TFn } from '../../../data/i18n'
import { parseServerDate } from '../../../data/serverDate'
import { formatUiDate, getTypeLabel } from '../../../data/utils'
import { useAsync } from '../../../hooks/useAsync'

export function ScreenAdminLeadDetail({ t }: { t: TFn }) {
  const { id = '' } = useParams()
  const {
    data: lead,
    loading,
    error,
    errorCause,
    refetch,
  } = useAsync(() => adminLeadsApi.get(id), [id])

  const back = (
    <Link
      to="/admin/leads"
      className="mb-3 inline-block text-[13px] font-semibold text-(--blue-600)"
    >
      {t('leads.back')}
    </Link>
  )
  const status = axios.isAxiosError(errorCause) ? errorCause.response?.status : undefined

  if (!lead || lead.id !== id) {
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
          error && <LoadError t={t} message={t('leads.loadFailed')} onRetry={refetch} />
        )}
      </div>
    )
  }

  return (
    <div className="rsp-page-md flex flex-col gap-4">
      <div>
        {back}
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="m-0 text-[22px] font-bold break-words text-(--app-ink)">
            {lead.name || t('leads.unnamed', { type: getTypeLabel(lead.type, t) })}
          </h2>
          <LeadStatusBadge status={lead.status} t={t} />
        </div>
        <p className="m-0 mt-1 text-[12.5px] text-(--app-ink2)">
          {t(`leads.source.${lead.source}`)} · {t('leads.createdAt')}{' '}
          {formatUiDate(parseServerDate(lead.createdAt), t)}
          {lead.createdByName && ` ${t('leads.createdBy', { name: lead.createdByName })}`}
        </p>
      </div>
      <LeadData lead={lead} t={t} />
    </div>
  )
}

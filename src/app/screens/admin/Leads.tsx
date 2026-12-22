import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { adminLeadsApi } from '../../../api/leads'
import type { ProjectLeadSource, ProjectLeadStatus } from '../../../api/types'
import { LeadStatusBadge } from '../../../components/leads/LeadStatusBadge'
import { inputClass } from '../../../components/leads/leadControls'
import { LoadError } from '../../../components/LoadError'
import { Button, Card } from '../../../components/shared'
import type { TFn } from '../../../data/i18n'
import { parseServerDate } from '../../../data/serverDate'
import { formatUiDate, getTypeLabel } from '../../../data/utils'
import { useAsync } from '../../../hooks/useAsync'

const STATUSES: ProjectLeadStatus[] = ['NEW', 'DRAFT', 'SHARED', 'CLAIMED', 'CANCELLED']
const SOURCES: ProjectLeadSource[] = ['ADMIN', 'WEBSITE']
const LEADS_PAGE_SIZE = 20
const SEARCH_DEBOUNCE_MS = 300

/** Admin lead list (US-101). Filters, search and page live in the URL query. */
export function ScreenAdminLeads({ t }: { t: TFn }) {
  const [params, setParams] = useSearchParams()
  const status = STATUSES.find((s) => s === params.get('status'))
  const source = SOURCES.find((s) => s === params.get('source'))
  const q = (params.get('q') ?? '').slice(0, 255)
  const page = Math.max(1, Math.floor(Number(params.get('page'))) || 1)

  /** Any filter change returns to page 1. */
  function update(key: string, value: string) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        if (key !== 'page') next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  const [search, setSearch] = useState(q)
  // Back/forward changes the URL: show its value in the box (adjust state during render).
  const [seenQ, setSeenQ] = useState(q)
  if (q !== seenQ) {
    setSeenQ(q)
    if (search.trim() !== q) setSearch(q)
  }
  useEffect(() => {
    if (search.trim() === q) return
    const timer = setTimeout(() => update('q', search.trim()), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `update` only wraps the stable setter
  }, [search, q])

  const { data, loading, error, refetch } = useAsync(
    () =>
      adminLeadsApi.list({
        status,
        source,
        q: q || undefined,
        page: page - 1,
        size: LEADS_PAGE_SIZE,
      }),
    [status, source, q, page],
  )
  const filtered = !!(status || source || q)
  const items = data?.items ?? []
  const pages = data?.totalPages ?? 0

  return (
    <div className="rsp-page">
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <input
          type="search"
          aria-label={t('leads.search')}
          placeholder={t('leads.search')}
          className={`${inputClass} max-w-[280px]`}
          maxLength={255}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label={t('leads.filterStatus')}
          className={`${inputClass} w-auto!`}
          value={status ?? ''}
          onChange={(e) => update('status', e.target.value)}
        >
          <option value="">{t('leads.allStatuses')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`leads.status.${s}`)}
            </option>
          ))}
        </select>
        <select
          aria-label={t('leads.filterSource')}
          className={`${inputClass} w-auto!`}
          value={source ?? ''}
          onChange={(e) => update('source', e.target.value)}
        >
          <option value="">{t('leads.allSources')}</option>
          {SOURCES.map((s) => (
            <option key={s} value={s}>
              {t(`leads.source.${s}`)}
            </option>
          ))}
        </select>
        <Link to="/admin/leads/new" className="ml-auto">
          <Button size="sm">{t('leads.create')}</Button>
        </Link>
      </div>

      {loading ? (
        <div className="p-20 text-center text-(--app-ink3)">{t('common.loading')}</div>
      ) : error ? (
        <LoadError t={t} message={t('leads.loadFailed')} onRetry={refetch} />
      ) : (
        <Card pad={0}>
          {items.length === 0 ? (
            <p className="m-0 px-5 py-10 text-center text-[14px] text-(--app-ink3)">
              {filtered ? t('leads.noMatch') : t('leads.empty')}
            </p>
          ) : (
            <ul className="m-0 list-none p-0">
              {items.map((lead) => (
                <li key={lead.id} className="border-b border-(--app-border) last:border-b-0">
                  <Link
                    to={`/admin/leads/${lead.id}`}
                    className="admin-project-row grid grid-cols-1 gap-1 px-5 py-3.5 text-[13px] text-(--app-ink2) no-underline md:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_90px_120px_110px] md:items-center md:gap-4"
                  >
                    <span className="min-w-0 text-[14px] font-semibold break-words text-(--app-ink)">
                      {lead.name || t('leads.unnamed', { type: getTypeLabel(lead.type, t) })}
                    </span>
                    <span className="min-w-0 break-words">
                      {[lead.contactName, lead.contactEmail, lead.contactPhone]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                    <span>{t(`leads.source.${lead.source}`)}</span>
                    <span>
                      <LeadStatusBadge status={lead.status} t={t} />
                    </span>
                    <span>{formatUiDate(parseServerDate(lead.createdAt), t)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {!loading && !error && (pages > 1 || page > 1) && (
        <nav
          aria-label={t('leads.pagination')}
          className="mt-3 flex items-center justify-end gap-3"
        >
          <Button
            kind="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => update('page', String(page - 1))}
          >
            {t('leads.prevPage')}
          </Button>
          <span className="text-[13px] text-(--app-ink2)">
            {t('leads.pageOf', { page, pages: Math.max(pages, 1) })}
          </span>
          <Button
            kind="secondary"
            size="sm"
            disabled={page >= pages}
            onClick={() => update('page', String(page + 1))}
          >
            {t('leads.nextPage')}
          </Button>
        </nav>
      )}
    </div>
  )
}

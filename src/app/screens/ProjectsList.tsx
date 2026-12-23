import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Card,
  EmptyState,
  Pill,
  ProgressBar,
  Skeleton,
  Table,
  TableCaption,
  Tabs,
} from '../../components/ui'
import { LoadError } from '../../components/LoadError'
import { useAsync } from '../../hooks/useAsync'
import { useIsCompact } from '../../hooks/useIsCompact'
import { projectsApi } from '../../api/projects'
import type { ProjectSummaryResponse } from '../../api/types'
import { formatMoney } from '../../data/money'
import {
  filterCounts,
  filterProjects,
  nextActionOf,
  STAGE_TONE,
} from '../../data/projectNextAction'
import type { ProjectFilter } from '../../data/projectNextAction'
import { displayProgress, stageFromStep } from '../../data/projectStep'
import { getTypeLabel } from '../../data/utils'
import type { TFn } from '../../data/i18n'
import { ContinuousValue } from '../../components/ContinuousValue'
import { continuousStateText, isContinuous, stageText } from '../../data/continuous'

function ListSkeleton({ t }: { t: TFn }) {
  return (
    <div role="status" aria-label={t('common.loading')} className="flex flex-col gap-4">
      <Skeleton width={200} height={32} />
      <Card padded>
        <Skeleton height={240} />
      </Card>
    </div>
  )
}

function StatusPill({ p, t }: { p: ProjectSummaryResponse; t: TFn }) {
  if (p.status === 'CANCELLED') return <Pill tone="gray">{t('projectStatus.CANCELLED')}</Pill>
  if (p.status === 'PAUSED') return <Pill tone="amber">{t('projectStatus.PAUSED')}</Pill>
  const stage = stageFromStep(p.step)
  return (
    <Pill tone={STAGE_TONE[stage]}>
      {isContinuous(p) ? stageText(p.step, t) : t(`stage.${stage.toLowerCase()}`)}
    </Pill>
  )
}

function ProjectRow({ p, t }: { p: ProjectSummaryResponse; t: TFn }) {
  const cancelled = p.status === 'CANCELLED'
  const action = nextActionOf(p.step, p.status)
  return (
    <tr>
      <th scope="row">
        <Link to={`/app/projects/${p.id}`} className="block min-h-11 font-semibold wrap-anywhere text-v2-ink">
          {p.name}
          <span className="block text-v2-sm font-normal wrap-anywhere text-v2-ink3">
            {p.code}, {getTypeLabel(p.type, t)}
          </span>
        </Link>
      </th>
      <td>
        <StatusPill p={p} t={t} />
      </td>
      <td>
        {cancelled ? (
          <span className="text-v2-sm text-v2-ink3">—</span>
        ) : isContinuous(p) ? (
          <span className="text-v2-sm font-semibold">{continuousStateText(p, t)}</span>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <ProgressBar value={displayProgress(p)} label={`${p.name} ${displayProgress(p)}%`} />
            </div>
            <span className="w-9 text-right text-v2-sm font-semibold tabular-nums">
              {displayProgress(p)}%
            </span>
          </div>
        )}
      </td>
      <td>
        {action.key ? (
          <span className={action.byCustomer ? 'font-semibold text-v2-blueink' : 'text-v2-ink2'}>
            {t(action.key)}
          </span>
        ) : (
          <span className="text-v2-ink3">—</span>
        )}
      </td>
      <td className="text-right font-semibold tabular-nums">
        {isContinuous(p) ? (
          <ContinuousValue project={p} pending={t('projects.awaitingQuote')} t={t} />
        ) : p.price != null ? (
          formatMoney(p.price, p.currency)
        ) : (
          t('projects.awaitingQuote')
        )}
      </td>
    </tr>
  )
}

/** Phone row: the whole card opens the project. Same values as the desktop table row. */
function ProjectCard({ p, t }: { p: ProjectSummaryResponse; t: TFn }) {
  const cancelled = p.status === 'CANCELLED'
  const action = nextActionOf(p.step, p.status)
  return (
    <li className="border-t border-v2-line first:border-t-0">
      <Link to={`/app/projects/${p.id}`} className="block px-4 py-3.5 text-v2-ink">
        <span className="flex items-start gap-3">
          <span className="min-w-0 flex-1 wrap-anywhere">
            <b className="block font-semibold">{p.name}</b>
            <span className="block text-v2-sm text-v2-ink3">
              {p.code}, {getTypeLabel(p.type, t)}
            </span>
          </span>
          <StatusPill p={p} t={t} />
        </span>
        {!cancelled && !isContinuous(p) && (
          <span className="mt-3 flex items-center gap-2.5">
            <span className="flex-1">
              <ProgressBar value={displayProgress(p)} label={`${p.name} ${displayProgress(p)}%`} />
            </span>
            <span className="text-v2-sm font-semibold tabular-nums">{displayProgress(p)}%</span>
          </span>
        )}
        <span className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1">
          <span
            className={`text-v2-sm ${action.key && action.byCustomer ? 'font-semibold text-v2-blueink' : 'text-v2-ink2'}`}
          >
            {action.key ? t(action.key) : '—'}
          </span>
          <span className="ml-auto text-v2-sm font-semibold wrap-anywhere tabular-nums">
            {isContinuous(p) ? (
              <ContinuousValue project={p} pending={t('projects.awaitingQuote')} t={t} />
            ) : p.price != null ? (
              formatMoney(p.price, p.currency)
            ) : (
              t('projects.awaitingQuote')
            )}
          </span>
        </span>
      </Link>
    </li>
  )
}

export function ScreenProjects({ t }: { t: TFn }) {
  const { data: projects, loading, error, refetch } = useAsync(projectsApi.list)
  const [filter, setFilter] = useState<ProjectFilter>('all')
  const compact = useIsCompact()

  if (loading && projects === null) return <ListSkeleton t={t} />

  const list = projects ?? []
  const counts = filterCounts(list)
  const shown = filterProjects(list, filter)
  const tabs = [
    { id: 'all', label: t('projects.filter_all'), n: counts.all },
    { id: 'active', label: t('projects.filter_active'), n: counts.active },
    { id: 'done', label: t('projects.filter_done'), n: counts.done },
  ]

  return (
    <div className="v2-page mx-auto flex w-full max-w-[1280px] flex-col gap-6 p-4 sm:p-6 compact:gap-[18px]">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
        <div className="min-w-[240px] flex-1 compact:min-w-0">
          <h2 className="m-0 text-v2-2xl font-bold tracking-tight text-v2-ink compact:text-[26px]">
            {t('projects.title')}
          </h2>
          <p className="m-0 mt-1.5 text-v2-ink2 compact:hidden">{t('projects.sub')}</p>
        </div>
        <Link to="/app/projects/new" className="v2-btn v2-btn-primary v2-hide-compact">
          {t('nav.newProject')}
        </Link>
      </div>

      <Tabs
        label={t('projects.title')}
        idPrefix="projects"
        value={filter}
        onChange={(id) => setFilter(id as ProjectFilter)}
        items={tabs.map((x) => ({
          id: x.id,
          label: (
            <>
              {x.label}
              <span className="text-v2-xs font-semibold text-v2-ink3">{x.n}</span>
            </>
          ),
        }))}
      />

      <Card role="tabpanel" id={`projects-panel-${filter}`} aria-labelledby={`projects-${filter}`}>
        {error !== null && projects === null ? (
          <LoadError t={t} message={error} onRetry={refetch} />
        ) : shown.length === 0 ? (
          list.length === 0 ? (
            <EmptyState
              title={t('emptyStates.projectsTitle')}
              description={t('emptyStates.projectsMsg')}
              action={
                <Link to="/app/projects/new" className="v2-btn v2-btn-primary">
                  {t('emptyStates.createProject')}
                </Link>
              }
            />
          ) : (
            <EmptyState title={t('common.noProjectsFound')} />
          )
        ) : compact ? (
          <ul aria-label={t('projects.tableLabel')} className="m-0 list-none p-0">
            {shown.map((p) => (
              <ProjectCard key={p.id} p={p} t={t} />
            ))}
          </ul>
        ) : (
          <Table>
            <TableCaption>{t('projects.tableLabel')}</TableCaption>
            <thead>
              <tr>
                <th scope="col" style={{ width: '30%' }}>
                  {t('projects.col_project')}
                </th>
                <th scope="col" style={{ width: '13%' }}>
                  {t('projects.col_stage')}
                </th>
                <th scope="col" style={{ width: '20%' }}>
                  {t('projects.col_progress')}
                </th>
                <th scope="col" style={{ width: '20%' }}>
                  {t('projects.col_next')}
                </th>
                <th scope="col" style={{ width: '17%', textAlign: 'right' }}>
                  {t('projects.col_value')}
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <ProjectRow key={p.id} p={p} t={t} />
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  )
}

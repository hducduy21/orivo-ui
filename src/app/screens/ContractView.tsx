import { Link, useParams } from 'react-router-dom'
import { projectsApi } from '../../api/projects'
import { useAuth } from '../../auth/AuthContext'
import { AccessDenied } from '../../components/AccessDenied'
import { ContractSummary } from '../../components/ContractSummary'
import { LoadError } from '../../components/LoadError'
import { PausedBanner, StatusBanner } from '../../components/projectDetail/header/StatusBanner'
import { ContractWorkspace } from '../../components/projectDetail/ContractWorkspace'
import { isAccessDenied } from '../../data/accessDenied'
import type { TFn } from '../../data/i18n'
import { formatMoney } from '../../data/money'
import { isContinuous, rateText } from '../../data/continuous'
import { useAsync } from '../../hooks/useAsync'
import { useIsCompact } from '../../hooks/useIsCompact'

type Props = { t: TFn; basePath?: '/app' | '/admin' }

/** The contract of a project on its own page. */
export function ScreenContractView({ t, basePath = '/app' }: Props) {
  const { id = '' } = useParams()
  return <ContractView key={id} projectId={id} t={t} basePath={basePath} />
}

function ContractView({ projectId, t, basePath }: Required<Props> & { projectId: string }) {
  const { session } = useAuth()
  const compact = useIsCompact()
  const project = useAsync(() => projectsApi.get(projectId), [projectId])
  const p = project.data

  if (isAccessDenied(project.errorCause)) return <AccessDenied t={t} />

  // Only the owner signs, so the UI v2 two-step signing screen is the customer's.
  const isOwner = session?.role === 'CUSTOMER'
  if (isOwner) {
    const subtitle = [
      p?.contract?.number,
      p?.name && t('sign.subtitleProject', { name: p.name }),
      p?.price != null && t('sign.subtitleValue', { value: formatMoney(p.price, p.currency) }),
      p && isContinuous(p) && p.pointRate != null && rateText(p.pointRate, p.currency, t),
    ]
      .filter(Boolean)
      .join(', ')
    return (
      <div className="v2-page v2-mobile-16 mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-8 pt-8 pb-14 compact:gap-[18px]">
        <div>
          {!compact && <Link
            to={`${basePath}/projects/${projectId}`}
            className="mb-1 inline-flex min-h-11 items-center text-v2-sm font-semibold text-v2-blue no-underline hover:underline"
          >
            {t('contractView.back')}
          </Link>}
          <h2 className="m-0 text-[32px] leading-[1.12] font-bold tracking-[-0.03em] text-balance text-v2-ink compact:text-[22px]">
            {t('sign.title')}
          </h2>
          {subtitle && <p className="m-0 mt-1.5 text-v2-ink2 wrap-anywhere">{subtitle}</p>}
        </div>
        {!p && project.error && (
          <LoadError t={t} message={t('contractView.projectError')} onRetry={project.refetch} />
        )}
        {p?.status === 'PAUSED' && <PausedBanner t={t} info={p.statusInfo} />}
        {p?.status === 'CANCELLED' && (
          <StatusBanner t={t} status={p.status} info={p.statusInfo} />
        )}
        <ContractWorkspace
          projectId={projectId}
          project={p}
          isOwner
          t={t}
          layout="sign"
          onChanged={project.refetch}
        />
      </div>
    )
  }

  return (
    <div className="rsp-page">
      <Link
        to={`${basePath}/projects/${projectId}`}
        className="mb-4 inline-block text-[13px] font-semibold text-(--blue-600) no-underline"
      >
        {t('contractView.back')}
      </Link>
      <h1 className="m-0 mb-3 text-2xl font-bold text-(--app-ink)">{t('contractView.title')}</h1>
      <ContractSummary contract={p?.contract} t={t} className="mb-4" />
      {!p && project.error && (
        <LoadError t={t} message={t('contractView.projectError')} onRetry={project.refetch} />
      )}
      {/* Only the owner or an ADMIN can load the project, so a customer here is the owner. */}
      <ContractWorkspace
        projectId={projectId}
        project={p}
        isOwner={false}
        t={t}
        onChanged={project.refetch}
      />
    </div>
  )
}

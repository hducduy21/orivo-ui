import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { useAsync } from '../../hooks/useAsync'
import { useIsCompact } from '../../hooks/useIsCompact'
import { useShellTitle } from '../shell/mobile/shellTitle'
import { LoadError } from '../../components/LoadError'
import { Card, Skeleton, SkeletonBlock } from '../../components/ui'
import { AccessDenied } from '../../components/AccessDenied'
import { isAccessDenied } from '../../data/accessDenied'
import { projectsApi } from '../../api/projects'
import { changeRequestsApi } from '../../api/changeRequests'
import { useChatWidget } from '../../components/ChatWidgetContext'
import { StatusBanner } from '../../components/projectDetail/header/StatusBanner'
import { ActionBanner } from '../../components/projectDetail/header/ActionBanner'
import { PriceDecisionDialog } from '../../components/projectDetail/header/PriceDecisionDialog'
import { ProjectHeader } from '../../components/projectDetail/header/ProjectHeader'
import { StageCard } from '../../components/projectDetail/header/StageCard'
import { useBannerData } from '../../components/projectDetail/header/useBannerData'
import { isAppendixToSign } from '../../data/contractDocuments'
import { appendicesToSign, bannerFor, payableInvoice } from '../../data/projectBanner'
import type { BannerAction } from '../../data/projectBanner'
import { ChangeRequestsPanel } from '../../components/projectDetail/ChangeRequestsPanel'
import { ContractDocumentsPanel } from '../../components/projectDetail/contract/ContractDocumentsPanel'
import { InfoTab } from '../../components/projectDetail/info/InfoTab'
import { useReferences } from '../../components/projectDetail/info/useReferences'
import { ProgressPanel } from '../../components/projectDetail/ProgressPanel'
import { ProjectDetailTabs } from '../../components/projectDetail/ProjectDetailTabs'
import { useProjectTab } from '../../components/projectDetail/useProjectTab'
import { hiddenTabsFor } from '../../components/projectDetail/tabs'
import { formatMoney } from '../../data/money'
import { continuousErrorText, isContinuous } from '../../data/continuous'
import { isPaused, isPausedError } from '../../data/projectPause'
import type { TFn } from '../../data/i18n'

function DetailSkeleton({ t }: { t: TFn }) {
  return (
    <div className="rsp-page flex flex-col gap-4">
      <Skeleton width="40%" height={28} />
      <Card padded>
        <SkeletonBlock lines={5} label={t('common.loading')} />
      </Card>
    </div>
  )
}
export { ScreenProjects } from './ProjectsList'

/** Serves `projects/:id` and `projects/:projectId/change-requests/:crId`. */
export function ScreenProjectDetail({ t }: { t: TFn }) {
  const params = useParams()
  const projectId = params.id ?? params.projectId ?? ''
  return <ProjectDetail key={projectId} projectId={projectId} crId={params.crId} t={t} />
}

function ProjectDetail({ projectId, crId, t }: { projectId: string; crId?: string; t: TFn }) {

  const { data: project, loading, error, errorCause, refetch: refetchProject } = useAsync(() => projectsApi.get(projectId), [projectId])
  const refs = useReferences(projectId, t)
  const { openProjectChat } = useChatWidget()
  const navigate = useNavigate()
  const compact = useIsCompact()
  useShellTitle(crId ? null : project?.name)

  const [submittingPrice, setSubmittingPrice] = useState(false)
  const [priceError, setPriceError] = useState('')
  const [decision, setDecision] = useState<'CONFIRMED' | 'RE_ESTIMATE' | null>(null)
  const hiddenTabs = hiddenTabsFor(!!project && isContinuous(project))
  const { tab, select, openCrId } = useProjectTab({
    base: `/app/projects/${projectId}`,
    step: project?.step,
    crId,
    hidden: hiddenTabs,
  })

  const { documents, invoices } = useBannerData(projectId, project?.step, project?.status === 'ACTIVE')
  // Only the count of the CR tab; the tab loads its own list as before.
  const crList = useAsync(
    () => Promise.resolve().then(() => changeRequestsApi.list(projectId)),
    [projectId],
  )

  if (loading && !project) return <DetailSkeleton t={t} />
  if (isAccessDenied(errorCause)) return <AccessDenied t={t} />
  if (error || !project)
    return (
      <div className="rsp-page">
        <LoadError t={t} message={t('projectDetail.loadError')} onRetry={refetchProject} />
      </div>
    )

  const p = project

  async function handlePriceDecision(status: 'CONFIRMED' | 'RE_ESTIMATE') {
    setDecision(null)
    setPriceError('')
    setSubmittingPrice(true)
    try {
      const result = isContinuous(p) && status === 'CONFIRMED' && p.pointRate != null
        ? await projectsApi.submitPriceDecision(p.id, status, p.pointRate)
        : await projectsApi.submitPriceDecision(p.id, status)
      if (result.success) {
        refetchProject()
        if (status === 'CONFIRMED') select('contract')
      } else setPriceError(result.message || t('common.saveFailed'))
    } catch (err) {
      if (isPausedError(err)) {
        setPriceError(t('pause.errorPaused'))
        refetchProject()
        return
      }
      setPriceError(continuousErrorText(err, t) ?? (axios.isAxiosError(err) ? (err.response?.data as { message?: string })?.message ?? t('common.saveFailed') : t('common.saveFailed')))
      // 409: the step moved on elsewhere (e.g. another tab), so reload it.
      if (axios.isAxiosError(err) && err.response?.status === 409) refetchProject()
    } finally {
      setSubmittingPrice(false)
    }
  }
  const appendices = appendicesToSign(documents)
  const banner = p.status === 'ACTIVE'
    ? bannerFor(
        p.step,
        appendices,
        payableInvoice(p.step, p.code, invoices),
        !!p.identityVerifiedAt,
      )
    : null
  const continuous = isContinuous(p)
  const rate = p.pointRate != null ? formatMoney(p.pointRate, p.currency) : '—'
  const rateBanner = continuous && banner?.key === 'CONFIRM_PRICE_WAITING_CONFIRMATION'
  const bannerTitle = rateBanner
    ? t('continuous.banner.title', { rate })
    : banner
    ? t(`projectDetail.banner.${banner.key}.${banner.key === 'APPENDICES' && appendices > 1 ? 'titleMany' : 'title'}`, {
        price: p.price != null ? formatMoney(p.price, p.currency) : '—',
        n: appendices,
      })
    : ''
  const bannerDesc = rateBanner
    ? t('continuous.billingRule')
    : banner
    ? t(`projectDetail.banner.${banner.key}.${banner.key === 'CONFIRM_PRICE_WAITING_CONFIRMATION' && p.developmentDays == null ? 'descNoDays' : 'desc'}`, {
        days: p.developmentDays ?? 0,
      })
    : ''
  function onBannerAction(a: BannerAction) {
    if (a === 'confirmPrice') setDecision('CONFIRMED')
    else if (a === 'reEstimate') setDecision('RE_ESTIMATE')
    // BUG-150: go to the signing form itself; selecting a tab does nothing when it is already open.
    else if (a === 'sign' || a === 'confirmSigner') navigate(`/app/projects/${p.id}/contract`)
    else {
      const crId = documents?.find(isAppendixToSign)?.changeRequestId
      if (crId) navigate(`/app/projects/${p.id}/change-requests/${crId}`)
      else select('contract')
    }
  }
  // Phones: a change request is its own page (design), not a tab under the project summary.
  if (compact && crId && !continuous)
    return (
      <div className="rsp-page v2-page">
        <ChangeRequestsPanel v2 project={p} area="app" crId={crId} t={t} onInvoicePaid={refetchProject} />
      </div>
    )
  const bannerEl = banner && (
    <ActionBanner
      t={t}
      banner={banner}
      title={bannerTitle}
      desc={bannerDesc}
      busy={submittingPrice}
      onAction={onBannerAction}
    />
  )
  return (
    <div className="rsp-page v2-page">
      <ProjectHeader t={t} project={p} onMessage={() => openProjectChat(p.id)} />

      {/* Phones show the action banner above the stage card, as in the design. */}
      {compact && bannerEl && <div className="mb-[18px]">{bannerEl}</div>}

      <StageCard t={t} project={p} documents={documents}>
        {!compact && bannerEl}
        {p.status !== 'ACTIVE' && <StatusBanner t={t} status={p.status} info={p.statusInfo} continuous={continuous} />}
        {priceError && <div role="alert" className="text-[12.5px] text-red-600">{priceError}</div>}
      </StageCard>
      <PriceDecisionDialog
        t={t}
        kind={decision}
        price={p.price != null ? formatMoney(p.price, p.currency) : '—'}
        busy={submittingPrice}
        message={continuous ? (decision === 'RE_ESTIMATE' ? t('continuous.reEstimateDialog') : t('continuous.confirmDialog', { rate })) : undefined}
        onConfirm={() => decision && handlePriceDecision(decision)}
        onClose={() => setDecision(null)}
      />

      <ProjectDetailTabs
        active={tab}
        onSelect={select}
        t={t}
        v2
        hidden={hiddenTabs}
        counts={{ contract: documents?.length, 'change-requests': crList.data?.length }}
        panels={{
          info: <InfoTab project={p} refs={refs} t={t} uploadDisabled={isPaused(p) || p.status === 'CANCELLED'} />,
          contract: <ContractDocumentsPanel v2 project={p} isOwner t={t} onChanged={refetchProject} />,
          progress: <ProgressPanel v2 projectId={p.id} t={t} />,
          'change-requests': <ChangeRequestsPanel v2 project={p} area="app" crId={openCrId} t={t} />,
        }}
      />
    </div>
  )
}

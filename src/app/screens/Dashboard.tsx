import { Link } from 'react-router-dom'
import { notificationsApi } from '../../api/notifications'
import { invoicesApi } from '../../api/invoices'
import { projectsApi } from '../../api/projects'
import { useAuth } from '../../auth/AuthContext'
import { ActionList } from '../../components/dashboard/ActionList'
import { DashboardHeader } from '../../components/dashboard/DashboardHeader'
import { DashboardSkeleton } from '../../components/dashboard/DashboardSkeleton'
import { FeaturedProject } from '../../components/dashboard/FeaturedProject'
import { OtherProjects } from '../../components/dashboard/OtherProjects'
import { PaymentTotals } from '../../components/dashboard/PaymentTotals'
import { RecentUpdates } from '../../components/dashboard/RecentUpdates'
import { Button, Card, EmptyState } from '../../components/ui'
import {
  deriveActionItems,
  needsContractDocuments,
  pickFeatured,
} from '../../data/dashboardActions'
import type { TFn } from '../../data/i18n'
import { useAsync } from '../../hooks/useAsync'

/** Customer dashboard (UI v2, US-75): data and endpoints are unchanged, only the presentation. */
export function ScreenDashboard({ t }: { t: TFn }) {
  // Same content gutter and width as Projects and Payments (BUG-138).
  return (
    <div data-testid="dashboard-page" className="v2-page mx-auto w-full max-w-[1280px] p-4 sm:p-6">
      <DashboardContent t={t} />
    </div>
  )
}

function DashboardContent({ t }: { t: TFn }) {
  const { session } = useAuth()
  const firstName = session?.fullName?.split(' ')[0] ?? ''

  const projectsState = useAsync(projectsApi.list)
  const notifsState = useAsync(notificationsApi.list)
  const statsState = useAsync(invoicesApi.stats)
  const documentIds = (projectsState.data ?? []).filter(needsContractDocuments).map((p) => p.id)
  // Loaded beside the page; a failed project counts as unverified, so nothing offers to sign.
  const documentsState = useAsync(
    async () => {
      const entries = await Promise.all(
        documentIds.map(async (id) => {
          const docs = await projectsApi.contractDocuments(id).then(
            (r) => r.data ?? [],
            () => [],
          )
          return [id, docs] as const
        }),
      )
      return { success: true, message: '', data: Object.fromEntries(entries) }
    },
    [documentIds.join()],
    { enabled: documentIds.length > 0 },
  )

  // Only when an invoice is on the to-do list: one with a reported transfer offers no payment (US-132).
  const hasInvoiceItem = deriveActionItems(
    projectsState.data ?? [],
    notifsState.data ?? [],
  ).some((i) => i.kind === 'payInvoice')
  const invoicesState = useAsync(
    () => Promise.resolve().then(() => invoicesApi.list()),
    [],
    { enabled: hasInvoiceItem },
  )

  if (projectsState.loading || notifsState.loading || (statsState.loading && statsState.data === null)) return <DashboardSkeleton t={t} />

  if (projectsState.error || !projectsState.data) {
    return (
      <Card padded>
        <div role="alert" className="flex flex-col items-center gap-3 p-4 text-center">
          <span className="text-(--v2-ink2)">{t('dashboard.loadError')}</span>
          <Button
            variant="secondary"
            onClick={() => {
              projectsState.refetch()
              notifsState.refetch()
            }}
          >
            {t('common.retry')}
          </Button>
        </div>
      </Card>
    )
  }

  const projects = projectsState.data
  const notifications = notifsState.data ?? []

  if (projects.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <DashboardHeader t={t} name={firstName} actionCount={0} activeCount={0} totalCount={0} />
        <Card padded>
          <EmptyState
            title={t('emptyStates.dashboardTitle')}
            description={t('emptyStates.dashboardMsg')}
            action={
              <Link to="/app/projects/new" className="v2-btn v2-btn-primary">
                {t('emptyStates.createProject')}
              </Link>
            }
          />
        </Card>
      </div>
    )
  }

  const waiting = new Set(
    (invoicesState.data ?? [])
      // Nothing to pay either on a voided invoice (US-140).
      .filter((i) => i.status === 'AWAITING_CONFIRMATION' || i.status === 'CANCELLED')
      .map((i) => i.id),
  )
  const items = deriveActionItems(projects, notifications, documentsState.data ?? {}, waiting)
  const featured = pickFeatured(projects, items) ?? projects[0]
  const others = projects.filter((p) => p.id !== featured.id)
  const activeCount = projects.filter((p) => p.status === 'ACTIVE').length

  return (
    <div className="flex flex-col gap-6 compact:gap-[18px]">
      <DashboardHeader
        t={t}
        name={firstName}
        actionCount={items.length}
        activeCount={activeCount}
        totalCount={projects.length}
      />
      <ActionList t={t} items={items} />
      <div className="flex flex-wrap items-start gap-6 compact:gap-[18px]">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-6 compact:flex-[1_1_100%] compact:gap-[18px]">
          <FeaturedProject t={t} project={featured} />
          <OtherProjects t={t} projects={others} />
        </div>
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-6 compact:flex-[1_1_100%] compact:gap-[18px]">
          <PaymentTotals
            t={t}
            stats={statsState.data}
            failed={statsState.error !== null}
            onRetry={statsState.refetch}
          />
          <RecentUpdates
            t={t}
            notifications={notifications}
            failed={notifsState.error !== null}
            onRetry={notifsState.refetch}
          />
        </div>
      </div>
    </div>
  )
}

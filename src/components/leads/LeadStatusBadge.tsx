import type { ProjectLeadStatus } from '../../api/types'
import type { TFn } from '../../data/i18n'

const TONE: Record<ProjectLeadStatus, string> = {
  NEW: 'bg-amber-100 text-amber-800',
  DRAFT: 'bg-slate-100 text-slate-700',
  SHARED: 'bg-blue-100 text-blue-800',
  CLAIMED: 'bg-emerald-100 text-emerald-800',
  CANCELLED: 'bg-red-100 text-red-700',
}

export function LeadStatusBadge({ status, t }: { status: ProjectLeadStatus; t: TFn }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${TONE[status]}`}
    >
      {t(`leads.status.${status}`)}
    </span>
  )
}

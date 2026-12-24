import type { ContractDocument, NotificationResponse, ProjectSummaryResponse } from '../api/types'
import { isAppendixToSign } from './contractDocuments'

export type ActionKind = 'confirmPrice' | 'confirmSigner' | 'sign' | 'payInvoice' | 'signAppendix'

export interface ActionItem {
  id: string
  kind: ActionKind
  projectId: string
  projectName: string
  /** App path the item links to. */
  to: string
  /** CR code of an appendix item. */
  code?: string
  /** Source notification of invoice items; its text is the item's description. */
  source: NotificationResponse | null
}

const INVOICE_OPEN = new Set(['INVOICE_CREATED', 'INVOICE_DUE_SOON', 'INVOICE_OVERDUE'])

/** Projects whose contract documents tell whether there is something to sign. */
export function needsContractDocuments({ status, step }: ProjectSummaryResponse): boolean {
  return (
    status === 'ACTIVE' &&
    (step === 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN' || step === 'BUILD' || step === 'HANDOVER')
  )
}

/**
 * "Needs your attention" items of the customer dashboard (US-75, G13): the project list (price to
 * confirm), the unread invoice notices (hidden once the invoice is paid) and the contract
 * documents, by project id. Signing is offered only after the identity was verified (US-116/117),
 * which a notification cannot tell. A project whose documents are still loading has no entry.
 */
export function deriveActionItems(
  projects: ProjectSummaryResponse[],
  notifications: NotificationResponse[],
  documents: Record<string, ContractDocument[]> = {},
  /** Invoices with a reported transfer waiting: nothing to pay (US-132). */
  waiting: ReadonlySet<string> = new Set(),
): ActionItem[] {
  const items: ActionItem[] = []
  const live = new Map(projects.filter((p) => p.status === 'ACTIVE').map((p) => [p.id, p]))

  for (const p of live.values()) {
    if (p.step === 'CONFIRM_PRICE_WAITING_CONFIRMATION') {
      items.push({
        id: `price-${p.id}`,
        kind: 'confirmPrice',
        projectId: p.id,
        projectName: p.name,
        to: `/app/projects/${p.id}`,
        source: null,
      })
    } else if (p.step === 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN' && documents[p.id]) {
      const verified = documents[p.id].some((d) => d.type === 'CONTRACT' && d.identityVerifiedAt)
      items.push({
        id: `sign-${p.id}`,
        kind: verified ? 'sign' : 'confirmSigner',
        projectId: p.id,
        projectName: p.name,
        to: `/app/projects/${p.id}/contract`,
        source: null,
      })
    }
  }

  const paid = new Set(
    notifications
      .filter((n) => n.type === 'PAYMENT_RECEIVED' && n.invoiceId)
      .map((n) => n.invoiceId),
  )
  const seen = new Set<string>()
  for (const n of notifications) {
    if (n.read || !n.type || !n.projectId) continue
    const project = live.get(n.projectId)
    if (!project) continue
    if (INVOICE_OPEN.has(n.type)) {
      const key = n.invoiceId ?? n.id
      if (
        (n.invoiceId && (paid.has(n.invoiceId) || waiting.has(n.invoiceId))) ||
        seen.has(`inv-${key}`)
      )
        continue
      seen.add(`inv-${key}`)
      items.push({
        id: `inv-${key}`,
        kind: 'payInvoice',
        projectId: project.id,
        projectName: project.name,
        to: '/app/payments',
        source: n,
      })
    }
  }
  for (const p of live.values()) {
    for (const d of documents[p.id] ?? []) {
      if (!isAppendixToSign(d) || !d.changeRequestId) continue
      items.push({
        id: `cr-${d.changeRequestId}`,
        kind: 'signAppendix',
        projectId: p.id,
        projectName: p.name,
        to: `/app/projects/${p.id}/change-requests/${d.changeRequestId}`,
        code: d.code ?? '',
        source: null,
      })
    }
  }
  return items
}

/** The project the featured card shows: the first with an action item, else the first one. */
export function pickFeatured(
  projects: ProjectSummaryResponse[],
  items: ActionItem[],
): ProjectSummaryResponse | undefined {
  const withItem = new Set(items.map((i) => i.projectId))
  return projects.find((p) => withItem.has(p.id)) ?? projects[0]
}

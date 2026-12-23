import type { NotificationResponse, NotificationType } from '../api/types'

type Destination =
  | 'customerProject'
  | 'customerPayments'
  | 'customerChangeRequest'
  | 'adminProject'
  | 'adminLead'
  | 'adminPayments'
  | 'adminChangeRequest'

const DESTINATION: Record<NotificationType, Destination> = {
  PRICE_ESTIMATED: 'customerProject',
  POINT_RATE_PROPOSED: 'customerProject',
  CONTRACT_READY: 'customerProject',
  CONTRACT_SIGNED: 'customerProject',
  // Opens the CR when `params.changeRequestId` is set, else the project.
  SIGNING_PROCESS_CHANGED: 'customerChangeRequest',
  STAGE_ADVANCED: 'customerProject',
  PROJECT_STATUS_CHANGED: 'customerProject',
  INVOICE_CREATED: 'customerPayments',
  PAYMENT_RECEIVED: 'customerPayments',
  INVOICE_DUE_SOON: 'customerPayments',
  INVOICE_OVERDUE: 'customerPayments',
  INVOICE_VOIDED: 'customerPayments',
  ADMIN_PROJECT_CREATED: 'adminProject',
  ADMIN_LEAD_CREATED: 'adminLead',
  ADMIN_LEAD_CLAIMED: 'adminProject',
  ADMIN_PRICE_CONFIRMED: 'adminProject',
  ADMIN_RE_ESTIMATE_REQUESTED: 'adminProject',
  ADMIN_POINT_RATE_CONFIRMED: 'adminProject',
  ADMIN_POINT_RATE_RE_ESTIMATE_REQUESTED: 'adminProject',
  ADMIN_CUSTOMER_SIGNED: 'adminProject',
  ADMIN_PAYMENT_RECEIVED: 'adminPayments',
  ADMIN_PAYMENT_AFTER_CANCEL: 'adminPayments',
  ADMIN_TRANSFER_REPORTED: 'adminPayments',
  TRANSFER_NOT_RECEIVED: 'customerPayments',
  ADMIN_IDENTITY_VERIFICATION_REQUIRED: 'adminProject',
  IDENTITY_VERIFIED: 'customerProject',
  ADMIN_CR_VERIFICATION_REQUIRED: 'adminChangeRequest',
  CR_IDENTITY_VERIFIED: 'customerChangeRequest',
  ADMIN_CR_CREATED: 'adminChangeRequest',
  CR_REJECTED: 'customerChangeRequest',
  CR_PRICE_ESTIMATED: 'customerChangeRequest',
  CR_HANDOVER: 'customerChangeRequest',
  CR_COMPLETED: 'customerChangeRequest',
  CR_CANCELLED: 'customerChangeRequest',
  CR_APPENDIX_READY: 'customerChangeRequest',
  ADMIN_CR_CUSTOMER_SIGNED: 'adminChangeRequest',
}

/**
 * Portal path a notification opens (SD-epic-5 §3), or null. `area` is where the list is shown; it
 * only decides older rows and types this client does not know.
 */
export function notificationTarget(n: NotificationResponse, area: 'app' | 'admin'): string | null {
  const project = (zone: string) => (n.projectId ? `/${zone}/projects/${n.projectId}` : null)
  const changeRequest = (zone: string) => {
    const crId = n.params?.changeRequestId
    const base = project(zone)
    return base && crId ? `${base}/change-requests/${encodeURIComponent(crId)}` : base
  }
  switch (n.type ? DESTINATION[n.type] : undefined) {
    case 'customerProject':
      return project('app')
    case 'customerPayments':
      return '/app/payments'
    case 'adminLead':
      return n.params?.leadId ? `/admin/leads/${encodeURIComponent(n.params.leadId)}` : null
    case 'adminProject':
      return project('admin')
    case 'adminPayments':
      return '/admin/payments'
    case 'customerChangeRequest':
      return changeRequest('app')
    case 'adminChangeRequest':
      return changeRequest('admin')
    default:
      return project(area) ?? (n.kind === 'PAYMENT' ? `/${area}/payments` : null)
  }
}

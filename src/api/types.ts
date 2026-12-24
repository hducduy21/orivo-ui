import type { ProjectCurrency } from '../data/money'

export type ProjectType = 'WEBSITE' | 'MOBILE_APP' | 'BUSINESS_SITE' | 'TOOLS' | 'BOT' | 'SHEET_APP' | 'OTHER'

export type ProjectDomain =
  | 'HEALTHCARE'
  | 'FINANCE'
  | 'EDUCATION'
  | 'RETAIL'
  | 'TECHNOLOGY'
  | 'REAL_ESTATE'
  | 'FOOD_BEVERAGE'
  | 'ENTERTAINMENT'
  | 'LOGISTICS'
  | 'OTHER'

export type ProjectMarket = 'B2B' | 'B2C' | 'B2B2C' | 'D2C' | 'INTERNAL'
export type ProjectComplexity = 'SIMPLE' | 'MODERATE' | 'COMPLEX' | 'ENTERPRISE'
export type ProjectTimeline = 'URGENT' | 'ORIVO_ESTIMATE' | 'LONG_TERM'
export type ProjectContractType = 'FIXED_PRICE' | 'TIME_MATERIAL' | 'RETAINER' | 'CONTINUOUS'

/** Never a response field (US-67): derived from `step` with `stageFromStep`; also the admin filter value. */
export type ProjectStage = 'REQUIREMENTS' | 'CONFIRM' | 'BUILD' | 'HANDOVER'
export type ProjectStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'CANCELLED'

/** Latest recorded change to the current project status (US-124). */
export interface ProjectStatusInfo {
  reason?: string | null
  changedAt: string
}
export type ProjectStep =
  | 'REQUIREMENT_ANALYSIS'
  | 'CONFIRM_PRICE_ESTIMATING'
  | 'CONFIRM_PRICE_WAITING_CONFIRMATION'
  | 'CONFIRM_PRICE_CONFIRMED'
  | 'CONFIRM_PRICE_RE_ESTIMATE'
  | 'CONFIRM_CONTRACT_GENERATING'
  | 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN'
  | 'CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION'
  | 'CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN'
  /** @deprecated unreachable since US-67, kept so old activity entries still have a label. */
  | 'CONFIRM_CONTRACT_SIGNED'
  | 'BUILD'
  | 'HANDOVER'
export type PriceDecision = 'CONFIRMED' | 'RE_ESTIMATE'
export type InvoiceKind = 'DEPOSIT' | 'FINAL_BALANCE' | 'PERIOD'
export type InvoiceStatus = 'PENDING' | 'PAID' | 'OVERDUE' | 'CANCELLED' | 'AWAITING_CONFIRMATION'
export type NotificationKind = 'BUILD' | 'PAYMENT' | 'UPLOAD' | 'GENERAL'
export type UserRole = 'ADMIN' | 'CUSTOMER'
export type EmailLanguage = 'vi' | 'en'
export type NotificationType =
  | 'ADMIN_LEAD_CREATED'
  | 'ADMIN_LEAD_CLAIMED'
  | 'PRICE_ESTIMATED'
  | 'POINT_RATE_PROPOSED'
  | 'CONTRACT_READY'
  | 'CONTRACT_SIGNED'
  | 'SIGNING_PROCESS_CHANGED'
  | 'STAGE_ADVANCED'
  | 'PROJECT_STATUS_CHANGED'
  | 'INVOICE_CREATED'
  | 'PAYMENT_RECEIVED'
  | 'INVOICE_DUE_SOON'
  | 'INVOICE_OVERDUE'
  | 'INVOICE_VOIDED'
  | 'ADMIN_PROJECT_CREATED'
  | 'ADMIN_PRICE_CONFIRMED'
  | 'ADMIN_RE_ESTIMATE_REQUESTED'
  | 'ADMIN_POINT_RATE_CONFIRMED'
  | 'ADMIN_POINT_RATE_RE_ESTIMATE_REQUESTED'
  | 'ADMIN_IDENTITY_VERIFICATION_REQUIRED'
  | 'IDENTITY_VERIFIED'
  | 'ADMIN_CUSTOMER_SIGNED'
  | 'ADMIN_PAYMENT_RECEIVED'
  | 'ADMIN_PAYMENT_AFTER_CANCEL'
  | 'ADMIN_TRANSFER_REPORTED'
  | 'TRANSFER_NOT_RECEIVED'
  | 'ADMIN_CR_CREATED'
  | 'CR_REJECTED'
  | 'CR_PRICE_ESTIMATED'
  | 'CR_HANDOVER'
  | 'CR_COMPLETED'
  | 'CR_CANCELLED'
  | 'CR_APPENDIX_READY'
  | 'ADMIN_CR_CUSTOMER_SIGNED'
  | 'ADMIN_CR_VERIFICATION_REQUIRED'
  | 'CR_IDENTITY_VERIFIED'

export interface ApiResult<T> {
  success: boolean
  message: string
  data: T | null
}

export type CustomerCountry = 'VIETNAM' | 'GLOBAL'

export interface UserProfileResponse {
  id: string
  email: string
  fullName: string
  phone: string | null
  companyName: string | null
  displayTitle: string | null
  role: UserRole
  country?: CustomerCountry
  countryConfirmed?: boolean
  avatarHue: number
  /** Null when the user has no avatar: do not request GET /api/users/{id}/avatar (BUG-049). */
  avatarUrl: string | null
  createdAt: string
  privacyPolicyAccepted: boolean | null
  signerInfo?: SignerInfo | null
}

export interface NotificationPreferenceResponse {
  stageChanges: boolean
  stageChangesEmail: boolean
  paymentReceipts: boolean
  paymentReceiptsEmail: boolean
  teamMessages: boolean
  /** Email of unread chat messages, batched per channel (US-57). Always present in responses. */
  teamMessagesEmail: boolean
  productUpdates: boolean
  productUpdatesEmail: boolean
  /** Always sent by the server; optional for older responses. */
  emailLanguage?: EmailLanguage
}

export interface ProjectSummaryResponse {
  /** Null on older projects = FIXED_PRICE (US-137). */
  contractType?: ProjectContractType | null
  /** Rate per story point of a CONTINUOUS project; null until the first rate (US-137). */
  pointRate?: number | null
  /** Owner and admins (US-140, in lists since US-141); null for Fixed Price. */
  billing?: ProjectBilling | null
  id: string
  code: string
  name: string
  type: ProjectType
  domain?: ProjectDomain
  market?: ProjectMarket
  step: ProjectStep
  status: ProjectStatus
  progress: number
  budget: number | null
  /** Project currency of budget, price, paid and invoices; missing means VND. */
  currency?: string | null
  price: number | null
  /** Total paid, including CR deposits; use `ownPaid` to compare with `price`. */
  paid: number
  /** Share of `paid` from Change Request deposit invoices (US-30). */
  crPaid?: number
  dueDate: string | null
  leadName: string | null
  customerName: string
  /** US-127: owner's country when the project was created. */
  country?: CustomerCountry
  createdAt: string
}

export interface ProjectReferenceResponse {
  id: string
  name: string
  kind: string
  fileSize: string | null
  /** Relative link to this API's single-reference endpoint — never a direct R2 link. Omitted on the single-reference endpoint itself. */
  url?: string | null
  /** Base64-encoded file content. Only populated on the single-reference endpoint. */
  content?: string | null
}

export interface ActivityChange {
  field: string
  oldValue: string | null
  newValue: string | null
}

export interface ProjectActivityResponse {
  id: string
  actorName: string
  action: string
  /** Field-level diff for this activity; null/absent for entries without tracked changes. */
  changes?: ActivityChange[] | null
  createdAt: string
}

export type ContractSignerIdType = 'CCCD' | 'PASSPORT' | 'OTHER'

export interface ContractSigner {
  name?: string
  idType?: ContractSignerIdType
  idTitle?: string
  idNumber?: string
  phone?: string
  email?: string
  address?: string
}

/** Body of `POST /api/projects/{id}/contract/regenerate`; every field is required. */
export interface SignerInfoRequest {
  name: string
  idType: ContractSignerIdType
  idNumber: string
  phone: string
  email: string
  address: string
}

/** Body of `POST /api/projects/{id}/contract/customer-sign`. */
export interface CustomerSignRequest {
  /** Base64 PNG without the data URL prefix. */
  signatureImage: string
  agreed: boolean
  signPlace: string
  /** Code emailed by the sign-code endpoint of the same document (US-119). */
  otpCode: string
}

export interface SignCodeResponse {
  maskedEmail: string
  expiresAt: string
  resendAvailableAt: string
}

/** Body of `POST /api/admin/projects/{id}/contract/orivo-sign`. */
export interface OrivoSignRequest {
  /** Base64 PNG without the data URL prefix. */
  signatureImage: string
}

/** Signer info saved on the caller's own profile. */
export interface SignerInfo {
  name?: string | null
  idType?: ContractSignerIdType | null
  idTitle?: string | null
  idNumber?: string | null
  phone?: string | null
  email?: string | null
  address?: string | null
  updatedAt?: string | null
}

/** Contract record of a project (one per project). */
export interface ContractInfo {
  number: string
  type: ProjectContractType
  /** Document version (US-116), sent back as `documentRevision` when verifying; 0 before that release. */
  revision?: number
  /** `YYYY-MM-DD`; null until the first successful generation. */
  signDate?: string | null
  signPlace?: string | null
  generatedAt?: string | null
  signerInfoSubmittedAt?: string | null
  signer?: ContractSigner | null
}

/** One agreed feature; optional texts are multi-line and stored unchanged. */
export interface FeatureSpec {
  name: string
  description?: string | null
  acceptance?: string | null
}

export interface NonFunctionalRequirement {
  item: string
  requirement?: string | null
  testMethod?: string | null
}

export type ProjectCompletionBlocker =
  | 'NOT_ACTIVE'
  | 'NOT_AT_HANDOVER'
  | 'NOT_AT_BUILD'
  | 'BALANCE_NOT_ISSUED'
  | 'TRANSFER_NOT_CONFIRMED'
  | 'INVOICES_NOT_PAID'

export interface ProjectCompletion {
  ready: boolean
  blocker: ProjectCompletionBlocker | null
}

export interface ProjectBalance {
  /** Price minus the project deposit invoice; null without a price, <= 0 = nothing to bill. */
  amount: number | null
  issued: boolean
}

export interface ProjectDetailResponse extends ProjectSummaryResponse {
  /** Admins only: suggested first rate, null once one was sent. */
  defaultPointRate?: number | null
  /** Null when no status change was recorded. After a resume it holds the resume reason. */
  statusInfo?: ProjectStatusInfo | null
  /** Admins only (US-123); null for customers. */
  completion?: ProjectCompletion | null
  /** Admins only (US-122); null for customers. */
  projectBalance?: ProjectBalance | null
  description: string
  targetLaunch: string | null
  audience: string | null
  features: string[]
  featureSpecs?: FeatureSpec[]
  nonFunctional?: NonFunctionalRequirement[]
  targetCountries?: string[]
  inspirationUrl?: string | null
  currentWebsiteUrl?: string | null
  complexity?: ProjectComplexity
  references?: ProjectReferenceResponse[]
  recentActivity: ProjectActivityResponse[]
  links?: ProjectLinks | null
  // Entity info — null on projects created before the create-project v2 migration
  entityType?: string | null
  entityName?: string | null
  entityPhone?: string | null
  entityEmail?: string | null
  entityAddress?: string | null
  entityTaxId?: string | null
  entityTimezone?: string | null
  entityUserPosition?: string | null
  // Project details
  timeline?: ProjectTimeline | null
  budgetCurrency?: string | null
  styleDescription?: string | null
  styleReferenceUrl?: string | null
  expectedUsers?: string | null
  // Collab
  nda?: boolean | null
  /** Set with the price; null on older rows. */
  developmentDays?: number | null
  /** True once the contract data is frozen. */
  contractDataLocked?: boolean
  /** True once the contract PDF has been generated. */
  contractAvailable?: boolean
  /** Null until a contract record exists (first generation attempt). */
  contract?: ContractInfo | null
  /** When an admin verified the customer's identity (UTC); null when not verified (US-22). */
  identityVerifiedAt?: string | null
  /** How and by whom (US-116). Admins only: always null for customers. */
  identityVerification?: IdentityVerification | null
}

export type IdentityVerificationMethod = 'VIDEO_CALL' | 'IN_PERSON' | 'PHONE_CALL' | 'OTHER'

export interface IdentityVerificationRequest {
  method: IdentityVerificationMethod
  note: string
  /** `contract.revision` or `appendixRevision` as shown to the admin. */
  documentRevision: number
}

/** `method` and `note` are null for verifications from before US-116. */
export interface IdentityVerification {
  method?: IdentityVerificationMethod | null
  note?: string | null
  verifiedByName?: string | null
  verifiedAt?: string
}

/**
 * Admin-only partial update. Send only the fields that changed. `null`/omitted keeps the value;
 * `""` clears an optional field.
 */
export interface AdminUpdateProjectRequest {
  name?: string
  type?: ProjectType
  description?: string
  dueDate?: string | null
  features?: string[]
  /** A sent list replaces the stored one; omitted keeps it. */
  featureSpecs?: FeatureSpec[]
  nonFunctional?: NonFunctionalRequirement[]
  currentWebsiteUrl?: string | null
  entityType?: string | null
  entityName?: string | null
  entityPhone?: string | null
  entityEmail?: string | null
  entityAddress?: string | null
  entityTaxId?: string | null
  entityTimezone?: string | null
  entityUserPosition?: string | null
  timeline?: ProjectTimeline | '' | null
  budget?: number | '' | null
  styleDescription?: string | null
  styleReferenceUrl?: string | null
  expectedUsers?: string | null
  contractType?: ProjectContractType | null
  nda?: boolean | null
  /** Sent as a whole object: every link key is included whenever any link changes. */
  links?: ProjectLinks
}

/** `data` of a 400 `VALIDATION_ERROR` response. */
export interface ValidationErrorData {
  fieldErrors?: Record<string, string>
}

export interface ProjectLinks {
  designLink?: string | null
  documentsLink?: string | null
  repoLink?: string | null
  meetingLink?: string | null
  boardLink?: string | null
}

/** What a PERIOD invoice bills (US-140); amount = storyPoints x pointRate. */
export interface InvoicePeriod {
  start: string
  end: string
  storyPoints: number
  pointRate: number
  note?: string | null
}

/** Totals of the non-cancelled period invoices of a CONTINUOUS project (US-140). */
export interface ProjectBilling {
  invoiceCount: number
  pointsBilled: number
  billedAmount: number
  paidAmount: number
  outstandingAmount: number
}

export interface PeriodInvoiceRequest {
  /** One per opened form, reused on every retry. */
  requestId: string
  periodStart: string
  periodEnd: string
  storyPoints: number
  note?: string | null
  acceptOverlap?: boolean
}

/** `data` of 409 PERIOD_OVERLAP. */
export interface PeriodOverlapData {
  invoices?: { invoiceNumber: string; periodStart: string; periodEnd: string }[]
}

export interface InvoiceResponse {
  id: string
  invoiceNumber: string
  projectId?: string
  /** Set for kind PERIOD only (US-140). */
  period?: InvoicePeriod | null
  /** Why a period invoice was voided, shown to the customer (US-140). */
  cancelReason?: string | null
  projectName: string
  projectCode: string
  customerName?: string | null
  kind: InvoiceKind
  amount: number
  currency?: string | null
  status: InvoiceStatus
  /** Change Request of a CR deposit invoice (US-30); null/absent for project invoices. */
  changeRequestId?: string | null
  /** Display code of that Change Request (`CR-01`). */
  changeRequestCode?: string | null
  /** Current PayOS order code (US-42); null/absent if no link was ever created. */
  orderCode?: number | null
  paymentMethod: string | null
  paidAt: string | null
  dueAt: string | null
  createdAt: string
  /** Cancelled with its project (US-125). With status PAID: paid after cancel, refund by hand. */
  cancelledAt?: string | null
  /** How it is or was paid (US-131); null when it cannot be paid online. Never calculated here. */
  settlement?: InvoiceSettlement | null
  /** When the customer reported the SWIFT transfer (US-132). */
  transferReportedAt?: string | null
  /** Last report returned as not received (US-133); cleared by a new report. */
  transferRejectedAt?: string | null
  transferRejectionReason?: string | null
}

export interface InvoiceSettlement {
  method: 'PAYOS_QR' | 'SWIFT' | 'MANUAL'
  /** Payment currency. */
  currency: string
  amount: number
  /** VND per 1 USD; null when nothing is converted. */
  exchangeRate?: number | null
  /** True: stored with the payment; false: quote at the current server rate. */
  fixed: boolean
}

export interface SwiftDetails {
  beneficiaryName: string
  beneficiaryAddress: string
  accountNumber: string
  bankName: string
  bankAddress: string
  swiftCode: string
  intermediaryBank?: string | null
  note?: string | null
}

export interface SwiftSettingsResponse {
  configured: boolean
  details?: SwiftDetails | null
}

export interface AdminSwiftSettingsResponse {
  configured: boolean
  details?: SwiftDetails | null
  updatedAt?: string | null
  updatedByName?: string | null
}

export interface PayOsPaymentResponse {
  invoiceId: string
  orderCode: number
  /** Whole VND to pay = the amount in the QR code. */
  amount: number
  invoiceAmount?: number
  invoiceCurrency?: string
  /** VND per 1 USD; null for a VND invoice. */
  exchangeRate?: number | null
  checkoutUrl: string
  qrCode: string
  expiredAt: string | null
}

/** Money totals keyed by currency code; only currencies that occur, `{}` when there is no data. */
export type TotalsByCurrency<T> = Partial<Record<string, T>>

export interface InvoiceCurrencyTotals {
  totalPaid: number
  upcomingAmount: number
}

export interface InvoiceStatsResponse {
  /** @deprecated VND only, use `byCurrency`. */
  totalPaid: number
  /** @deprecated VND only, use `byCurrency`. */
  upcomingAmount: number
  byCurrency: TotalsByCurrency<InvoiceCurrencyTotals>
  totalInvoices: number
  upcomingCount: number
}

export interface NotificationResponse {
  id: string
  title: string
  body: string
  kind: NotificationKind
  projectName: string | null
  projectId: string | null
  /** Null on rows created before epic-5; an unknown value is treated like null. */
  type?: NotificationType | null
  params?: Record<string, string> | null
  invoiceId?: string | null
  projectCode?: string | null
  customerName?: string | null
  read: boolean
  createdAt: string
}

export interface NotificationUnreadCountResponse {
  count: number
}

export interface CreateProjectRequest {
  name: string
  type: ProjectType
  domain?: ProjectDomain
  market?: ProjectMarket
  description: string
  budget?: number
  targetLaunch?: string
  audience?: string
  features?: string[]
  targetCountries?: string[]
  inspirationUrl?: string
  currentWebsiteUrl?: string
  complexity?: ProjectComplexity
  // Entity info
  entityType?: string
  entityName?: string
  entityAddress?: string
  entityPhone?: string
  entityEmail?: string
  entityTaxId?: string
  entityTimezone?: string
  entityUserPosition?: string
  // Project details
  timeline?: ProjectTimeline
  budgetCurrency?: ProjectCurrency
  styleDescription?: string
  styleReferenceUrl?: string
  expectedUsers?: string
  // Collab
  contractType?: ProjectContractType
  nda?: boolean
}

export interface UpdateProfileRequest {
  fullName?: string
  phone?: string
  companyName?: string
  displayTitle?: string
  country?: CustomerCountry
}

export interface AdminActivityEntry {
  id: string
  actorName: string
  action: string
  projectName: string
  projectCode: string
  createdAt: string
}

export interface DashboardCurrencyTotals {
  collectedAmount: number
  totalValue: number
  outstandingAmount: number
}

export interface AdminDashboardResponse {
  /** @deprecated VND only, use `byCurrency`. */
  collectedAmount: number
  /** @deprecated VND only, use `byCurrency`. */
  totalValue: number
  /** @deprecated VND only, use `byCurrency`. */
  outstandingAmount: number
  byCurrency: TotalsByCurrency<DashboardCurrencyTotals>
  activeProjectCount: number
  totalProjectCount: number
  attentionCount: number
  reviewCount: number
  clientCount: number
  activeClientCount: number
  pipelineCounts: Partial<Record<ProjectStage, number>>
  needsAttention: ProjectSummaryResponse[]
  recentActivity: AdminActivityEntry[]
}

export interface ClientProjectSummary {
  id: string
  code: string
  name: string
  step: ProjectStep
  status: ProjectStatus
}

export interface ClientSummaryResponse {
  id: string
  fullName: string
  email: string
  companyName: string | null
  country?: CustomerCountry
  avatarHue: number
  createdAt: string
  projectCount: number
  activeProjectCount: number
  /** @deprecated VND only, use `byCurrency`. */
  totalPaid: number
  byCurrency: TotalsByCurrency<{ totalPaid: number }>
  projects: ClientProjectSummary[]
}

export interface SetPointRateRequest {
  pointRate: number
}

export interface SetPriceRequest {
  price: number
  developmentDays: number
}

export interface PriceConfirmationRequest {
  status: PriceDecision
  /** The rate shown to the customer; required to confirm a CONTINUOUS project (US-137). */
  pointRate?: number
}

export interface NotificationPreferenceRequest {
  stageChanges?: boolean
  stageChangesEmail?: boolean
  paymentReceipts?: boolean
  paymentReceiptsEmail?: boolean
  teamMessages?: boolean
  /** Omitted/null keeps the stored value. */
  teamMessagesEmail?: boolean
  productUpdates?: boolean
  productUpdatesEmail?: boolean
  /** Omitted keeps the stored value. */
  emailLanguage?: EmailLanguage
}

export type ChangeRequestStatus = 'ACTIVE' | 'REJECTED' | 'CANCELLED' | 'COMPLETED'

export interface ChangeRequestSummary {
  id: string
  projectId: string
  /** `CR-01`, numbered per project. */
  code: string
  title: string
  step: ProjectStep
  status: ChangeRequestStatus
  currency?: string | null
  /** Null until the first price is sent. */
  price?: number | null
  deposit: number
  createdAt: string
}

export interface ChangeRequestAttachment {
  id: string
  name: string
  contentType: string
  kind: 'image' | 'pdf'
  /** Bytes. */
  fileSize: number
}

/** The fields of the US-24 detail view; later stories add the pricing and signing ones. */
/** CR invoice: the deposit (US-30) or the balance issued at completion (US-65). */
export interface ChangeRequestInvoice {
  id: string
  invoiceNumber: string
  amount: number
  status: InvoiceStatus
  dueAt: string | null
  /** `MANUAL`, `PAYOS_QR`; null while unpaid or for legacy admin confirmations. */
  paymentMethod?: string | null
}

export interface ChangeRequestDetail extends ChangeRequestSummary {
  projectCode: string
  projectName: string
  description: string
  attachments: ChangeRequestAttachment[]
  appendixAvailable?: boolean
  appendixGeneratedAt?: string | null
  /** Appendix version (US-117), sent back as `documentRevision`; 0 before that release. */
  appendixRevision?: number
  customerSignedAt?: string | null
  identityVerifiedAt?: string | null
  /** Admins only (US-117): always null for customers. */
  identityVerification?: IdentityVerification | null
  orivoSignedAt?: string | null
  depositInvoice?: ChangeRequestInvoice | null
  balanceInvoice?: ChangeRequestInvoice | null
  completedAt?: string | null
  rejectionReason?: string | null
  rejectedAt?: string | null
  cancelReason?: string | null
  cancelledAt?: string | null
  /** True when the project is CANCELLED: viewable, every action refused. */
  projectCancelled: boolean
  /** Status of the project (US-124); every CR action is refused while PAUSED. */
  projectStatus?: ProjectStatus
}

export type ContractDocumentStatus =
  | 'AWAITING_CUSTOMER_SIGNATURE'
  | 'AWAITING_IDENTITY_VERIFICATION'
  | 'AWAITING_ORIVO_SIGNATURE'
  | 'FULLY_SIGNED'
  | 'CANCELLED'

/** One document of the Contract tab (US-61): the main contract or a CR appendix. */
export interface ContractDocument {
  type: 'CONTRACT' | 'APPENDIX'
  changeRequestId?: string | null
  /** Contract number, or the CR code for an appendix. */
  code?: string | null
  /** Null for the contract; the CR title for an appendix. */
  title?: string | null
  status: ContractDocumentStatus
  generatedAt?: string | null
  customerSignedAt?: string | null
  identityVerifiedAt?: string | null
  orivoSignedAt?: string | null
}

export type ProgressTaskStatus = 'TODO' | 'IN_PROGRESS' | 'BLOCKED' | 'DONE'

export interface ProgressTask {
  id: string
  title: string
  status: ProgressTaskStatus
  description?: string | null
  epicId?: string | null
  priority?: 'HIGH' | 'MEDIUM' | 'LOW' | null
  points?: number | null
  assignee?: string | null
  blockedReason?: string | null
  crCode?: string | null
}

export interface ProgressSprint {
  name: string
  goal?: string | null
  startDate?: string | null
  endDate?: string | null
  tasks: ProgressTask[]
}

export interface ProgressEpic {
  id: string
  title: string
  summary?: string | null
  /** Markdown; render without raw HTML. */
  content?: string | null
  status?: 'TODO' | 'IN_PROGRESS' | 'DONE' | null
}

/** A CR referenced by a task `crCode`, with its live status/step (US-66). */
export interface ProgressChangeRequestRef {
  code: string
  id: string
  title: string
  status: string
  step: string
}

export interface ProjectProgressResponse {
  schemaVersion: number
  uploadedAt: string
  sprint?: ProgressSprint | null
  backlog: ProgressTask[]
  epics: ProgressEpic[]
  changeRequests: ProgressChangeRequestRef[]
}

export interface ProgressFieldError {
  path: string
  message: string
}

// ── Project leads (epic-10) ─────────────────────────────────────────────────

/** `POST /api/public/project-leads` (US-107). `referralNote` is the honeypot. */
export interface WebsiteLeadRequest {
  type: ProjectType
  description: string
  timeline?: ProjectTimeline | null
  email: string
  phone: string
  country?: CustomerCountry
  referralNote?: string | null
}

export type ProjectLeadSource = 'ADMIN' | 'WEBSITE'
export type ProjectLeadStatus = 'NEW' | 'DRAFT' | 'SHARED' | 'CLAIMED' | 'CANCELLED'
export type ProjectLeadLinkState = 'NONE' | 'ACTIVE' | 'EXPIRED' | 'REVOKED'
export type LeadEmailStatus = 'PENDING' | 'SENDING' | 'SENT' | 'FAILED' | 'CANCELLED'

/** Create and full replace (`PUT`): an absent or null field is cleared. */
export interface ProjectLeadRequest {
  contactName?: string | null
  contactEmail?: string | null
  contactPhone?: string | null
  internalNotes?: string | null
  name: string
  type: ProjectType
  description?: string | null
  timeline?: ProjectTimeline | null
  country?: CustomerCountry
  budget?: number | null
  budgetCurrency?: ProjectCurrency | null
  currentWebsiteUrl?: string | null
  styleDescription?: string | null
  styleReferenceUrl?: string | null
  expectedUsers?: string | null
  contractType?: 'FIXED_PRICE' | 'CONTINUOUS' | null
  nda?: boolean | null
  features?: string[] | null
  featureSpecs?: FeatureSpec[] | null
  nonFunctional?: NonFunctionalRequirement[] | null
  entityType?: string | null
  entityName?: string | null
  entityPhone?: string | null
  entityEmail?: string | null
  entityAddress?: string | null
  entityTaxId?: string | null
  entityTimezone?: string | null
  entityUserPosition?: string | null
  links?: ProjectLinks | null
}

export interface ProjectLeadLink {
  state: ProjectLeadLinkState
  url?: string | null
  expiresAt?: string | null
}

export interface ProjectLeadDetail extends Omit<ProjectLeadRequest, 'name' | 'contractType'> {
  id: string
  source: ProjectLeadSource
  status: ProjectLeadStatus
  name?: string | null
  contractType?: ProjectContractType | null
  nda: boolean
  budgetCurrency: ProjectCurrency
  features: string[]
  featureSpecs: FeatureSpec[]
  nonFunctional: NonFunctionalRequirement[]
  link: ProjectLeadLink
  lastEmailedAt?: string | null
  lastEmailStatus?: LeadEmailStatus | null
  projectId?: string | null
  projectCode?: string | null
  claimedAt?: string | null
  claimedByName?: string | null
  claimedByEmail?: string | null
  cancelledAt?: string | null
  createdByName?: string | null
  createdAt: string
  updatedAt?: string | null
}

export interface ProjectLeadSummary {
  id: string
  name?: string | null
  type: ProjectType
  contactName?: string | null
  contactEmail?: string | null
  contactPhone?: string | null
  source: ProjectLeadSource
  status: ProjectLeadStatus
  linkState: ProjectLeadLinkState
  projectId?: string | null
  createdAt: string
  country?: CustomerCountry
}

export interface ProjectLeadPage {
  items: ProjectLeadSummary[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface ProjectInviteProject {
  name: string
  type: ProjectType
  description: string
  timeline?: ProjectTimeline | null
  budget?: number | null
  budgetCurrency: ProjectCurrency
  country?: CustomerCountry
  features: string[]
  featureSpecs: FeatureSpec[]
  nonFunctional: NonFunctionalRequirement[]
  currentWebsiteUrl?: string | null
  styleDescription?: string | null
  styleReferenceUrl?: string | null
  expectedUsers?: string | null
  contractType?: ProjectContractType | null
  nda: boolean
  entityType?: string | null
  entityName?: string | null
  designLink?: string | null
  documentsLink?: string | null
  contactName?: string | null
  contactEmailMasked?: string | null
  contactPhoneMasked?: string | null
}

export interface ProjectInviteView {
  state: 'OPEN' | 'CLAIMED'
  expiresAt?: string | null
  projectId?: string | null
  project?: ProjectInviteProject | null
}

export interface ProjectInviteClaimResponse {
  projectId: string
  created: boolean
}

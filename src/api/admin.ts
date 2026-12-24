import { apiClient } from './client'
import type {
  SetPointRateRequest, ApiResult, ProjectStage, ProjectSummaryResponse, ProjectDetailResponse, AdminUpdateProjectRequest, InvoiceResponse, AdminDashboardResponse, ClientSummaryResponse, OrivoSignRequest, IdentityVerificationRequest, PeriodInvoiceRequest } from './types'

export const adminApi = {
  dashboard: () =>
    apiClient
      .get<ApiResult<AdminDashboardResponse>>('/api/admin/dashboard')
      .then((r) => r.data),

  /** `stage` omitted = every stage (US-31). */
  projects: (stage?: ProjectStage) =>
    apiClient
      .get<ApiResult<ProjectSummaryResponse[]>>('/api/admin/projects', {
        params: stage ? { stage } : undefined,
      })
      .then((r) => r.data),

  clients: () =>
    apiClient
      .get<ApiResult<ClientSummaryResponse[]>>('/api/admin/clients')
      .then((r) => r.data),

  verifyIdentity: (id: string, data: IdentityVerificationRequest) =>
    apiClient
      .post<ApiResult<ProjectDetailResponse>>(
        `/api/admin/projects/${id}/contract/identity-verification`,
        data,
      )
      .then((r) => r.data),

  orivoSign: (id: string, data: OrivoSignRequest) =>
    apiClient
      .post<ApiResult<ProjectDetailResponse>>(`/api/admin/projects/${id}/contract/orivo-sign`, data)
      .then((r) => r.data),

  advanceStage: (id: string) =>
    apiClient
      .patch<ApiResult<ProjectSummaryResponse>>(`/api/admin/projects/${id}/stage`)
      .then((r) => r.data),

  issueBalanceInvoice: (id: string) =>
    apiClient
      .post<ApiResult<ProjectDetailResponse>>(`/api/admin/projects/${id}/balance-invoice`)
      .then((r) => r.data),

  completeProject: (id: string) =>
    apiClient
      .post<ApiResult<ProjectDetailResponse>>(`/api/admin/projects/${id}/complete`)
      .then((r) => r.data),

  cancelProject: (id: string, reason: string) =>
    apiClient
      .post<ApiResult<ProjectDetailResponse>>(`/api/admin/projects/${id}/cancel`, { reason })
      .then((r) => r.data),

  pauseProject: (id: string, reason: string) =>
    apiClient
      .post<ApiResult<ProjectDetailResponse>>(`/api/admin/projects/${id}/pause`, { reason })
      .then((r) => r.data),

  resumeProject: (id: string, reason: string) =>
    apiClient
      .post<ApiResult<ProjectDetailResponse>>(`/api/admin/projects/${id}/resume`, { reason })
      .then((r) => r.data),

  assignLead: (id: string, leadId: string) =>
    apiClient
      .post<ApiResult<ProjectSummaryResponse>>(`/api/admin/projects/${id}/lead`, { leadId })
      .then((r) => r.data),

  generateContract: (id: string) =>
    apiClient
      .post<ApiResult<ProjectDetailResponse>>(`/api/admin/projects/${id}/contract/generate`)
      .then((r) => r.data),

  invoices: () =>
    apiClient
      .get<ApiResult<InvoiceResponse[]>>('/api/admin/invoices')
      .then((r) => r.data),

  confirmPayment: (id: string) =>
    apiClient
      .patch<ApiResult<InvoiceResponse>>(`/api/admin/invoices/${id}/confirm`)
      .then((r) => r.data),

  /** Returns a reported SWIFT transfer as not received (US-133). */
  rejectTransfer: (id: string, reason: string) =>
    apiClient
      .post<ApiResult<InvoiceResponse>>(`/api/admin/invoices/${id}/transfer-rejection`, { reason })
      .then((r) => r.data),

  /** Invoices delivered story points; a used `requestId` returns the first invoice (US-140). */
  createPeriodInvoice: (projectId: string, body: PeriodInvoiceRequest) =>
    apiClient
      .post<ApiResult<InvoiceResponse>>(`/api/admin/projects/${projectId}/period-invoices`, body)
      .then((r) => r.data),

  voidInvoice: (id: string, reason: string) =>
    apiClient
      .post<ApiResult<InvoiceResponse>>(`/api/admin/invoices/${id}/void`, { reason })
      .then((r) => r.data),

  updateProject: (id: string, body: AdminUpdateProjectRequest) =>
    apiClient
      .patch<ApiResult<ProjectDetailResponse>>(`/api/admin/projects/${id}`, body)
      .then((r) => r.data),

  setPointRate: (id: string, pointRate: number) =>
    apiClient
      .patch<ApiResult<ProjectSummaryResponse>>(`/api/admin/projects/${id}/point-rate`, {
        pointRate,
      } satisfies SetPointRateRequest)
      .then((r) => r.data),

  setPrice: (id: string, price: number, developmentDays: number) =>
    apiClient
      .patch<ApiResult<ProjectSummaryResponse>>(`/api/admin/projects/${id}/price`, {
        price,
        developmentDays,
      })
      .then((r) => r.data),
}

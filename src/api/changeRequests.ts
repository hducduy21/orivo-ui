import { apiClient } from './client'
import type {
  ApiResult,
  ChangeRequestDetail,
  ChangeRequestSummary,
  CustomerSignRequest,
  SignCodeResponse,
  IdentityVerificationRequest,
  OrivoSignRequest,
  PriceDecision,
} from './types'

export interface NewChangeRequest {
  title: string
  description: string
  files: File[]
}

export const changeRequestsApi = {
  list: (projectId: string) =>
    apiClient
      .get<ApiResult<ChangeRequestSummary[]>>(`/api/projects/${projectId}/change-requests`)
      .then((r) => r.data),

  create: (projectId: string, { title, description, files }: NewChangeRequest) => {
    const form = new FormData()
    form.append('title', title)
    form.append('description', description)
    files.forEach((file) => form.append('files', file))
    return apiClient
      .post<ApiResult<ChangeRequestDetail>>(`/api/projects/${projectId}/change-requests`, form, {
        headers: { 'Content-Type': undefined },
      })
      .then((r) => r.data)
  },

  get: (crId: string) =>
    apiClient
      .get<ApiResult<ChangeRequestDetail>>(`/api/change-requests/${crId}`)
      .then((r) => r.data),

  startAnalysis: (crId: string) =>
    apiClient
      .post<ApiResult<ChangeRequestDetail>>(`/api/admin/change-requests/${crId}/start-analysis`)
      .then((r) => r.data),

  reject: (crId: string, reason: string) =>
    apiClient
      .post<ApiResult<ChangeRequestDetail>>(`/api/admin/change-requests/${crId}/reject`, { reason })
      .then((r) => r.data),

  /** BUILD -> HANDOVER (admin, US-65). */
  advance: (crId: string) =>
    apiClient
      .post<ApiResult<ChangeRequestDetail>>(`/api/admin/change-requests/${crId}/advance`)
      .then((r) => r.data),

  complete: (crId: string) =>
    apiClient
      .post<ApiResult<ChangeRequestDetail>>(`/api/admin/change-requests/${crId}/complete`)
      .then((r) => r.data),

  cancel: (crId: string, reason: string) =>
    apiClient
      .post<ApiResult<ChangeRequestDetail>>(`/api/admin/change-requests/${crId}/cancel`, { reason })
      .then((r) => r.data),

  withdraw: (crId: string) =>
    apiClient
      .post<ApiResult<ChangeRequestDetail>>(`/api/change-requests/${crId}/withdraw`)
      .then((r) => r.data),

  setPrice: (crId: string, price: number, deposit: number) =>
    apiClient
      .patch<ApiResult<ChangeRequestDetail>>(`/api/admin/change-requests/${crId}/price`, {
        price,
        deposit,
      })
      .then((r) => r.data),

  /** `price` and `deposit` are the values the owner is looking at (stale-price guard). */
  decidePrice: (crId: string, status: PriceDecision, price: number, deposit: number) =>
    apiClient
      .post<ApiResult<ChangeRequestDetail>>(`/api/change-requests/${crId}/price-confirmation`, {
        status,
        price,
        deposit,
      })
      .then((r) => r.data),

  /** Retry of the appendix generation (admin). */
  generateAppendix: (crId: string) =>
    apiClient
      .post<ApiResult<ChangeRequestDetail>>(`/api/admin/change-requests/${crId}/appendix/generate`)
      .then((r) => r.data),

  /** Raw PDF bytes (not wrapped in ApiResponse). */
  appendix: (crId: string) =>
    apiClient
      .get<Blob>(`/api/change-requests/${crId}/appendix`, { responseType: 'blob' })
      .then((r) => r.data),

  requestSignCode: (crId: string) =>
    apiClient
      .post<ApiResult<SignCodeResponse>>(`/api/change-requests/${crId}/appendix/sign-code`)
      .then((r) => r.data),

  customerSign: (crId: string, data: CustomerSignRequest) =>
    apiClient
      .post<
        ApiResult<ChangeRequestDetail>
      >(`/api/change-requests/${crId}/appendix/customer-sign`, data)
      .then((r) => r.data),

  verifyIdentity: (crId: string, data: IdentityVerificationRequest) =>
    apiClient
      .post<
        ApiResult<ChangeRequestDetail>
      >(`/api/admin/change-requests/${crId}/appendix/identity-verification`, data)
      .then((r) => r.data),

  orivoSign: (crId: string, data: OrivoSignRequest) =>
    apiClient
      .post<
        ApiResult<ChangeRequestDetail>
      >(`/api/admin/change-requests/${crId}/appendix/orivo-sign`, data)
      .then((r) => r.data),

  /** Attachment download (US-30): raw PDF bytes plus the `Content-Disposition` header. */
  downloadAppendix: (crId: string) =>
    apiClient
      .get<Blob>(`/api/change-requests/${crId}/appendix`, {
        params: { download: true },
        responseType: 'blob',
      })
      .then((r) => ({
        blob: r.data,
        disposition: (r.headers?.['content-disposition'] as string | undefined) ?? null,
      })),

  /** Raw file bytes (not wrapped in ApiResponse). */
  attachment: (crId: string, attachmentId: string) =>
    apiClient
      .get<Blob>(`/api/change-requests/${crId}/attachments/${attachmentId}`, {
        responseType: 'blob',
      })
      .then((r) => r.data),
}

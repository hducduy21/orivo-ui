import { apiClient } from './client'
import type {
  ApiResult, ContractDocument, ProjectSummaryResponse, ProjectDetailResponse,
  ProjectActivityResponse, ProjectReferenceResponse, CreateProjectRequest,
  PriceConfirmationRequest, SignerInfoRequest, CustomerSignRequest,
  SignCodeResponse,
} from './types'

export const projectsApi = {
  list: () =>
    apiClient
      .get<ApiResult<ProjectSummaryResponse[]>>('/api/projects')
      .then((r) => r.data),

  create: (data: CreateProjectRequest, files?: File[]) => {
    const form = new FormData()
    form.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }))
    files?.filter((f) => f.size > 0).forEach((f) => form.append('files', f))
    return apiClient
      .post<ApiResult<ProjectSummaryResponse>>('/api/projects', form, {
        headers: { 'Content-Type': undefined },
      })
      .then((r) => r.data)
  },

  get: (id: string) =>
    apiClient
      .get<ApiResult<ProjectDetailResponse>>(`/api/projects/${id}`)
      .then((r) => r.data),

  contractDocuments: (id: string) =>
    apiClient
      .get<ApiResult<ContractDocument[]>>(`/api/projects/${id}/contract-documents`)
      .then((r) => r.data),

  activity: (id: string) =>
    apiClient
      .get<ApiResult<ProjectActivityResponse[]>>(`/api/projects/${id}/activity`)
      .then((r) => r.data),

  references: (id: string) =>
    apiClient
      .get<ApiResult<ProjectReferenceResponse[]>>(`/api/projects/${id}/references`)
      .then((r) => r.data),

  reference: (id: string, referenceId: string) =>
    apiClient
      .get<ApiResult<ProjectReferenceResponse>>(`/api/projects/${id}/references/${referenceId}`)
      .then((r) => r.data),

  addReferences: (id: string, files: File[]) => {
    const form = new FormData()
    files.filter((f) => f.size > 0).forEach((f) => form.append('files', f))
    return apiClient
      .post<ApiResult<ProjectReferenceResponse[]>>(`/api/projects/${id}/references`, form, {
        headers: { 'Content-Type': undefined },
      })
      .then((r) => r.data)
  },

  /** Raw PDF bytes (not wrapped in ApiResponse). */
  contract: (id: string) =>
    apiClient
      .get<Blob>(`/api/projects/${id}/contract`, { responseType: 'blob' })
      .then((r) => r.data),

  /** Attachment download (US-23): raw PDF bytes plus the `Content-Disposition` header. */
  downloadContract: (id: string) =>
    apiClient
      .get<Blob>(`/api/projects/${id}/contract`, { params: { download: true }, responseType: 'blob' })
      .then((r) => ({
        blob: r.data,
        disposition: (r.headers?.['content-disposition'] as string | undefined) ?? null,
      })),

  regenerateContract: (id: string, data: SignerInfoRequest) =>
    apiClient
      .post<ApiResult<ProjectDetailResponse>>(`/api/projects/${id}/contract/regenerate`, data)
      .then((r) => r.data),

  requestSignCode: (id: string) =>
    apiClient
      .post<ApiResult<SignCodeResponse>>(`/api/projects/${id}/contract/sign-code`)
      .then((r) => r.data),

  customerSign: (id: string, data: CustomerSignRequest) =>
    apiClient
      .post<ApiResult<ProjectDetailResponse>>(`/api/projects/${id}/contract/customer-sign`, data)
      .then((r) => r.data),

  submitPriceDecision: (id: string, status: PriceConfirmationRequest['status'], pointRate?: number) =>
    apiClient
      .post<ApiResult<ProjectDetailResponse>>(`/api/projects/${id}/price-confirmation`, (pointRate === undefined ? { status } : { status, pointRate }) satisfies PriceConfirmationRequest)
      .then((r) => r.data),
}

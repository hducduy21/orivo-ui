import { apiClient, rawClient } from './client'
import type {
  ApiResult,
  ProjectInviteClaimResponse,
  ProjectInviteView,
  ProjectLeadDetail,
  ProjectLeadPage,
  ProjectLeadRequest,
  ProjectLeadSource,
  ProjectLeadStatus,
  WebsiteLeadRequest,
} from './types'

export const publicLeadsApi = {
  /** US-107. `rawClient`: never sends a bearer token. */
  submit: (body: WebsiteLeadRequest) =>
    rawClient.post<void>('/api/public/project-leads', body).then(() => undefined),
}

export const projectInviteApi = {
  /** The share token travels only in the `X-Invite-Token` header, never in a URL. */
  get: (token: string) =>
    apiClient
      .get<ApiResult<ProjectInviteView>>('/api/public/project-invite', {
        headers: { 'X-Invite-Token': token },
      })
      .then((r) => r.data),
  /** US-105. Repeating it as the same user returns the same project. */
  claim: (token: string) =>
    apiClient
      .post<ApiResult<ProjectInviteClaimResponse>>('/api/project-invite/claim', undefined, {
        headers: { 'X-Invite-Token': token },
      })
      .then((r) => r.data),
}

export interface LeadListParams {
  status?: ProjectLeadStatus
  source?: ProjectLeadSource
  q?: string
  page?: number
  size?: number
}

const detail = (request: Promise<{ data: ApiResult<ProjectLeadDetail> }>) =>
  request.then((r) => r.data)
const leadUrl = (id: string) => `/api/admin/leads/${encodeURIComponent(id)}`

export const adminLeadsApi = {
  list: (params: LeadListParams) =>
    apiClient.get<ApiResult<ProjectLeadPage>>('/api/admin/leads', { params }).then((r) => r.data),
  get: (id: string) => detail(apiClient.get(leadUrl(id))),
  create: (body: ProjectLeadRequest) => detail(apiClient.post('/api/admin/leads', body)),
  update: (id: string, body: ProjectLeadRequest) => detail(apiClient.put(leadUrl(id), body)),
  createLink: (id: string) => detail(apiClient.post(`${leadUrl(id)}/link`)),
  revokeLink: (id: string) => detail(apiClient.delete(`${leadUrl(id)}/link`)),
  renewLink: (id: string) => detail(apiClient.post(`${leadUrl(id)}/link/renew`)),
  regenerateLink: (id: string) => detail(apiClient.post(`${leadUrl(id)}/link/regenerate`)),
  sendEmail: (id: string, language: 'vi' | 'en') =>
    detail(apiClient.post(`${leadUrl(id)}/send-email`, { language })),
  cancel: (id: string) => detail(apiClient.post(`${leadUrl(id)}/cancel`)),
}

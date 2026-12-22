import { rawClient } from './client'
import type { WebsiteLeadRequest } from './types'

export const publicLeadsApi = {
  /** US-107. `rawClient`: never sends a bearer token. */
  submit: (body: WebsiteLeadRequest) =>
    rawClient.post<void>('/api/public/project-leads', body).then(() => undefined),
}

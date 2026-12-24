import { apiClient } from './client'
import type { ApiResult, InvoiceResponse, InvoiceStatsResponse, PayOsPaymentResponse } from './types'

export const invoicesApi = {
  list: () =>
    apiClient
      .get<ApiResult<InvoiceResponse[]>>('/api/invoices')
      .then((r) => r.data),

  stats: () =>
    apiClient
      .get<ApiResult<InvoiceStatsResponse>>('/api/invoices/stats')
      .then((r) => r.data),

  /** "I have transferred" of a SWIFT invoice (US-132). */
  reportTransfer: (id: string) =>
    apiClient
      .post<ApiResult<InvoiceResponse>>(`/api/invoices/${id}/transfer-report`)
      .then((r) => r.data),

  payos: (id: string) =>
    apiClient
      .post<ApiResult<PayOsPaymentResponse>>(`/api/invoices/${id}/payos`)
      .then((r) => r.data),
}

import { apiClient } from './client'
import type {
  AdminSwiftSettingsResponse,
  ApiResult,
  SwiftDetails,
  SwiftSettingsResponse,
} from './types'

const ADMIN_SWIFT = '/api/admin/payment-settings/swift'

export const paymentSettingsApi = {
  /** Read on every open of the transfer dialog; never cached. */
  swift: () =>
    apiClient
      .get<ApiResult<SwiftSettingsResponse>>('/api/payment-settings/swift')
      .then((r) => r.data),

  adminSwift: () =>
    apiClient.get<ApiResult<AdminSwiftSettingsResponse>>(ADMIN_SWIFT).then((r) => r.data),

  saveSwift: (details: SwiftDetails) =>
    apiClient.put<ApiResult<AdminSwiftSettingsResponse>>(ADMIN_SWIFT, details).then((r) => r.data),
}

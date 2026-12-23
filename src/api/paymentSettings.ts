import { apiClient } from './client'
import type { AdminSwiftSettingsResponse, ApiResult, SwiftDetails } from './types'

const ADMIN_SWIFT = '/api/admin/payment-settings/swift'

export const paymentSettingsApi = {
  adminSwift: () =>
    apiClient.get<ApiResult<AdminSwiftSettingsResponse>>(ADMIN_SWIFT).then((r) => r.data),

  saveSwift: (details: SwiftDetails) =>
    apiClient.put<ApiResult<AdminSwiftSettingsResponse>>(ADMIN_SWIFT, details).then((r) => r.data),
}

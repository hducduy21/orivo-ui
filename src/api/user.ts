import { apiClient } from './client'
import type {
  ApiResult, UserProfileResponse, NotificationPreferenceResponse,
  UpdateProfileRequest, NotificationPreferenceRequest, CustomerCountry,
} from './types'

export const userApi = {
  profile: () =>
    apiClient
      .get<ApiResult<UserProfileResponse>>('/api/users/me')
      .then((r) => r.data),

  updateProfile: (data: UpdateProfileRequest) =>
    apiClient
      .put<ApiResult<UserProfileResponse>>('/api/users/me', data)
      .then((r) => r.data),

  /** US-126: the first-time country answer of a Google account. */
  confirmCountry: (country: CustomerCountry) =>
    apiClient
      .patch<ApiResult<UserProfileResponse>>('/api/users/me', { country })
      .then((r) => r.data),

  uploadAvatar: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return apiClient
      .post<ApiResult<UserProfileResponse>>('/api/users/me/avatar', form, {
        headers: { 'Content-Type': undefined },
      })
      .then((r) => r.data)
  },

  notificationPreferences: () =>
    apiClient
      .get<ApiResult<NotificationPreferenceResponse>>('/api/users/me/notification-preferences')
      .then((r) => r.data),

  updateNotificationPreferences: (data: NotificationPreferenceRequest) =>
    apiClient
      .put<ApiResult<NotificationPreferenceResponse>>('/api/users/me/notification-preferences', data)
      .then((r) => r.data),

  consentPrivacyPolicy: (accepted: boolean) =>
    apiClient
      .patch<ApiResult<null>>('/api/users/me/privacy-policy-consent', { accepted })
      .then((r) => r.data),
}

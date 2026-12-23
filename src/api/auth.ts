import { apiClient } from './client'
import type { CustomerCountry } from './types'

export interface AuthResponse {
  token: string
  tokenType: string
  refreshToken: string
  userId: string
  email: string
  fullName: string
  role: 'ADMIN' | 'CUSTOMER'
  /** US-126; absent until the backend sends it. */
  country?: CustomerCountry
}

export interface ApiResult<T> {
  success: boolean
  message: string
  data: T | null
}

export const authApi = {
  login: (email: string, password: string) =>
    apiClient
      .post<ApiResult<AuthResponse>>('/api/auth/login', { email, password })
      .then((r) => r.data),

  register: (data: { email: string; password: string; fullName: string; phone?: string; companyName?: string; privacyPolicyAccepted: boolean }) =>
    apiClient
      .post<ApiResult<AuthResponse>>('/api/auth/register', data)
      .then((r) => r.data),

  refresh: (refreshToken: string) =>
    apiClient
      .post<ApiResult<AuthResponse>>('/api/auth/refresh', { refreshToken })
      .then((r) => r.data),

  logout: (refreshToken: string) =>
    apiClient
      .post<ApiResult<null>>('/api/auth/logout', { refreshToken })
      .then((r) => r.data),

  googleAuth: (code: string, redirectUri: string, privacyPolicyAccepted: boolean) =>
    apiClient
      .post<ApiResult<AuthResponse>>('/api/auth/google', { code, redirectUri, privacyPolicyAccepted })
      .then((r) => r.data),
}

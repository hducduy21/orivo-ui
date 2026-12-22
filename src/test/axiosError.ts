import { AxiosError, type InternalAxiosRequestConfig } from 'axios'

export function axiosError(status: number, data?: unknown, headers: Record<string, string> = {}) {
  const config = {} as InternalAxiosRequestConfig
  return new AxiosError('failed', 'ERR', config, null, {
    status,
    statusText: '',
    headers,
    config,
    data,
  })
}

import axios from 'axios'
import type { ProjectContractType } from '../api/types'
import type { TFn } from './i18n'
import { formatMoney } from './money'

/** Largest rate per point the server accepts. */
export const MAX_POINT_RATE = 999999.99

/** A null contract type is Fixed Price. */
export function isContinuous(p: { contractType?: ProjectContractType | null }): boolean {
  return p.contractType === 'CONTINUOUS'
}

/** `2,00 USD / point`, or a dash before the first rate. */
export function rateText(
  rate: number | null | undefined,
  currency: string | null | undefined,
  t: TFn,
): string {
  return rate != null ? t('continuous.ratePerPoint', { rate: formatMoney(rate, currency) }) : '—'
}

const CODES = [
  'WRONG_CONTRACT_MODEL',
  'CONTRACT_TYPE_NOT_CHANGEABLE',
  'PRICE_NOT_POSITIVE',
  'PRICE_OUT_OF_RANGE',
  'PRICE_DECIMALS_NOT_ALLOWED',
  'PRICE_ALREADY_CONFIRMED',
  'INVALID_STEP',
]

type ErrorBody = { code?: string; data?: { pointRate?: number; currency?: string } | null }

/** Localized text of a US-137 error code, otherwise null. */
export function continuousErrorText(err: unknown, t: TFn): string | null {
  if (!axios.isAxiosError<ErrorBody>(err)) return null
  const code = err.response?.data?.code
  if (code === 'POINT_RATE_CHANGED') {
    const data = err.response?.data?.data
    return data?.pointRate != null
      ? t('continuous.errors.POINT_RATE_CHANGED', {
          rate: formatMoney(data.pointRate, data.currency),
        })
      : t('continuous.errors.POINT_RATE_CHANGED_NO_RATE')
  }
  return code && CODES.includes(code) ? t(`continuous.errors.${code}`) : null
}

import axios from 'axios'
import type {
  ProjectContractType,
  ProjectStatus,
  ProjectStep,
  ProjectSummaryResponse,
} from '../api/types'
import type { TFn } from './i18n'
import { formatMoney } from './money'
import { canAdvanceStage, stageFromStep } from './projectStep'

/** Largest rate per point the server accepts. */
export const MAX_POINT_RATE = 999999.99

/** A null contract type is Fixed Price. */
export function isContinuous(p: { contractType?: ProjectContractType | null }): boolean {
  return p.contractType === 'CONTINUOUS'
}

export const STAGE_KEYS = ['requirements', 'confirm', 'build', 'handover'] as const

type Modelled = { contractType?: ProjectContractType | null }

/** A continuous project never reaches handover (US-141). */
export function stageKeysOf(p: Modelled): readonly (typeof STAGE_KEYS)[number][] {
  return isContinuous(p) ? STAGE_KEYS.slice(0, 3) : STAGE_KEYS
}

/** BUILD -> HANDOVER does not exist on a continuous project. */
export function canAdvanceProject(p: Modelled & { step: ProjectStep }): boolean {
  return canAdvanceStage(p.step) && !(isContinuous(p) && p.step === 'BUILD')
}

/** Shown where a fixed price project has its percent: status, "In development" or the stage. */
export function continuousStateText(
  p: { status: ProjectStatus; step: ProjectStep },
  t: TFn,
): string {
  if (p.status !== 'ACTIVE') return t(`projectStatus.${p.status}`)
  return stageText(p.step, t)
}

/** The stage name of a continuous project, BUILD reading "In development". */
export function stageText(step: ProjectStep, t: TFn): string {
  const stage = stageFromStep(step)
  return stage === 'BUILD'
    ? t('continuous.inDevelopment')
    : t(`stage.${stage.toLowerCase()}`)
}

/** The list values of a continuous project; amounts are in the project currency. */
export function continuousValue(
  p: Pick<ProjectSummaryResponse, 'pointRate' | 'currency' | 'billing'>,
  t: TFn,
) {
  const money = (n: number) => formatMoney(n, p.currency)
  return {
    rate: p.pointRate != null ? rateText(p.pointRate, p.currency, t) : null,
    billed: p.billing ? t('continuous.value.billed', { amount: money(p.billing.billedAmount) }) : null,
    outstanding:
      p.billing && p.billing.outstandingAmount > 0
        ? t('continuous.value.outstanding', { amount: money(p.billing.outstandingAmount) })
        : null,
  }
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

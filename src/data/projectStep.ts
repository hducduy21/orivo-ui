import type {
  ProjectDetailResponse,
  ProjectStage,
  ProjectStatus,
  ProjectStep,
} from '../api/types'
import type { TFn } from './i18n'

/** What the price UI shows; derived from `step`. */
export type PriceState = 'ESTIMATING' | 'WAITING_CONFIRMATION' | 'RE_ESTIMATE' | 'CONFIRMED'

interface StagedProject {
  step: ProjectStep
}

/** The stage is the prefix of the step (US-67). An unknown future step reads as requirements. */
export function stageFromStep(step: ProjectStep): ProjectStage {
  if (step.startsWith('CONFIRM')) return 'CONFIRM'
  if (step.startsWith('BUILD')) return 'BUILD'
  if (step.startsWith('HANDOVER')) return 'HANDOVER'
  return 'REQUIREMENTS'
}

/** BUG-134: a COMPLETED project always shows 100%; the stored value may be stale. */
export function displayProgress(p: { status: ProjectStatus; progress: number }): number {
  return p.status === 'COMPLETED' ? 100 : p.progress
}

/** False where the step only repeats the stage name shown beside it. */
export function addsToStageLabel(step: ProjectStep): boolean {
  return step !== 'BUILD' && step !== 'HANDOVER'
}

/** The price is locked from CONFIRM_PRICE_CONFIRMED on, including every later stage. */
export function priceStateOf({ step }: StagedProject): PriceState {
  const stage = stageFromStep(step)
  if (stage === 'BUILD' || stage === 'HANDOVER') return 'CONFIRMED'
  if (step === 'CONFIRM_PRICE_CONFIRMED' || step.startsWith('CONFIRM_CONTRACT_'))
    return 'CONFIRMED'
  if (step === 'CONFIRM_PRICE_WAITING_CONFIRMATION') return 'WAITING_CONFIRMATION'
  if (step === 'CONFIRM_PRICE_RE_ESTIMATE') return 'RE_ESTIMATE'
  return 'ESTIMATING'
}

/** The customer may confirm or ask for a re-estimate only at this step. */
export function canDecidePrice({ step }: StagedProject): boolean {
  return step === 'CONFIRM_PRICE_WAITING_CONFIRMATION'
}

/** Mirrors the steps accepted by `PATCH /api/admin/projects/{id}/price`. */
export function canSetPrice({ step }: StagedProject): boolean {
  return (
    step === 'CONFIRM_PRICE_ESTIMATING' ||
    step === 'CONFIRM_PRICE_WAITING_CONFIRMATION' ||
    step === 'CONFIRM_PRICE_RE_ESTIMATE'
  )
}

type ContractProject = StagedProject &
  Pick<ProjectDetailResponse, 'status' | 'contract' | 'contractAvailable'>

/** A project awaiting signature without a generated file on a contract record (pre-record data). */
export function isLegacyContract({ step, contract, contractAvailable }: ContractProject): boolean {
  return (
    step === 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN' && (contract == null || !contractAvailable)
  )
}

/** Mirrors the guard of `POST /api/admin/projects/{id}/contract/generate`. */
export function canGenerateContract(project: ContractProject): boolean {
  const { step, status } = project
  return (
    status === 'ACTIVE' &&
    (step === 'CONFIRM_PRICE_CONFIRMED' ||
      step === 'CONFIRM_CONTRACT_GENERATING' ||
      isLegacyContract(project))
  )
}

/** The contract step the customer is told about, if any. */
export function contractNoticeStep({ step, status }: StagedProject & { status: ProjectStatus }) {
  if (status !== 'ACTIVE') return null
  return step === 'CONFIRM_CONTRACT_GENERATING' ||
    step === 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN'
    ? step
    : null
}

/** CONFIRM -> BUILD happens only through the Orivo contract signature, and HANDOVER is final. */
export function canAdvanceStage(step: ProjectStep): boolean {
  return step === 'REQUIREMENT_ANALYSIS' || step === 'BUILD'
}

/** Translated step name; unknown values are shown as they are. */
export function stepLabel(step: string, t: TFn): string {
  const key = `step.${step}`
  const label = t(key)
  return label === key ? step : label
}

/** A project's own contract waits for the signer information until the identity is verified. */
export function projectStepLabel(
  { step, identityVerifiedAt }: Pick<ProjectDetailResponse, 'step' | 'identityVerifiedAt'>,
  t: TFn,
): string {
  return step === 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN' && !identityVerifiedAt
    ? t('step.CONFIRM_CONTRACT_AWAITING_SIGNER_INFO')
    : stepLabel(step, t)
}

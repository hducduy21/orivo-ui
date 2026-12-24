import type { ContractDocument, InvoiceResponse, ProjectStep } from '../api/types'
import { isAppendixToSign } from './contractDocuments'
import { isOpenInvoice, isUnpaidInvoice } from './invoiceStatus'

export type BannerAction =
  | 'confirmPrice'
  | 'reEstimate'
  | 'confirmSigner'
  | 'sign'
  | 'signAppendices'
  | 'pay'

export interface Banner {
  /** `projectDetail.banner.<key>`. */
  key: string
  /** Yellow banner: the customer has something to do. */
  needsAction: boolean
  actions: BannerAction[]
}

const WAIT: Partial<Record<ProjectStep, string>> = {
  REQUIREMENT_ANALYSIS: 'REQUIREMENT_ANALYSIS',
  CONFIRM_PRICE_ESTIMATING: 'CONFIRM_PRICE_ESTIMATING',
  CONFIRM_PRICE_RE_ESTIMATE: 'CONFIRM_PRICE_RE_ESTIMATE',
  CONFIRM_PRICE_CONFIRMED: 'CONTRACT_GENERATING',
  CONFIRM_CONTRACT_GENERATING: 'CONTRACT_GENERATING',
  CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION: 'CONTRACT_VERIFY',
  CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN: 'CONTRACT_REVIEW',
  CONFIRM_CONTRACT_SIGNED: 'CONTRACT_REVIEW',
}

export function appendicesToSign(docs: ContractDocument[] | null | undefined): number {
  return (docs ?? []).filter(isAppendixToSign).length
}

export function signedContracts(docs: ContractDocument[] | null | undefined): number {
  return (docs ?? []).filter((d) => d.status === 'FULLY_SIGNED').length
}

/**
 * An unpaid invoice of the project: any at BUILD, only the final balance at HANDOVER (G3). One
 * that can be paid comes before one waiting for confirmation (US-132).
 */
export function payableInvoice(
  step: ProjectStep,
  projectCode: string,
  invoices: InvoiceResponse[] | null | undefined,
): InvoiceResponse | null {
  const unpaid = (invoices ?? []).filter(
    (i) =>
      i.projectCode === projectCode &&
      isUnpaidInvoice(i) &&
      (step !== 'HANDOVER' || i.kind === 'FINAL_BALANCE'),
  )
  return unpaid.find(isOpenInvoice) ?? unpaid[0] ?? null
}

/** The action banner of an ACTIVE project (US-78); null for other statuses (US-91). */
export function bannerFor(
  step: ProjectStep,
  appendices: number,
  invoice: InvoiceResponse | null,
  identityVerified = false,
): Banner {
  if (step === 'CONFIRM_PRICE_WAITING_CONFIRMATION')
    return {
      key: 'CONFIRM_PRICE_WAITING_CONFIRMATION',
      needsAction: true,
      actions: ['confirmPrice', 'reEstimate'],
    }
  if (step === 'CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN')
    return identityVerified
      ? { key: step, needsAction: true, actions: ['sign'] }
      : { key: 'CONFIRM_SIGNER', needsAction: true, actions: ['confirmSigner'] }
  if (step === 'BUILD' && appendices > 0)
    return { key: 'APPENDICES', needsAction: true, actions: ['signAppendices'] }
  if ((step === 'BUILD' || step === 'HANDOVER') && invoice?.status === 'AWAITING_CONFIRMATION')
    return { key: 'PAY_WAITING', needsAction: false, actions: [] }
  if ((step === 'BUILD' || step === 'HANDOVER') && invoice)
    return {
      key: step === 'HANDOVER' ? 'PAY_FINAL' : 'PAY',
      needsAction: true,
      actions: ['pay'],
    }
  if (step === 'BUILD') return { key: 'BUILD', needsAction: false, actions: [] }
  if (step === 'HANDOVER') return { key: 'HANDOVER', needsAction: false, actions: [] }
  return { key: WAIT[step] ?? 'REQUIREMENT_ANALYSIS', needsAction: false, actions: [] }
}

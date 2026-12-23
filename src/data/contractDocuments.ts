import type { ContractDocument, ContractDocumentStatus } from '../api/types'

export const DOCUMENT_STATUS_ICON: Record<ContractDocumentStatus, string> = {
  AWAITING_CUSTOMER_SIGNATURE: '○',
  AWAITING_IDENTITY_VERIFICATION: '○',
  AWAITING_ORIVO_SIGNATURE: '◐',
  FULLY_SIGNED: '✓',
  CANCELLED: '✕',
}

export const DOCUMENT_STATUS_COLOR: Record<ContractDocumentStatus, string> = {
  AWAITING_CUSTOMER_SIGNATURE: 'var(--accent-amber)',
  AWAITING_IDENTITY_VERIFICATION: 'var(--accent-amber)',
  AWAITING_ORIVO_SIGNATURE: 'var(--blue-600)',
  FULLY_SIGNED: 'var(--status-completed)',
  CANCELLED: 'var(--app-ink3)',
}

/** Stable id of a document: the contract is unique, an appendix is its CR. */
export function documentKey(doc: Pick<ContractDocument, 'type' | 'changeRequestId'>): string {
  return doc.type === 'CONTRACT' ? 'contract' : `cr:${doc.changeRequestId}`
}

/** The chosen document if it is still listed, else the first (the main contract comes first). */
export function selectedDocument(
  docs: ContractDocument[],
  key: string | null,
): ContractDocument | null {
  return docs.find((d) => documentKey(d) === key) ?? docs[0] ?? null
}

/** An appendix the owner can sign now: generated and the identity verified for it (US-117). */
export function isAppendixToSign(doc: ContractDocument): boolean {
  return (
    doc.type === 'APPENDIX' &&
    doc.status === 'AWAITING_CUSTOMER_SIGNATURE' &&
    !!doc.identityVerifiedAt
  )
}

/**
 * The label key of a document's status. The server reports AWAITING_CUSTOMER_SIGNATURE also before
 * the identity is verified, when the owner cannot sign yet.
 */
export function documentStatusKey(
  doc: Pick<ContractDocument, 'type' | 'status' | 'identityVerifiedAt'>,
): string {
  if (doc.status !== 'AWAITING_CUSTOMER_SIGNATURE' || doc.identityVerifiedAt)
    return `contractDocs.status.${doc.status}`
  return doc.type === 'CONTRACT'
    ? 'contractDocs.status.AWAITING_SIGNER_INFO'
    : 'contractDocs.status.AWAITING_IDENTITY_VERIFICATION'
}

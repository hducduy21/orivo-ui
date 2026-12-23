import type { CustomerSignRequest } from '../api/types'

export const SIGN_PLACE_MAX = 30

/** The place as the server checks it: NFC-normalized and trimmed. */
export function normalizePlace(place: string): string {
  return place.normalize('NFC').trim()
}

/** Error key under `contractView.sign.placeError.*`, or null when valid. */
export function validatePlace(place: string): 'required' | 'tooLong' | null {
  const value = normalizePlace(place)
  if (!value) return 'required'
  // Code points, as the server counts them.
  return [...value].length > SIGN_PLACE_MAX ? 'tooLong' : null
}

export interface SignState {
  /** Signer information is in the contract PDF (no unsaved edits). */
  ready: boolean
  /** PNG data URL of the drawn signature; null while the canvas is empty. */
  signature: string | null
  agreed: boolean
  place: string
}

export function canSign({ ready, signature, agreed, place }: SignState): boolean {
  return ready && signature !== null && agreed && validatePlace(place) === null
}

export function toSignRequest(
  signature: string,
  agreed: boolean,
  place: string,
): Omit<CustomerSignRequest, 'otpCode'> {
  return {
    signatureImage: signature.replace(/^data:image\/png;base64,/, ''),
    agreed,
    signPlace: normalizePlace(place),
  }
}

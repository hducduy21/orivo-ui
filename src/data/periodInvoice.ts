import { currencyOf } from './money'

export const MAX_POINTS = 10000
export const MAX_PERIOD_NOTE = 1000

/** Id of one opened form. `randomUUID` needs a secure context, `getRandomValues` does not. */
export function newRequestId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/** A whole number from 1 to 10000, otherwise null. */
export function parsePoints(text: string): number | null {
  if (!/^\d+$/.test(text.trim())) return null
  const points = Number(text.trim())
  return points >= 1 && points <= MAX_POINTS ? points : null
}

/** Preview only; the server computes the invoiced amount. */
export function previewAmount(points: number, rate: number, currency: string): number {
  const factor = currencyOf(currency) === 'VND' ? 1 : 100
  return Math.round(points * rate * factor) / factor
}

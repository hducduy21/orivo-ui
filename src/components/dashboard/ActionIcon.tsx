import type { ActionKind } from '../../data/dashboardActions'
import { Ico } from '../shared'

/** Icon of an action row on phones: a payment, a price, or something to sign. */
export function ActionIcon({ kind }: { kind: ActionKind }) {
  return kind === 'confirmPrice' || kind === 'payInvoice' ? <Ico.card /> : <Ico.doc />
}

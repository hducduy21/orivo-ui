import type { TFn } from './i18n'
import { formatMoney } from './money'

/**
 * US-129: texts the server writes itself, shown in the UI language. They are stored in English and
 * never migrated, so retired formats are matched too (`system-designs/activity-texts.md`).
 * Anything not listed is shown as stored, except that its amounts are rewritten.
 */
const FIXED_ACTIVITIES: Record<string, string> = {
  'Project created': 'projectCreated',
  'Project details updated': 'detailsUpdated',
  'Project links updated': 'linksUpdated',
  'Project paused': 'projectPaused',
  'Project resumed': 'projectResumed',
  'Project cancelled': 'projectCancelled',
  'Project completed': 'projectCompleted',
  'Progress data uploaded': 'progressUploaded',
  'Signer information submitted': 'signerSubmitted',
  'Identity verified by Orivo': 'identityVerified',
  'Identity verified by FIS': 'identityVerified',
  'Orivo signed the contract': 'orivoSigned',
  'FIS signed the contract': 'orivoSigned',
  'Customer signed the contract': 'customerSigned',
  'Customer requested identity verification': 'identityRequested',
}

/** `CR-0n <event>` */
const CR_EVENTS: Record<string, string> = {
  created: 'crCreated',
  'analysis started': 'crAnalysis',
  'price sent': 'crPriceSent',
  'price confirmed': 'crPriceConfirmed',
  rejected: 'crRejected',
  're-estimate requested': 'crReEstimate',
  'appendix generated': 'crAppendix',
  'identity verified by Orivo': 'crIdentity',
  'identity verified by FIS': 'crIdentity',
  'appendix signed by customer': 'crCustomerSigned',
  'appendix signed by Orivo': 'crOrivoSigned',
  'appendix signed by FIS': 'crOrivoSigned',
  'moved to handover': 'crHandover',
  completed: 'crCompleted',
  'withdrawn by customer': 'crWithdrawn',
  'cancelled by Orivo': 'crCancelled',
}

/** `VND 50,000,000` (current). */
const EN_AMOUNT = /^([A-Z]{3}) (\d{1,3}(?:,\d{3})*|\d+)(\.\d+)?$/
/** `50.000.000 VND` (retired). */
const VI_AMOUNT = /^(\d{1,3}(?:\.\d{3})*|\d+)(,\d+)? ([A-Z]{3})$/
/** `50000000.00` (oldest, no currency). */
const RAW_AMOUNT = /^\d+(\.\d+)?$/

/** Older rows store `2.000,00 USD`; newer ones `USD 2,000.00`. For texts matching no template. */
const OLD_AMOUNT = /(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+)(,\d{1,2})? (USD|VND)\b/g
const NEW_AMOUNT = /\b(USD|VND) (\d{1,3}(?:,\d{3})+|\d+)(\.\d{1,2})?(?![\d,])/g

const langOf = (t: TFn) => (t('notif.lang') === 'en' ? 'en' : 'vi')

/** One stored amount in any of the three formats. A raw one takes the project currency, if known. */
function amountText(stored: string, t: TFn, currency?: string | null): string {
  const lang = langOf(t)
  const en = EN_AMOUNT.exec(stored)
  if (en) return formatMoney(Number(en[2].replace(/,/g, '') + (en[3] ?? '')), en[1], lang)
  const old = VI_AMOUNT.exec(stored)
  if (old) {
    const value = Number(old[1].replace(/\./g, '') + (old[2] ?? '').replace(',', '.'))
    return formatMoney(value, old[3], lang)
  }
  if (!RAW_AMOUNT.test(stored)) return stored
  if (currency) return formatMoney(Number(stored), currency, lang)
  return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'de-DE').format(Number(stored))
}

function localizeAmounts(text: string, t: TFn): string {
  return text
    .replace(OLD_AMOUNT, (amount) => amountText(amount, t))
    .replace(NEW_AMOUNT, (amount) => amountText(amount, t))
}

/** Stage names in "Stage advanced to X": the enum in older rows, the English label in newer ones. */
const STAGES: Record<string, string> = {
  REQUIREMENTS: 'stage.requirements',
  Requirements: 'stage.requirements',
  CONFIRM: 'stage.confirm',
  Confirmation: 'stage.confirm',
  SIGN_OFF: 'stage.confirm',
  BUILD: 'stage.build',
  Build: 'stage.build',
  HANDOVER: 'stage.handover',
  Handover: 'stage.handover',
  DESIGN: 'stage.loop_design',
}

/**
 * Activities with values. Params named `amount` are money and `n` is a count (`<key>One` is used
 * for 1). A longer sentence comes before the shorter one it starts with.
 */
const PATTERN_ACTIVITIES: [RegExp, string, string[]][] = [
  [/^(\d+) reference file\(s\) added$/, 'filesAdded', ['n']],
  [/^Lead assigned: ([\s\S]+)$/, 'leadAssigned', ['name']],
  [/^Estimated the project cost at (.+) with (\d+) development days?$/, 'costEstimatedDays', ['amount', 'n']],
  [/^Estimated the project cost at (.+)$/, 'costEstimated', ['amount']],
  [/^Revised the project cost estimate to (.+) with (\d+) development days?$/, 'costRevisedDays', ['amount', 'n']],
  [/^Revised the project cost estimate to (.+)$/, 'costRevised', ['amount']],
  [/^Price set to (.+)$/, 'priceSet', ['amount']],
  [/^Confirmed the price estimate of (.+)$/, 'priceConfirmed', ['amount']],
  [/^Requested a re-estimate of the price (.+)$/, 'priceReEstimate', ['amount']],
  [/^Proposed a rate of (.+) per story point$/, 'rateProposed', ['amount']],
  [/^Revised the rate to (.+) per story point$/, 'rateRevised', ['amount']],
  [/^Confirmed the rate of (.+) per story point$/, 'rateConfirmed', ['amount']],
  [/^Requested a re-estimate of the rate of (.+) per story point$/, 'rateReEstimate', ['amount']],
  [/^Balance invoice (\S+) issued$/, 'balanceIssued', ['invoice']],
  [/^Period invoice (\S+) issued for (\d+) story points?$/, 'periodIssued', ['invoice', 'n']],
  [/^Invoice (\S+) voided$/, 'invoiceVoided', ['invoice']],
  [/^SWIFT transfer reported for invoice (.+)$/, 'swiftReported', ['invoice']],
  [/^SWIFT transfer confirmed for invoice (.+) after the (?:invoice|project) was cancelled$/, 'swiftConfirmedCancelled', ['invoice']],
  [/^SWIFT transfer confirmed for invoice (.+)$/, 'swiftConfirmed', ['invoice']],
  [/^SWIFT transfer not received for invoice (.+)$/, 'swiftNotReceived', ['invoice']],
  [/^Payment marked as paid outside the app for invoice (.+)$/, 'markedPaid', ['invoice']],
  [/^Payment confirmed for invoice (.+)$/, 'paymentConfirmed', ['invoice']],
  [/^Invoice (.+) paid via PayOS QR after the (?:invoice|project) was cancelled$/, 'invoicePaidPayosCancelled', ['invoice']],
  [/^Invoice (.+) paid via PayOS QR$/, 'invoicePaidPayos', ['invoice']],
  [/^Invoice (.+) paid$/, 'invoicePaid', ['invoice']],
  [/^Proposal v(\d+) uploaded$/, 'proposalUploaded', ['v']],
  [/^Proposal v(\d+) approved$/, 'proposalApproved', ['v']],
  [/^Proposal v(\d+) revision requested$/, 'proposalRevision', ['v']],
]

/** `currency` is the project's, used only for old amounts stored without one. */
export function activityText(action: string, t: TFn, currency?: string | null): string {
  const fixed = FIXED_ACTIVITIES[action]
  if (fixed) return t(`activity.actions.${fixed}`)
  const cr = /^(CR-\d+) (.+)$/.exec(action)
  if (cr && CR_EVENTS[cr[2]]) return t(`activity.actions.${CR_EVENTS[cr[2]]}`, { code: cr[1] })
  const stage = STAGES[/^Stage advanced to (\w+)$/.exec(action)?.[1] ?? '']
  if (stage) return t('activity.actions.stageAdvanced', { stage: t(stage) })
  for (const [pattern, key, names] of PATTERN_ACTIVITIES) {
    const match = pattern.exec(action)
    if (!match) continue
    const params = Object.fromEntries(
      names.map((name, i) => [
        name,
        name === 'amount' ? amountText(match[i + 1], t, currency) : match[i + 1],
      ]),
    )
    return t(`activity.actions.${params.n === '1' ? `${key}One` : key}`, params)
  }
  return localizeAmounts(action, t)
}

/** The customer's support channel is created with this fixed name. */
const SUPPORT_CHANNEL = 'Orivo support'

export function channelName(name: string, t: TFn): string {
  return name === SUPPORT_CHANNEL ? t('chat.supportName') : name
}

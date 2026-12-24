import type { TFn } from './i18n'
import { formatMoney } from './money'

/**
 * US-129: texts the server writes itself, shown in the UI language. They are stored in English;
 * anything not listed here (including older rows) is shown as stored, except that English surfaces
 * rewrite its amounts.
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
  'Orivo signed the contract': 'orivoSigned',
  'Customer signed the contract': 'customerSigned',
}

/** `CR-0n <event>` */
const CR_EVENTS: Record<string, string> = {
  created: 'crCreated',
  'analysis started': 'crAnalysis',
  rejected: 'crRejected',
  're-estimate requested': 'crReEstimate',
  'appendix generated': 'crAppendix',
  'identity verified by Orivo': 'crIdentity',
  'appendix signed by customer': 'crCustomerSigned',
  'appendix signed by Orivo': 'crOrivoSigned',
  'moved to handover': 'crHandover',
  completed: 'crCompleted',
  'withdrawn by customer': 'crWithdrawn',
  'cancelled by Orivo': 'crCancelled',
}

/** Older rows store `2.000,00 USD`; newer ones `USD 2,000.00`. */
const OLD_AMOUNT = /(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+)(,\d{1,2})? (USD|VND)\b/g
const NEW_AMOUNT = /\b(USD|VND) (\d{1,3}(?:,\d{3})+|\d+)(\.\d{1,2})?(?![\d,])/g

function localizeAmounts(text: string, t: TFn): string {
  const lang = t('notif.lang') === 'en' ? 'en' : 'vi'
  const money = (digits: string, currency: string) => formatMoney(Number(digits), currency, lang)
  return text
    .replace(OLD_AMOUNT, (_, whole: string, decimals: string | undefined, currency: string) =>
      money(whole.replace(/\./g, '') + (decimals ?? '').replace(',', '.'), currency),
    )
    .replace(NEW_AMOUNT, (_, currency: string, whole: string, decimals: string | undefined) =>
      money(whole.replace(/,/g, '') + (decimals ?? ''), currency),
    )
}

/** Stage names in "Stage advanced to X": the enum in older rows, the English label in newer ones. */
const STAGES: Record<string, string> = {
  REQUIREMENTS: 'requirements',
  Requirements: 'requirements',
  CONFIRM: 'confirm',
  Confirmation: 'confirm',
  BUILD: 'build',
  Build: 'build',
  HANDOVER: 'handover',
  Handover: 'handover',
}

/** Activities ending in an amount. */
const AMOUNT_ACTIVITIES: [RegExp, string][] = [
  [/^Estimated the project cost at (.+)$/, 'costEstimated'],
  [/^Confirmed the price estimate of (.+)$/, 'priceConfirmed'],
]

/** An estimate with priced development days appends them to the sentence. */
const ESTIMATE_WITH_DAYS = /^Estimated the project cost at (.+) with (\d+) development days?$/

/** Rate and invoice activities (US-137, US-140); `invoice` is the number, plus any `(CR-0n)`. */
const PATTERN_ACTIVITIES: [RegExp, string, string[]][] = [
  [/^Proposed a rate of (.+) per story point$/, 'rateProposed', ['amount']],
  [/^Confirmed the rate of (.+) per story point$/, 'rateConfirmed', ['amount']],
  [/^Period invoice (\S+) issued for (\d+) story points?$/, 'periodIssued', ['invoice', 'n']],
  [/^Invoice (\S+) voided$/, 'invoiceVoided', ['invoice']],
  [/^Invoice (\S+) paid via PayOS QR$/, 'invoicePaidPayos', ['invoice']],
  [/^Balance invoice (\S+) issued$/, 'balanceIssued', ['invoice']],
  [/^Payment marked as paid outside the app for invoice (.+)$/, 'markedPaid', ['invoice']],
  [/^SWIFT transfer confirmed for invoice (.+)$/, 'swiftConfirmed', ['invoice']],
]

export function activityText(action: string, t: TFn): string {
  const estimate = ESTIMATE_WITH_DAYS.exec(action)
  if (estimate) {
    const [, amount, days] = estimate
    const key = days === '1' ? 'costEstimatedOneDay' : 'costEstimatedDays'
    return t(`activity.actions.${key}`, { amount: localizeAmounts(amount, t), n: days })
  }
  const fixed = FIXED_ACTIVITIES[action]
  if (fixed) return t(`activity.actions.${fixed}`)
  const cr = /^(CR-\d+) (.+)$/.exec(action)
  if (cr && CR_EVENTS[cr[2]]) return t(`activity.actions.${CR_EVENTS[cr[2]]}`, { code: cr[1] })
  const files = /^(\d+) reference file\(s\) added$/.exec(action)
  if (files) return t('activity.actions.filesAdded', { n: files[1] })
  const stage = STAGES[/^Stage advanced to (\w+)$/.exec(action)?.[1] ?? '']
  if (stage) return t('activity.actions.stageAdvanced', { stage: t(`stage.${stage}`) })
  for (const [pattern, key, names] of PATTERN_ACTIVITIES) {
    const match = pattern.exec(action)
    if (!match) continue
    const params = Object.fromEntries(
      names.map((name, i) => [
        name,
        name === 'amount' ? localizeAmounts(match[i + 1], t) : match[i + 1],
      ]),
    )
    return t(`activity.actions.${params.n === '1' ? `${key}One` : key}`, params)
  }
  for (const [pattern, key] of AMOUNT_ACTIVITIES) {
    const match = pattern.exec(action)
    if (match) return t(`activity.actions.${key}`, { amount: localizeAmounts(match[1], t) })
  }
  return localizeAmounts(action, t)
}

/** The customer's support channel is created with this fixed name. */
const SUPPORT_CHANNEL = 'Orivo support'

export function channelName(name: string, t: TFn): string {
  return name === SUPPORT_CHANNEL ? t('chat.supportName') : name
}

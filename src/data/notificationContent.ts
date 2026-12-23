import type { NotificationResponse } from '../api/types'
import type { TFn } from './i18n'
import { currencyOf, formatMoney } from './money'
import { parseCalendarDate } from './serverDate'
import { formatUiDate } from './utils'

export interface NotificationText {
  title: string
  body: string
}

/** `50.000.000 VND` (vi), `50,000,000 VND` / `2,000.00 USD` (en), as in the emails (SD-epic-5 §7). */
function money(amount: string | undefined, currency: string | undefined, t: TFn) {
  const value = Number(amount)
  if (!amount || !currency || !Number.isFinite(value)) return undefined
  if (t('notif.lang') !== 'en') return formatMoney(value, currency)
  const digits = currencyOf(currency) === 'VND' ? 0 : 2
  const format = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
  return `${format.format(value)} ${currency}`
}

/** The label of an enum param; undefined for a value this client does not know. */
function label(group: string, value: string | undefined, t: TFn) {
  if (!value) return undefined
  const path = `notif.${group}.${value}`
  const text = t(path)
  return text === path ? undefined : text
}

/**
 * Title and body in the UI language, built from `type` and `params`. Older rows, unknown types and
 * rows missing a needed param keep the stored `title` / `body`.
 */
export function notificationText(n: NotificationResponse, t: TFn): NotificationText {
  const stored = { title: n.title, body: n.body }
  const p = n.params ?? {}
  const base = `notif.type.${n.type}`
  if (!n.type || t(`${base}.title`) === `${base}.title`) return stored

  const due = p.dueDate ? parseCalendarDate(p.dueDate) : null
  const days = p.developmentDays ?? p.daysLeft ?? p.daysOverdue
  const values = {
    amount: money(p.amount, p.currency, t),
    deposit: money(p.deposit, p.currency, t),
    days,
    date: due ? formatUiDate(due, t) : undefined,
    contract: p.contractNumber,
    code: p.crCode,
    invoice: p.invoiceNumber,
    kind: label('invoiceKind', p.invoiceKind, t),
    stage: label('stage', p.stage, t),
    status: label('status', p.status, t),
    reason: p.reason,
    customer: p.customerName,
    project: p.projectName,
    payment: money(p.paymentAmount, p.paymentCurrency, t),
  }
  const vars: Record<string, string> = {}
  for (const [key, value] of Object.entries(values)) if (value) vars[key] = value

  // Variant keys: a revised estimate, "due today" and the singular "1 day".
  const variant = (key: string, suffix: string) =>
    t(`${base}.${key}${suffix}`) === `${base}.${key}${suffix}` ? key : `${key}${suffix}`
  const titleKey = p.revision === 'true' ? variant('title', 'Revision') : 'title'
  let bodyKey = 'body'
  if (p.daysLeft === '0') bodyKey = variant('body', 'Today')
  else if (days === '1') bodyKey = variant('body', 'One')
  if (p.reason) bodyKey = variant(bodyKey, 'Reason')
  // A type shared by the contract and a CR appendix.
  if (p.crCode) bodyKey = variant(bodyKey, 'Appendix')

  const title = t(`${base}.${titleKey}`, vars)
  const body = t(`${base}.${bodyKey}`, vars)
  // The admin's reason is free text: braces in it are not unfilled placeholders.
  const unfilled = /\{\w+\}/.test(title + (p.reason ? body.replace(p.reason, '') : body))
  return unfilled ? stored : { title, body }
}

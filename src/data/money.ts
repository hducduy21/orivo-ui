import { getDisplayLang } from './displayLang'
import type { AppLang } from './i18n'

/** Currencies a new project can be created in. Older rows may carry others (EUR/SGD/AUD). */
export const PROJECT_CURRENCIES = ['VND', 'USD'] as const
export type ProjectCurrency = (typeof PROJECT_CURRENCIES)[number]

/** A missing currency means VND. */
export function currencyOf(currency: string | null | undefined): string {
  return currency || 'VND'
}

function decimalsOf(currency: string): number {
  return currency === 'VND' ? 0 : 2
}

// `de-DE` groups with `.` and uses `,` for decimals, which is the format for every currency here.
const NUMBER_FORMATS = [0, 2].map(
  (digits) =>
    new Intl.NumberFormat('de-DE', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }),
)

const ENGLISH_FORMATS = [0, 2].map(
  (digits) =>
    new Intl.NumberFormat('en-US', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }),
)

/** `50.000.000 VND`, `2.000,00 USD` in Vietnamese; `VND 50,000,000`, `USD 2,000.00` in English. */
export function formatMoney(
  amount: number,
  currency?: string | null,
  lang: AppLang = getDisplayLang(),
): string {
  const code = currencyOf(currency)
  const index = decimalsOf(code) ? 1 : 0
  return lang === 'en'
    ? `${code} ${ENGLISH_FORMATS[index].format(amount)}`
    : `${NUMBER_FORMATS[index].format(amount)} ${code}`
}

/** An exchange rate, grouped as the UI language writes numbers. */
export function formatRate(rate: number): string {
  const locale = getDisplayLang() === 'en' ? 'en-US' : 'de-DE'
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 4 }).format(rate)
}

/**
 * Money inputs follow the language: `2.000,5` in Vietnamese, `2,000.5` in English. The rules below
 * are written for the Vietnamese marks, so English text is mirrored on the way in and out.
 */
function mirror(text: string): string {
  return getDisplayLang() === 'en' ? text.replace(/[.,]/g, (c) => (c === '.' ? ',' : '.')) : text
}

/** Half of the price, rounded half-up to the currency's precision (same rule as the backend). */
export function depositOf(price: number, currency?: string | null): number {
  const factor = 10 ** decimalsOf(currencyOf(currency))
  return Math.round((price / 2) * factor) / factor
}

/** Totals per currency; amounts of different currencies are never added together. VND comes first. */
export function sumByCurrency<T extends { currency?: string | null }>(
  items: T[],
  amount: (item: T) => number,
): [string, number][] {
  const totals = new Map<string, number>()
  for (const item of items) {
    const code = currencyOf(item.currency)
    // Summed in cents so that decimal amounts do not drift.
    totals.set(code, (totals.get(code) ?? 0) + Math.round(amount(item) * 100))
  }
  return [...totals]
    .sort(([a], [b]) => compareCurrencies(a, b))
    .map(([code, cents]) => [code, cents / 100])
}

function compareCurrencies(a: string, b: string): number {
  return Number(b === 'VND') - Number(a === 'VND') || a.localeCompare(b)
}

/** Server `byCurrency` map as rows, VND first. An empty map gives one zero VND row. */
export function currencyRows<T>(
  byCurrency: Partial<Record<string, T>> | undefined,
  amount: (totals: T) => number,
): [string, number][] {
  const rows = Object.entries(byCurrency ?? {})
    .map(([code, totals]): [string, number] => [code, amount(totals as T)])
    .sort(([a], [b]) => compareCurrencies(a, b))
  return rows.length ? rows : [['VND', 0]]
}

export function formatTotals(totals: [string, number][]): string {
  if (totals.length === 0) return formatMoney(0)
  return totals.map(([code, amount]) => formatMoney(amount, code)).join(' · ')
}

const INTEGER_GROUPING = NUMBER_FORMATS[0]

/** `.` thousands groups (or no grouping at all); non-VND also takes `,` with up to 2 decimals. */
const WHOLE_TEXT = /^(\d*|\d{1,3}(\.\d{3})+)$/
const DECIMAL_TEXT = /^(\d*|\d{1,3}(\.\d{3})+)(,\d{0,2})?$/
/** A thousands group that is still being typed: `25.`, `25.00`. */
const OPEN_GROUP = /^\d{1,3}(\.\d{3})*\.\d{0,2}$/

function patternOf(currency: string | null | undefined): RegExp {
  return decimalsOf(currencyOf(currency)) ? DECIMAL_TEXT : WHOLE_TEXT
}

/** What one edit removed and inserted. */
function diff(previous: string, next: string): { removed: string; inserted: string } {
  const max = Math.min(previous.length, next.length)
  let start = 0
  while (start < max && previous[start] === next[start]) start++
  let end = 0
  while (end < max - start && previous.at(-1 - end) === next.at(-1 - end)) end++
  return {
    removed: previous.slice(start, previous.length - end),
    inserted: next.slice(start, next.length - end),
  }
}

/** Groups the integer part of text that matches `patternOf`. */
function group(text: string): string {
  const [integer, decimals] = text.split(',')
  const digits = integer.replace(/\./g, '')
  const grouped = digits ? INTEGER_GROUPING.format(Number(digits)) : ''
  return decimals === undefined ? grouped : `${grouped || '0'},${decimals}`
}

/**
 * Formats a money input while typing. `.` groups thousands (typed by the user or added here);
 * `,` starts up to 2 decimals, except for VND which has none and reads a typed `,` as `.`.
 *
 * Text that is not such an amount (`-1`, `100.5`, a third decimal) is left as typed so that the
 * field can report it (`parseMoneyInput` gives NaN); it is never turned into another amount
 * (BUG-090). Pass `previous`, the text before this edit, when the input is controlled.
 */
export function formatMoneyInput(
  raw: string,
  currency: string | null | undefined,
  previous = '',
): string {
  return mirror(formatVietnameseInput(mirror(raw), currency, mirror(previous)))
}

function formatVietnameseInput(
  raw: string,
  currency: string | null | undefined,
  previous: string,
): string {
  const text = raw.trim()
  const pattern = patternOf(currency)
  // Only VND commas are thousands separators.
  const candidate = pattern === WHOLE_TEXT ? text.replace(/,/g, '.') : text
  if (pattern.test(candidate)) return group(candidate)

  const { removed, inserted } = diff(previous, text)
  const complete = !!previous && pattern.test(previous)
  const typing =
    (complete || OPEN_GROUP.test(previous)) && (!removed || !inserted) && /^[\d.,]*$/.test(inserted)
  if (!typing) return text

  const ungrouped = candidate.replace(/\./g, '')
  if (OPEN_GROUP.test(candidate)) {
    // Deleting from a complete amount (`10.000` -> `10.00`) regroups the remaining digits.
    return complete && !inserted ? group(ungrouped) : candidate
  }
  // A digit added to or removed from a complete group moves the separators.
  return /^\d*$/.test(inserted) && pattern.test(ungrouped) ? group(ungrouped) : text
}

/**
 * The input text after the currency changes (no conversion). VND has no decimals, so those of a
 * valid amount are dropped when switching to it.
 */
export function switchInputCurrency(text: string, from: string, to: string): string {
  const amount = parseMoneyInput(text, from)
  if (to === 'VND' && amount !== undefined && !Number.isNaN(amount))
    return amountToInput(Math.trunc(amount))
  return formatMoneyInput(text, to)
}

/** `undefined` for an empty input, NaN for text that is not an amount in this currency. */
export function parseMoneyInput(
  value: string,
  currency: string | null | undefined,
): number | undefined {
  if (!value) return undefined
  const text = mirror(value)
  if (!patternOf(currency).test(text)) return NaN
  return Number(text.replace(/\./g, '').replace(',', '.'))
}

/** The input text for a stored amount, e.g. `2000.5` → `2.000,5`. */
export function amountToInput(amount: number | null | undefined): string {
  if (amount == null) return ''
  const text = String(amount).replace('.', ',')
  return mirror(DECIMAL_TEXT.test(text) ? group(text) : text)
}

export function hasInvalidDecimals(amount: number | undefined, currency?: string | null): boolean {
  return currencyOf(currency) === 'VND' && amount !== undefined && !Number.isInteger(amount)
}

export function invalidAmountKey(currency: string | null | undefined): string {
  return currencyOf(currency) === 'VND' ? 'money.errorInvalidAmountVnd' : 'money.errorInvalidAmount'
}

import type { TFn } from './i18n'

/** Error responses carry only `message`, so known currency errors are matched by the exact text. */
const CURRENCY_ERRORS: Record<string, string> = {
  'Currency must be VND or USD': 'money.errorUnsupportedCurrency',
  'The project currency cannot be changed': 'money.errorCurrencyNotChangeable',
  'A VND price must be a whole number': 'money.errorPriceDecimals',
}

/** Localized text for a known currency error, otherwise null. */
export function currencyErrorText(message: string | null | undefined, t: TFn): string | null {
  const key = message ? CURRENCY_ERRORS[message] : undefined
  return key ? t(key) : null
}

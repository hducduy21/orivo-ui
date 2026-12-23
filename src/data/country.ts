import type { CustomerCountry } from '../api/types'
import type { ProjectCurrency } from './money'
import type { AppLang } from './i18n'

/** US-126: where a customer is based. */
export const CUSTOMER_COUNTRIES = ['VIETNAM', 'GLOBAL'] as const

/** Preselection of a country control before the visitor touches it. */
export function countryForLang(lang: AppLang): CustomerCountry {
  return lang === 'en' ? 'GLOBAL' : 'VIETNAM'
}

/** US-127: default project currency; the customer can still pick the other one. */
export function currencyForCountry(country: CustomerCountry | null | undefined): ProjectCurrency {
  return country === 'GLOBAL' ? 'USD' : 'VND'
}

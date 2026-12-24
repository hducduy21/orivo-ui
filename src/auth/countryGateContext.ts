import { createContext, useContext } from 'react'
import type { CustomerCountry } from '../api/types'

/**
 * US-126: opens the mandatory country modal and resolves with the saved country, or `null` when
 * the user signs out instead. Used after a 409 `COUNTRY_NOT_CONFIRMED` to retry the action.
 */
export const CountryGateContext = createContext<() => Promise<CustomerCountry | null>>(() =>
  Promise.resolve(null),
)

export function useRequireCountry() {
  return useContext(CountryGateContext)
}

export const COUNTRY_NOT_CONFIRMED = 'COUNTRY_NOT_CONFIRMED'

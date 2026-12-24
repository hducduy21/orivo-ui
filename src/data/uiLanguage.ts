import type { AppLang } from './i18n'
import type { CustomerCountry } from '../api/types'

/** US-128: the visitor's explicit UI language, per browser. Kept across sign-out. */
export const UI_LANG_KEY = 'orivo_ui_lang'

function isAppLang(v: unknown): v is AppLang {
  return v === 'vi' || v === 'en'
}

/** `null` when nothing usable is stored (absent, unknown value or storage unavailable). */
export function readStoredLang(): AppLang | null {
  try {
    const v = localStorage.getItem(UI_LANG_KEY)
    return isAppLang(v) ? v : null
  } catch {
    return null
  }
}

export function storeLang(lang: AppLang): void {
  try {
    localStorage.setItem(UI_LANG_KEY, lang)
  } catch {
    // storage unavailable: the choice lasts until the page is left
  }
}

/** Saved choice, then the signed-in user's country, then Vietnamese. */
export function resolveLang(choice: AppLang | null, country?: CustomerCountry): AppLang {
  return choice ?? (country === 'GLOBAL' ? 'en' : 'vi')
}

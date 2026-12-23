import type { AppLang } from './i18n'

/**
 * US-129: the UI language for formatters that are not given `t` (money, dates). Owned by
 * `useUiLanguage` (and `main.tsx` before the first render); Vietnamese until set.
 */
let current: AppLang = 'vi'

export function setDisplayLang(lang: AppLang): void {
  current = lang
}

export function getDisplayLang(): AppLang {
  return current
}

import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { setDisplayLang } from '../data/displayLang'
import { readStoredLang, resolveLang, storeLang } from '../data/uiLanguage'
import type { AppLang } from '../data/i18n'
import type { CustomerCountry } from '../api/types'

export function useUiLanguage(country?: CustomerCountry): [AppLang, (l: AppLang) => void] {
  const [choice, setChoice] = useState(readStoredLang)
  const lang = resolveLang(choice, country)
  const { pathname } = useLocation()
  // US-129: set during render, so the children format with the language they are shown in.
  setDisplayLang(lang)

  // Also on navigation: a page's `usePageMeta` cleanup restores the `lang` it saw on mount.
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang, pathname])

  const setLang = useCallback((l: AppLang) => {
    storeLang(l)
    setChoice(l)
  }, [])

  return [lang, setLang]
}

import { useEffect } from 'react'
import type { ReactNode } from 'react'
import type { AppLang } from '../../data/i18n'
import type { Lang } from '../../data/copy'
import { HomeHeader } from '../home/HomeHeader'
import { HOME_COPY } from '../home/homeCopy'
import { LandingFooter } from '../LandingFooter'
import '../landing.css'
import '../home/home.css'
import './about.css'

/** Shell of the public company page: the home header and footer around the content. */
export function PublicPageLayout({
  lang,
  setLang,
  title,
  dashboardPath,
  onStart,
  children,
}: {
  lang: Lang
  setLang: (l: AppLang) => void
  title: string
  dashboardPath?: string
  onStart: () => void
  children: ReactNode
}) {
  useEffect(() => {
    const previous = document.title
    document.title = `${title} · Orivo`
    if (typeof window.scrollTo === 'function') {
      try {
        window.scrollTo(0, 0)
      } catch {
        /* jsdom: not implemented */
      }
    }
    return () => {
      document.title = previous
    }
  }, [title])

  return (
    <div className="lp3 hm lp3-page ab" id="top">
      <HomeHeader
        c={HOME_COPY[lang].nav}
        lang={lang}
        setLang={setLang}
        dashboardPath={dashboardPath}
        onStart={onStart}
        current="about"
      />
      <main className="pg-main">{children}</main>
      <LandingFooter lang={lang} />
    </div>
  )
}

import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button, LangSwitch, OrivoLockup } from '../../components/shared'
import type { AppLang } from '../../data/i18n'
import type { Lang } from '../../data/copy'
import { LandingFooter } from '../LandingFooter'
import { GROUP_LABEL } from './publicRoutes'
import '../landing.css'

export function PublicPageLayout({
  lang,
  setLang,
  title,
  documentTitle,
  children,
}: {
  lang: Lang
  setLang: (l: AppLang) => void
  title: string
  documentTitle?: string
  children: ReactNode
}) {
  useEffect(() => {
    const previous = document.title
    document.title = `${documentTitle ?? title} · Orivo`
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
  }, [title, documentTitle])

  return (
    <div className="lp3 lp3-page" id="top">
      <header className="lp3-nav">
        <nav aria-label="Main">
          <Link
            to="/"
            aria-label="Orivo"
            className="lp3-brand"
            style={{ display: 'flex', alignItems: 'center', minHeight: 44 }}
          >
            <OrivoLockup dark height={28} />
          </Link>
          <div className="links" aria-hidden="true" />
          <div className="lp3-actions" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <LangSwitch lang={lang as AppLang} setLang={setLang} dark />
            <Link to="/">
              <Button kind="ghost" size="sm" dark>
                {GROUP_LABEL[lang].back}
              </Button>
            </Link>
          </div>
        </nav>
      </header>
      <main className="pg-main">
        <div className="pg-container">
          <h1 className="pg-title">{title}</h1>
          {children}
        </div>
      </main>
      <LandingFooter lang={lang} />
    </div>
  )
}

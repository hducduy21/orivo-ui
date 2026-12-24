import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { AppLang } from '../../data/i18n'
import type { Lang } from '../../data/copy'
import { FinalCta } from '../home/FinalCta'
import { STARTER_ID } from '../home/focusStarter'
import { HOME_COPY } from '../home/homeCopy'
import { PublicPageLayout } from './PublicPageLayout'
import { PAGE_LABEL } from './publicRoutes'
import { ABOUT_COPY } from './aboutData'
import { AboutSection } from './AboutSection'
import { TeamSection } from './TeamSection'
import { CareersSection } from './CareersSection'

export interface CompanyPageProps {
  lang: Lang
  setLang: (l: AppLang) => void
  /** Signed-in users only. */
  dashboardPath?: string
  onStartInApp?: () => void
}

/** The About page: story, mission, values, Team, Careers. Anchored at #about, #team, #careers. */
export function CompanyPage({ lang, setLang, dashboardPath, onStartInApp }: CompanyPageProps) {
  const { hash, key } = useLocation()
  const navigate = useNavigate()
  const start = onStartInApp ?? (() => navigate(`/#${STARTER_ID}`))
  useEffect(() => {
    if (!hash) return
    const el = document.getElementById(hash.slice(1))
    if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth' })
  }, [hash, key])
  const { cta } = ABOUT_COPY[lang]
  return (
    <PublicPageLayout
      lang={lang}
      setLang={setLang}
      title={PAGE_LABEL[lang].about}
      dashboardPath={dashboardPath}
      onStart={start}
    >
      <AboutSection lang={lang} />
      <TeamSection lang={lang} />
      <CareersSection lang={lang} />
      <FinalCta
        c={{ title: HOME_COPY[lang].final.title, sub: cta.sub, cta: cta.button }}
        onStart={start}
      />
    </PublicPageLayout>
  )
}

import { useEffect } from 'react'
import type { AppLang } from '../../data/i18n'
import type { Lang } from '../../data/copy'
import { countryForLang } from '../../data/country'
import { HOME_COPY } from './homeCopy'
import type { LeadSubmission } from './lead'
import { HomeHeader } from './HomeHeader'
import { Hero } from './Hero'
import { PortalSection } from './PortalSection'
import { ProcessSection } from './ProcessSection'
import { WhySection } from './WhySection'
import { FinalCta } from './FinalCta'
import { LandingFooter } from '../LandingFooter'
import { focusStarter, STARTER_ID } from './focusStarter'
import '../landing.css'
import './home.css'

export interface HomePageProps {
  lang: Lang
  setLang: (l: AppLang) => void
  onSubmitLead: (values: LeadSubmission) => Promise<void>
  /** Signed-in users only. */
  dashboardPath?: string
  onStartInApp?: () => void
}

export function HomePage({
  lang,
  setLang,
  onSubmitLead,
  dashboardPath,
  onStartInApp,
}: HomePageProps) {
  const c = HOME_COPY[lang]
  const start = onStartInApp ?? focusStarter

  // Links such as `/#quy-trinh` from other pages: the section only exists after render.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (id === STARTER_ID) focusStarter()
    else if (id) document.getElementById(id)?.scrollIntoView?.()
  }, [])
  return (
    <div className="lp3 hm">
      <HomeHeader
        c={c.nav}
        lang={lang}
        setLang={setLang}
        dashboardPath={dashboardPath}
        onStart={start}
      />
      <main>
        <Hero
          c={c}
          defaultCountry={countryForLang(lang)}
          onSubmit={onSubmitLead}
          onRedirect={onStartInApp}
        />
        <PortalSection c={c.portal} />
        <ProcessSection c={c.process} />
        <WhySection c={c.why} />
        <FinalCta c={c.final} onStart={start} />
      </main>
      <LandingFooter lang={lang} onLanding />
    </div>
  )
}

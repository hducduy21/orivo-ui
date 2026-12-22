import type { AppLang } from '../../data/i18n'
import type { Lang } from '../../data/copy'
import { HOME_COPY } from './homeCopy'
import type { LeadSubmission } from './lead'
import { HomeHeader } from './HomeHeader'
import { Hero } from './Hero'
import { PortalSection } from './PortalSection'
import { ProcessSection } from './ProcessSection'
import { focusStarter } from './focusStarter'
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
  return (
    <div className="lp3 hm">
      <HomeHeader
        c={c.nav}
        lang={lang}
        setLang={setLang}
        dashboardPath={dashboardPath}
        onStart={onStartInApp ?? focusStarter}
      />
      <main>
        <Hero c={c} onSubmit={onSubmitLead} onRedirect={onStartInApp} />
        <PortalSection c={c.portal} />
        <ProcessSection c={c.process} />
      </main>
    </div>
  )
}

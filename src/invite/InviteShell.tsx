import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { LangSwitch, OrivoLockup } from '../components/shared'
import type { AppLang, TFn } from '../data/i18n'
import { HOME_COPY } from '../landing/home/homeCopy'

/** Branded frame of the public invite page: header and footer around the content. */
export function InviteShell({
  lang,
  setLang,
  t,
  children,
}: {
  lang: AppLang
  setLang: (l: AppLang) => void
  t: TFn
  children: ReactNode
}) {
  const { footer } = HOME_COPY[lang]
  return (
    <div className="inv">
      <header className="inv-header">
        <div className="inv-wrap inv-header-row">
          <Link to="/" className="inv-brand" aria-label={t('leads.invite.home')}>
            <OrivoLockup dark height={28} />
          </Link>
          <LangSwitch lang={lang} setLang={setLang} dark />
        </div>
      </header>
      <main className="inv-main">{children}</main>
      <footer className="inv-wrap inv-footer">
        <span>{footer.tagline}</span>
        <span>{footer.copy}</span>
      </footer>
    </div>
  )
}

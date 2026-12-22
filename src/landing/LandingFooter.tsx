import { Link } from 'react-router-dom'
import { OrivoLockup } from '../components/shared'
import type { Lang } from '../data/copy'
import { HOME_COPY } from './home/homeCopy'
import { COMPANY_PAGES, GROUP_LABEL, PAGE_LABEL, PUBLIC_PATH } from './pages/publicRoutes'
import type { PublicPageId } from './pages/publicRoutes'

const LINK_STYLE = { color: '#d1d5db', minHeight: 24 } as const

function FooterGroup({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <div className="lp3-ft-group">
      <h2
        className="muted"
        style={{
          fontSize: 12,
          fontWeight: 600,
          letterSpacing: '.06em',
          textTransform: 'uppercase',
          margin: '0 0 14px',
          fontFamily: 'inherit',
        }}
      >
        {heading}
      </h2>
      <ul
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          fontSize: 14,
          listStyle: 'none',
          margin: 0,
          padding: 0,
        }}
      >
        {children}
      </ul>
    </div>
  )
}

/** Home and company pages footer (Services, Company). Contact is deliberately not offered. */
export function LandingFooter({ lang, onLanding = false }: { lang: Lang; onLanding?: boolean }) {
  const c = HOME_COPY[lang]
  const services: [string, string][] = [
    ['#quy-trinh', c.nav.process],
    ['#cong-du-an', c.nav.portal],
    ['#vi-sao', c.nav.why],
  ]
  const labels = PAGE_LABEL[lang]
  const page = (id: PublicPageId) => (
    <li key={id}>
      <Link className="ft-link" to={PUBLIC_PATH[id]} style={LINK_STYLE}>
        {labels[id]}
      </Link>
    </li>
  )
  return (
    <footer className="lp3-ft">
      <div className="w lp3-ft-grid">
        <div className="lp3-ft-brand">
          <OrivoLockup dark height={30} />
          <p className="muted" style={{ margin: '14px 0 0', fontSize: 13, lineHeight: 1.6 }}>
            {c.footer.tagline}
          </p>
        </div>
        <FooterGroup heading={c.footer.services}>
          {services.map(([hash, label]) => (
            <li key={hash}>
              <a className="ft-link" href={`${onLanding ? '' : '/'}${hash}`} style={LINK_STYLE}>
                {label}
              </a>
            </li>
          ))}
        </FooterGroup>
        <FooterGroup heading={GROUP_LABEL[lang].company}>{COMPANY_PAGES.map(page)}</FooterGroup>
      </div>
      <div className="w muted lp3-ft-copy">{c.footer.copy}</div>
    </footer>
  )
}

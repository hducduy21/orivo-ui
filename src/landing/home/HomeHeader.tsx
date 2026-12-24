import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LangSwitch, OrivoLockup } from '../../components/shared'
import type { AppLang } from '../../data/i18n'
import type { HomeCopy } from './homeCopy'

export function HomeHeader({
  c,
  lang,
  setLang,
  dashboardPath,
  onStart,
  current,
}: {
  c: HomeCopy['nav']
  lang: AppLang
  setLang: (l: AppLang) => void
  /** Set when a session exists: replaces "Sign in" with a dashboard link. */
  dashboardPath?: string
  onStart: () => void
  /** Set on the About page: section links then point back to the home page. */
  current?: 'about'
}) {
  const [open, setOpen] = useState(false)
  const home = current ? '/' : ''
  const links = (
    <>
      <a href={`${home}#cong-du-an`} onClick={() => setOpen(false)}>
        {c.portal}
      </a>
      <a href={`${home}#quy-trinh`} onClick={() => setOpen(false)}>
        {c.process}
      </a>
      <a href={`${home}#vi-sao`} onClick={() => setOpen(false)}>
        {c.why}
      </a>
      <Link
        to="/company#about"
        aria-current={current === 'about' ? 'page' : undefined}
        onClick={() => setOpen(false)}
      >
        {c.about}
      </Link>
    </>
  )
  const account = dashboardPath ? (
    <Link className="hm-ghost" to={dashboardPath}>
      {c.dashboard}
    </Link>
  ) : (
    <Link className="hm-ghost" to="/login">
      {c.signIn}
    </Link>
  )

  return (
    <header className="lp3-nav">
      <nav aria-label={c.label}>
        <a href={current ? '/' : '#top'} aria-label={c.home} className="lp3-brand">
          <OrivoLockup dark height={28} />
        </a>
        <div className="links">{links}</div>
        <div className="lp3-actions">
          <LangSwitch lang={lang} setLang={setLang} dark />
          <span className="hm-desktop">{account}</span>
          <button type="button" className="hm-cta" onClick={onStart}>
            {c.start}
          </button>
          <button
            type="button"
            className="hm-menu-btn"
            aria-label={c.menu}
            aria-expanded={open}
            aria-controls="hm-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span aria-hidden="true">{open ? '×' : '☰'}</span>
          </button>
        </div>
      </nav>
      {open && (
        <div id="hm-menu" className="hm-menu">
          {links}
          {account}
          <button
            type="button"
            className="hm-cta"
            onClick={() => {
              setOpen(false)
              onStart()
            }}
          >
            {c.start}
          </button>
        </div>
      )}
    </header>
  )
}

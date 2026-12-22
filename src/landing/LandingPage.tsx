import type { CSSProperties } from 'react'
import {
  Pill,
  Button,
  Avatar,
  TechLogo,
  LangSwitch,
  OrivoLockup,
  OrivoMark,
} from '../components/shared'
import type { AppLang } from '../data/i18n'
import type { Lang } from '../data/copy'
import { HeroVisual } from './HeroVisual'
import { ProcessCube } from './ProcessCube'
import { LANDING_COPY } from './landingCopy'
import { LandingFooter } from './LandingFooter'
import './landing.css'

const TECH = ['React', 'Next.js', 'Vercel', 'Tailwind', 'Postgres', 'Supabase', 'Stripe']
const CHIP_STYLES: CSSProperties[] = [
  { background: 'rgba(16,185,129,.14)', border: '1px solid rgba(16,185,129,.5)', color: '#d1fae5' },
  { background: 'rgba(11,95,255,.16)', border: '1px solid rgba(92,130,255,.55)', color: '#dbe5ff' },
  {
    background: 'rgba(255,255,255,.06)',
    border: '1px solid rgba(255,255,255,.16)',
    color: '#e5e7eb',
  },
]
const EXTRUDE =
  '1px 1px 0 #5c82ff, 2px 2px 0 #4a72ff, 3px 3px 0 #2e5cff, 4px 4px 0 #2554f0, 5px 5px 0 #0b5fff, 6px 6px 0 #0a4acc, 7px 7px 0 #083a9e, 8px 8px 0 #062b73, 14px 18px 30px rgba(0,0,0,.6)'
const AUDIENCE_SHADOW =
  '1px 1px 0 #2e5cff, 2px 2px 0 #2e5cff, 3px 3px 0 #0b5fff, 4px 4px 0 #0b5fff, 5px 5px 0 #0a4acc, 6px 6px 0 #0a4acc, 7px 7px 0 #083a9e, 8px 8px 0 #083a9e, 20px 26px 40px rgba(17,24,39,.25)'
const STAGE_COLORS = ['#8b5cf6', '#f59e0b', '#2e5cff', '#10b981']
const ZS = ['0px', '50px', '100px']

function Icon({ d, size = 22 }: { d: string; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  )
}

const chipIcons = [
  <svg
    key="a"
    aria-hidden="true"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#34d399"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z" />
    <path d="M8.5 12l2.5 2.5 4.5-5" />
  </svg>,
  <svg
    key="b"
    aria-hidden="true"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#8aa8ff"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 15V3M7 8l5-5 5 5" />
    <path d="M4 15v4a2 2 0 002 2h12a2 2 0 002-2v-4" />
  </svg>,
  <svg
    key="c"
    aria-hidden="true"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#d1d5db"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z" />
    <path d="M14 3v6h6M9 15l2 2 4-4" />
  </svg>,
]

export function LandingPage({
  lang,
  setLang,
  onOpenApp,
}: {
  lang: Lang
  setLang: (l: AppLang) => void
  onOpenApp: () => void
}) {
  const c = LANDING_COPY[lang]
  const navLinks: [string, string][] = [
    ['#quy-trinh', c.nav.process],
    ['#cong-du-an', c.nav.portal],
    ['#san-pham', c.nav.products],
    ['#bao-hanh', c.nav.warranty],
    ['#bang-gia', c.nav.pricing],
  ]

  return (
    <div className="lp3" id="top">
      <header className="lp3-nav">
        <nav aria-label="Main">
          <a
            href="#top"
            aria-label="Orivo"
            className="lp3-brand"
            style={{ display: 'flex', alignItems: 'center', minHeight: 44 }}
          >
            <OrivoLockup dark height={28} />
          </a>
          <div className="links">
            {navLinks.map(([h, l]) => (
              <a key={h} href={h}>
                {l}
              </a>
            ))}
          </div>
          <div className="lp3-actions" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <LangSwitch lang={lang as AppLang} setLang={setLang} dark />
            <Button kind="ghost" size="sm" dark onClick={onOpenApp}>
              {c.nav.signin}
            </Button>
            <Button kind="primary" size="sm" onClick={onOpenApp}>
              {c.nav.cta}
            </Button>
          </div>
        </nav>
      </header>

      {/* HERO */}
      <section
        style={{
          position: 'relative',
          padding: '64px 24px 24px',
          background:
            'radial-gradient(800px 560px at 74% 42%, rgba(11,95,255,.28), transparent 70%)',
        }}
      >
        <div
          className="w"
          style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 32 }}
        >
          <div style={{ flex: '1 1 520px', minWidth: 0, position: 'relative', zIndex: 2 }}>
            <Pill dark dot>
              {c.hero.pill}
            </Pill>
            <h1
              className="orivo-display big-h"
              style={{
                margin: '28px 0 24px',
                fontSize: 88,
                lineHeight: 0.95,
                fontWeight: 800,
                letterSpacing: '-0.05em',
                color: '#fff',
              }}
            >
              {c.hero.h1a}{' '}
              <span
                style={{
                  background: 'linear-gradient(90deg,#8aa8ff,#0b5fff 60%,#10b981)',
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                  color: 'transparent',
                }}
              >
                {c.hero.h1b}
              </span>
            </h1>
            <p
              className="muted"
              style={{ margin: '0 0 36px', fontSize: 16, lineHeight: 1.65 }}
            >
              {c.hero.sub}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 32 }}>
              <Button kind="primary" size="lg" onClick={onOpenApp}>
                {c.hero.cta1}
              </Button>
              <Button kind="secondary" size="lg" dark onClick={onOpenApp}>
                {c.hero.cta2}
              </Button>
            </div>
            <ul
              style={{
                listStyle: 'none',
                margin: '0 0 30px',
                padding: 0,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              {c.hero.chips.map((t, i) => (
                <li
                  key={t}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '9px 14px',
                    borderRadius: 999,
                    fontSize: 14,
                    fontWeight: 600,
                    ...CHIP_STYLES[i],
                  }}
                >
                  {chipIcons[i]}
                  {t}
                </li>
              ))}
            </ul>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ display: 'flex' }}>
                {[20, 200].map((h, i) => (
                  <div
                    key={h}
                    style={{
                      marginLeft: i ? -10 : 0,
                      border: '2px solid #05070f',
                      borderRadius: '50%',
                    }}
                  >
                    <Avatar name={['Mai Nguyen', 'Tan Le'][i]} size={36} hue={h} />
                  </div>
                ))}
              </div>
              <div className="muted" style={{ fontSize: 13 }}>
                <span style={{ color: '#f59e0b', letterSpacing: 2 }}>★★★★★</span>
                <br />
                {c.hero.rating}
              </div>
            </div>
          </div>
          <HeroVisual c={c} />
        </div>
        <div className="w" style={{ display: 'flex', justifyContent: 'center' }}>
          <a
            href="#marquee"
            className="cue"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              color: '#9ca3af',
              letterSpacing: '.06em',
              textTransform: 'uppercase',
              minHeight: 44,
            }}
          >
            {c.scroll}
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 5v14M5 12l7 7 7-7" />
            </svg>
          </a>
        </div>
      </section>

      {/* MARQUEE */}
      <section id="marquee" style={{ padding: '56px 0', overflow: 'hidden', perspective: 900 }}>
        <div
          aria-hidden="true"
          style={{
            transform: 'rotateX(18deg) rotateZ(-2deg)',
            background:
              'linear-gradient(90deg, rgba(11,95,255,0), rgba(11,95,255,.16), rgba(11,95,255,0))',
            borderTop: '1px solid rgba(92,130,255,.3)',
            borderBottom: '1px solid rgba(92,130,255,.3)',
            padding: '22px 0',
          }}
        >
          <div
            className="marq"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 64,
              width: 'max-content',
              color: '#e5e7eb',
            }}
          >
            {[...TECH, ...TECH, ...TECH].map((n, i) => (
              <TechLogo key={i} name={n} mono />
            ))}
          </div>
        </div>
        <p
          className="muted"
          style={{
            margin: '22px 0 0',
            textAlign: 'center',
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: '.08em',
            textTransform: 'uppercase',
          }}
        >
          {c.tech}
        </p>
      </section>

      {/* WARRANTY */}
      <section id="bao-hanh" style={{ padding: '110px 24px' }}>
        <div className="w">
          <h2
            className="orivo-display rv"
            style={{
              margin: '0 0 48px',
              fontSize: 60,
              lineHeight: 1.04,
              fontWeight: 800,
              letterSpacing: '-0.04em',
              color: '#fff',
            }}
          >
            {c.warranty.title}
          </h2>
          <div className="lp3-why-grid" style={{ perspective: 1200 }}>
            {c.warranty.stats.map((s, i) => (
              <div
                key={s.k}
                className="fl"
                style={{
                  borderRadius: 24,
                  padding: '32px 28px',
                  background:
                    'linear-gradient(160deg, rgba(255,255,255,.07), rgba(255,255,255,.01))',
                  border: '1px solid rgba(255,255,255,.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                <div
                  className="orivo-display"
                  style={{
                    fontSize: 38,
                    lineHeight: 1,
                    fontWeight: 800,
                    letterSpacing: '-0.04em',
                    color: '#fff',
                    textShadow: EXTRUDE,
                  }}
                >
                  {String(i + 1).padStart(2, '0')}
                </div>
                <h3
                  style={{
                    fontSize: 22,
                    lineHeight: 1.25,
                    fontWeight: 800,
                    letterSpacing: '-0.02em',
                    color: '#fff',
                    marginTop: 8,
                  }}
                >
                  {s.k}
                </h3>
                <p className="muted" style={{ margin: 0, fontSize: 15, lineHeight: 1.65 }}>
                  {s.l}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PROCESS */}
      <section
        id="quy-trinh"
        style={{
          padding: '110px 24px 60px',
          background: 'linear-gradient(180deg, #05070f, #0a0e1a)',
        }}
      >
        <div className="w">
          <div className="rv" style={{ marginBottom: 40 }}>
            <div className="eyebrow">{c.process.eyebrow}</div>
            <h2 className="sec-h" style={{ margin: '0 0 14px', color: '#fff' }}>
              {c.process.title}
            </h2>
            <p className="muted" style={{ margin: 0, fontSize: 17 }}>
              {c.process.sub}
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 48, alignItems: 'center' }}>
            <ProcessCube c={c.process} />
            <div
              style={{ flex: '1 1 440px', minWidth: 0, display: 'flex', flexDirection: 'column' }}
            >
              {c.process.stages.map((s, i) => (
                <div
                  key={s.t}
                  className="rv"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    padding: '26px 0',
                    borderTop: '1px solid rgba(255,255,255,.08)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        background: STAGE_COLORS[i],
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                      }}
                    >
                      {i + 1}
                    </span>
                    <h3
                      className="orivo-display"
                      style={{
                        fontSize: 34,
                        fontWeight: 800,
                        letterSpacing: '-0.03em',
                        color: '#fff',
                      }}
                    >
                      {s.t}
                    </h3>
                  </div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 18,
                      lineHeight: 1.6,
                      color: '#d1d5db',
                    }}
                  >
                    {s.d}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PORTAL */}
      <section
        id="cong-du-an"
        style={{ padding: '40px 24px 120px', background: '#0a0e1a', perspective: 1400 }}
      >
        <div className="w">
          <div className="rv row-head">
            <div>
              <div className="eyebrow">{c.portal.eyebrow}</div>
              <h2 className="sec-h" style={{ color: '#fff' }}>
                {c.portal.title}
              </h2>
            </div>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 16,
            }}
          >
            {c.portal.items.map((f) => (
              <div
                key={f.t}
                className="fl tilt glass"
                style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: 'rgba(11,95,255,.2)',
                    border: '1px solid rgba(92,130,255,.45)',
                    color: '#b8cbff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon d={f.icon} />
                </div>
                <h3
                  style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em', color: '#fff' }}
                >
                  {f.t}
                </h3>
                <p className="muted" style={{ margin: 0, fontSize: 14, lineHeight: 1.6 }}>
                  {f.d}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRODUCTS */}
      <section
        id="san-pham"
        className="light"
        style={{ padding: '120px 24px', borderRadius: '48px 48px 0 0', overflow: 'hidden' }}
      >
        <div className="w">
          <div className="rv row-head" style={{ marginBottom: 56 }}>
            <div>
              <div className="eyebrow" style={{ color: '#0b5fff' }}>
                {c.products.eyebrow}
              </div>
              <h2 className="sec-h">{c.products.title}</h2>
            </div>
            <p style={{ color: '#4b5563' }}>{c.products.sub}</p>
          </div>
          <div
            className="wall"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 20,
              transformOrigin: '50% 0%',
            }}
          >
            {c.products.items.map((p) => (
              <div
                key={p.t}
                className="tilt"
                style={{
                  background: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: 22,
                  padding: 30,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16,
                  boxShadow: '0 1px 0 #e5e7eb',
                }}
              >
                <div
                  aria-hidden="true"
                  style={{ width: 52, height: 52, perspective: 400, margin: '4px 0 6px 4px' }}
                >
                  <div className="ic p3" style={{ position: 'relative', width: 44, height: 44 }}>
                    <div
                      className="f"
                      style={{
                        inset: 0,
                        borderRadius: 8,
                        background: '#0b5fff',
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transform: 'translateZ(22px)',
                      }}
                    >
                      <Icon d={p.icon} />
                    </div>
                    <div
                      className="f"
                      style={{
                        inset: 0,
                        borderRadius: 8,
                        background: '#062b73',
                        transform: 'rotateY(90deg) translateZ(22px)',
                      }}
                    />
                    <div
                      className="f"
                      style={{
                        inset: 0,
                        borderRadius: 8,
                        background: '#5c82ff',
                        transform: 'rotateX(90deg) translateZ(22px)',
                      }}
                    />
                    <div
                      className="f"
                      style={{
                        inset: 0,
                        borderRadius: 8,
                        background: '#0a4acc',
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transform: 'rotateY(180deg) translateZ(22px)',
                      }}
                    >
                      <Icon d={p.icon} />
                    </div>
                    <div
                      className="f"
                      style={{
                        inset: 0,
                        borderRadius: 8,
                        background: '#083a9e',
                        transform: 'rotateY(-90deg) translateZ(22px)',
                      }}
                    />
                  </div>
                </div>
                <h3 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>{p.t}</h3>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#4b5563' }}>{p.d}</p>
              </div>
            ))}
          </div>
          <div className="rv" style={{ marginTop: 80 }}>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: '.06em',
                textTransform: 'uppercase',
                color: '#4b5563',
                marginBottom: 22,
              }}
            >
              {c.products.audienceTitle}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-end' }}>
              {c.products.audience.map((a) => (
                <div
                  key={a.t}
                  className="tilt"
                  style={{
                    flex: '1 1 250px',
                    borderRadius: 18,
                    background: '#111827',
                    color: '#f3f4f6',
                    padding: '22px 24px',
                    minHeight: a.h,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    boxShadow: AUDIENCE_SHADOW,
                  }}
                >
                  <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.01em' }}>
                    {a.t}
                  </div>
                  <div style={{ marginTop: 6, fontSize: 13, lineHeight: 1.5, color: '#9ca3af' }}>
                    {a.d}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section
        id="bang-gia"
        style={{ padding: '120px 24px', background: '#05070f', perspective: 1600 }}
      >
        <div
          className="rv w"
          style={{
            borderRadius: 36,
            padding: '64px 48px',
            background:
              'radial-gradient(700px 380px at 88% 0%, rgba(11,95,255,.4), transparent 70%), #0f1426',
            border: '1px solid rgba(255,255,255,.1)',
            boxShadow: '0 60px 120px rgba(11,95,255,.15)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 56, alignItems: 'center' }}>
            <div style={{ flex: '1 1 420px', minWidth: 0 }}>
              <div className="eyebrow">{c.pricing.eyebrow}</div>
              <h2
                className="orivo-display"
                style={{
                  margin: '0 0 32px',
                  fontSize: 52,
                  lineHeight: 1.04,
                  fontWeight: 800,
                  letterSpacing: '-0.04em',
                  color: '#fff',
                }}
              >
                {c.pricing.title}
              </h2>
              <Button kind="primary" size="lg" onClick={onOpenApp}>
                {c.pricing.cta}
              </Button>
              <p className="muted" style={{ margin: '14px 0 0', fontSize: 13 }}>
                {c.pricing.note}
              </p>
            </div>
            <div
              className="p3"
              style={{
                flex: '1 1 420px',
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
                transform: 'rotateY(-14deg) rotateX(6deg)',
              }}
            >
              <div
                className="muted"
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  letterSpacing: '.06em',
                  textTransform: 'uppercase',
                }}
              >
                {c.pricing.ref}
              </div>
              {c.pricing.factors.map((f, i) => (
                <div
                  key={f.t}
                  style={{
                    borderRadius: 18,
                    padding: '22px 26px',
                    background: 'rgba(255,255,255,.06)',
                    border: '1px solid rgba(255,255,255,.12)',
                    transform: `translateZ(${ZS[i]})`,
                    boxShadow: '0 24px 50px rgba(0,0,0,.35)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    gap: '8px 24px',
                  }}
                >
                  <div
                    className="orivo-display"
                    style={{
                      fontSize: 30,
                      fontWeight: 800,
                      letterSpacing: '-0.03em',
                      color: '#fff',
                    }}
                  >
                    {f.t}
                  </div>
                  <div style={{ fontSize: 15, lineHeight: 1.5, color: '#d1d5db' }}>{f.d}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* AFTER HANDOVER */}
      <section className="light" style={{ padding: '120px 24px', borderRadius: '48px 48px 0 0' }}>
        <div
          className="w"
          style={{ display: 'flex', flexWrap: 'wrap', gap: 48, alignItems: 'flex-start' }}
        >
          <div className="rv" style={{ flex: '1 1 360px', minWidth: 0 }}>
            <div className="eyebrow" style={{ color: '#0b5fff' }}>
              {c.after.eyebrow}
            </div>
            <h2
              className="orivo-display"
              style={{
                margin: '0 0 12px',
                fontSize: 52,
                lineHeight: 1.04,
                fontWeight: 800,
                letterSpacing: '-0.04em',
              }}
            >
              {c.after.title}
            </h2>
          </div>
          <div
            style={{
              flex: '1 1 560px',
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            {c.after.items.map((s) => (
              <div
                key={s.t}
                className="fl"
                style={{
                  background: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: 16,
                  padding: 24,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 12,
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                  }}
                >
                  <div style={{ fontSize: 17, fontWeight: 700 }}>{s.t}</div>
                  <div className="orivo-mono" style={{ fontSize: 13, color: '#0a4acc' }}>
                    {s.p}
                  </div>
                </div>
                <div style={{ marginTop: 6, fontSize: 14, lineHeight: 1.55, color: '#4b5563' }}>
                  {s.d}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section
        style={{
          position: 'relative',
          padding: '130px 24px',
          background:
            'radial-gradient(700px 500px at 50% 40%, rgba(11,95,255,.3), transparent 70%), #05070f',
          overflow: 'hidden',
          textAlign: 'center',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '50%',
            top: 290,
            width: 0,
            height: 0,
            perspective: 1200,
          }}
        >
          <div
            className="ring"
            style={{
              position: 'absolute',
              width: 820,
              height: 820,
              left: -410,
              top: -410,
              borderRadius: '50%',
              border: '1px solid rgba(92,130,255,.3)',
            }}
          />
          <div
            className="ring"
            style={{
              position: 'absolute',
              width: 600,
              height: 600,
              left: -300,
              top: -300,
              borderRadius: '50%',
              border: '2px dashed rgba(16,185,129,.4)',
              animationDuration: '16s',
            }}
          />
        </div>
        <div
          style={{
            position: 'relative',
            height: 340,
            perspective: 1200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            className="mcard p3"
            role="img"
            aria-label={c.final.cardAlt}
            style={{ position: 'relative', width: 420, height: 264 }}
          >
            <div
              className="f"
              style={{
                inset: 0,
                borderRadius: 22,
                padding: 28,
                textAlign: 'left',
                background:
                  'linear-gradient(125deg,#0b5fff 0%,#2e5cff 35%,#8aa8ff 50%,#0a4acc 65%,#062b73 100%)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,.5)',
                transform: 'translateZ(4px)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                color: '#fff',
              }}
            >
              <div
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              >
                <OrivoMark size={30} />
                <span className="orivo-mono" style={{ fontSize: 12, opacity: 0.85 }}>
                  ORIVO
                </span>
              </div>
              <div
                style={{
                  width: 46,
                  height: 34,
                  borderRadius: 7,
                  background: 'linear-gradient(135deg,#fde68a,#f59e0b)',
                }}
              />
              <div>
                <div
                  className="orivo-display"
                  style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}
                >
                  {c.final.cardLine}
                </div>
                <div className="orivo-mono" style={{ fontSize: 12, opacity: 0.8, marginTop: 4 }}>
                  {c.final.cardWarranty}
                </div>
              </div>
            </div>
            <div
              className="f"
              style={{
                inset: 0,
                borderRadius: 22,
                padding: 28,
                textAlign: 'left',
                background: 'linear-gradient(125deg,#111827,#1f2937 50%,#0a0e1a)',
                border: '1px solid rgba(255,255,255,.15)',
                transform: 'rotateY(180deg) translateZ(4px)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                color: '#fff',
              }}
            >
              <div style={{ height: 38, margin: '10px -28px auto', background: '#000' }} />
              <div className="orivo-display" style={{ fontSize: 20, fontWeight: 800 }}>
                {c.final.backTitle}
              </div>
              <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>{c.final.backSub}</div>
            </div>
            <div
              className="f"
              style={{
                top: 18,
                bottom: 18,
                left: 206,
                width: 8,
                borderRadius: 4,
                background: '#062b73',
                transform: 'rotateY(90deg) translateZ(210px)',
              }}
            />
            <div
              className="f"
              style={{
                top: 18,
                bottom: 18,
                left: 206,
                width: 8,
                borderRadius: 4,
                background: '#062b73',
                transform: 'rotateY(-90deg) translateZ(210px)',
              }}
            />
          </div>
        </div>
        <div className="rv" style={{ position: 'relative', maxWidth: 760, margin: '40px auto 0' }}>
          <h2
            className="orivo-display big-h"
            style={{
              margin: '0 0 36px',
              fontSize: 80,
              lineHeight: 1,
              fontWeight: 800,
              letterSpacing: '-0.05em',
              color: '#fff',
            }}
          >
            {c.final.title}
          </h2>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Button kind="primary" size="xl" onClick={onOpenApp}>
              {c.final.cta}
            </Button>
          </div>
          <p className="muted" style={{ margin: '16px 0 0', fontSize: 13 }}>
            {c.final.note}
          </p>
        </div>
      </section>

      <LandingFooter lang={lang} onLanding />
    </div>
  )
}

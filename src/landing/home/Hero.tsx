import type { CustomerCountry } from '../../api/types'
import type { HomeCopy } from './homeCopy'
import type { LeadSubmission } from './lead'
import { Globe } from './Globe'
import { StarterCard } from './StarterCard'
import { SvgPath } from './SvgPath'

const CHIP_ICONS = [
  'M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6zM8.5 12l2.5 2.5 4.5-5',
  'M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 002 2h12a2 2 0 002-2v-4',
  'M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9zM14 3v6h6M9 15l2 2 4-4',
]

export function Hero({
  c,
  onSubmit,
  onRedirect,
  defaultCountry,
}: {
  c: HomeCopy
  onSubmit: (values: LeadSubmission) => Promise<void>
  onRedirect?: () => void
  defaultCountry: CustomerCountry
}) {
  const { hero } = c
  return (
    <section id="top" className="hm-hero">
      <div className="w hm-hero-row">
        <div className="hm-hero-copy">
          <p className="hm-pill">
            <span aria-hidden="true" />
            {hero.pill}
          </p>
          <h1 className="hm-h1">
            {hero.h1a} <span>{hero.h1b}</span>
          </h1>
          <p className="hm-sub">{hero.sub}</p>
          <ol className="hm-after" aria-label={hero.afterLabel}>
            {hero.after.map((a, i) => (
              <li key={a.t}>
                <span className="hm-num" aria-hidden="true">
                  {i + 1}
                </span>
                <span>
                  <b>{a.t}</b> {a.d}
                </span>
              </li>
            ))}
          </ol>
          <ul className="hm-chips" aria-label={hero.chipsLabel}>
            {hero.chips.map((chip, i) => (
              <li key={chip} className={`hm-chip c${i}`}>
                <SvgPath d={CHIP_ICONS[i]} size={15} width={2.4} />
                {chip}
              </li>
            ))}
          </ul>
        </div>
        <div className="hm-hero-card">
          <Globe />
          <StarterCard
            c={c.starter}
            defaultCountry={defaultCountry}
            onSubmit={onSubmit}
            onRedirect={onRedirect}
          />
        </div>
      </div>
    </section>
  )
}

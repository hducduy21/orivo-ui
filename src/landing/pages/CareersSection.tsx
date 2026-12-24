import { useState } from 'react'
import type { Lang } from '../../data/copy'
import { CAREERS_COPY, OPEN_POSITIONS } from './careersData'
import type { JobOpening } from './careersData'

/** Careers banner; its button reveals the open positions (currently an empty state). */
export function CareersSection({
  lang,
  positions = OPEN_POSITIONS,
}: {
  lang: Lang
  positions?: JobOpening[]
}) {
  const [open, setOpen] = useState(false)
  const c = CAREERS_COPY[lang]
  return (
    <section id="careers" aria-labelledby="careers-h" className="pg-anchor ab-careers">
      <div className="rv ab-banner">
        <div className="ab-banner-copy">
          <div className="eyebrow">{c.eyebrow}</div>
          <h2 id="careers-h">{c.title}</h2>
          <p>{c.text}</p>
        </div>
        <button
          type="button"
          className="ab-banner-btn"
          aria-expanded={open}
          aria-controls="careers-open"
          onClick={() => setOpen((v) => !v)}
        >
          {c.button}
        </button>
        <div id="careers-open" className="ab-open" hidden={!open}>
          <h3>{c.openTitle}</h3>
          {positions.length === 0 ? (
            <div data-testid="careers-empty">
              <strong>{c.emptyTitle}</strong>
              <p className="muted">{c.emptyText}</p>
            </div>
          ) : (
            <ul>
              {positions.map((p) => (
                <li key={p.id}>{p.title}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

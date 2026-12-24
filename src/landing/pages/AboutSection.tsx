import type { Lang } from '../../data/copy'
import { ABOUT_COPY } from './aboutData'

/** Story, mission and core values (the top of the About page). */
export function AboutSection({ lang }: { lang: Lang }) {
  const { story, mission, values } = ABOUT_COPY[lang]
  return (
    <>
      <section id="about" aria-labelledby="about-h" className="pg-anchor ab-story">
        <div className="w">
          <div className="rv ab-intro">
            <div className="eyebrow">{story.eyebrow}</div>
            <h1 id="about-h" className="ab-title">
              {story.title}
            </h1>
          </div>
          <div className="ab-story-grid">
            <div className="ab-prose">
              {story.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <div className="rv ab-compare" role="img" aria-label={story.compareLabel}>
              <div>
                <div className="ab-compare-h">{story.traditional}</div>
                <div className="ab-chain">
                  {story.chain.map((step, i) => (
                    <span key={step} className="ab-chain-item">
                      <span className="ab-step">{step}</span>
                      {i < story.chain.length - 1 && <span className="ab-arrow">→</span>}
                    </span>
                  ))}
                </div>
                <div className="ab-problems">
                  {story.problems.map((p) => (
                    <span key={p}>● {p}</span>
                  ))}
                </div>
              </div>
              <div className="ab-rule" />
              <div>
                <div className="ab-compare-h orivo">Orivo</div>
                <div className="ab-agents">
                  {story.agents.map((a) => (
                    <span key={a}>{a}</span>
                  ))}
                </div>
                <div className="ab-parallel">● {story.parallel}</div>
              </div>
            </div>
          </div>
          <p className="ab-closing">{story.closing}</p>
        </div>
      </section>
      <section aria-labelledby="mission-h" className="ab-mission">
        <div className="rv">
          <h2 id="mission-h" className="eyebrow">
            {mission.eyebrow}
          </h2>
          <p>
            <span>{mission.highlight}</span>
            {mission.rest}
          </p>
        </div>
      </section>
      <section aria-labelledby="values-h" className="ab-values">
        <div className="w">
          <h2 id="values-h" className="rv eyebrow">
            {values.eyebrow}
          </h2>
          <ol className="ab-value-grid">
            {values.items.map((v, i) => (
              <li key={v.t} className="fl ab-value">
                <div className="ab-value-num" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </div>
                <h3>{v.t}</h3>
                <p>{v.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  )
}

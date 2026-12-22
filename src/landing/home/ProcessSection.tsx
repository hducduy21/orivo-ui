import type { HomeCopy } from './homeCopy'
import { ProcessCube } from './ProcessCube'
import { STAGE_COLORS } from './stageColors'

export function ProcessSection({ c }: { c: HomeCopy['process'] }) {
  return (
    <section id="quy-trinh" className="hm-process">
      <div className="w">
        <div className="rv hm-head">
          <p className="eyebrow">{c.eyebrow}</p>
          <h2 className="hm-h2">{c.title}</h2>
          <p className="hm-lead">{c.sub}</p>
        </div>
        <div className="hm-process-row">
          <ProcessCube c={c} />
          <ol className="hm-stages">
            {c.stages.map((s, i) => (
              <li key={s.t} className="rv">
                <div className="hm-stage-head">
                  <span aria-hidden="true" style={{ background: STAGE_COLORS[i][0] }}>
                    {i + 1}
                  </span>
                  <h3>{s.t}</h3>
                </div>
                <p>{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

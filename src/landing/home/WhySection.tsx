import type { HomeCopy } from './homeCopy'

export function WhySection({ c }: { c: HomeCopy['why'] }) {
  return (
    <section id="vi-sao" className="hm-why">
      <div className="w">
        <h2 className="rv hm-h2">{c.title}</h2>
        <ul className="hm-why-grid">
          {c.items.map((s, i) => (
            <li key={s.t} className="fl hm-why-card">
              <div className="hm-why-num" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </div>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

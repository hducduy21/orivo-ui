import type { HomeCopy } from './homeCopy'
import { Phone3D } from './Phone3D'
import { SvgPath } from './SvgPath'

export function PortalSection({ c }: { c: HomeCopy['portal'] }) {
  const column = (items: HomeCopy['portal']['items'], side: string) => (
    <div className={`hm-portal-col ${side}`}>
      {items.map((f) => (
        <div key={f.t} className="rv hm-card">
          <div className="hm-card-head">
            <span className="hm-card-icon">
              <SvgPath d={f.icon} />
            </span>
            <h3>{f.t}</h3>
          </div>
          <p>{f.d}</p>
        </div>
      ))}
    </div>
  )
  return (
    <section id="cong-du-an" className="hm-portal">
      <div className="w">
        <div className="rv hm-head center">
          <p className="eyebrow">{c.eyebrow}</p>
          <h2 className="hm-h2">{c.title}</h2>
        </div>
        <div className="hm-portal-grid">
          {column(c.items.slice(0, 3), 'left')}
          <Phone3D c={c.phone} alt={c.phoneAlt} />
          {column(c.items.slice(3), 'right')}
        </div>
      </div>
    </section>
  )
}

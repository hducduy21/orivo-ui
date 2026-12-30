import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'

const DOTS = (() => {
  const out: { transform: string; opacity: number }[] = []
  for (let lat = -75; lat <= 75; lat += 15) {
    const cos = Math.cos((lat * Math.PI) / 180)
    const n = Math.max(4, Math.round(18 * cos))
    for (let k = 0; k < n; k++) {
      const lon = (360 / n) * k + (lat % 30 === 0 ? 0 : 180 / n)
      out.push({
        transform: `rotateY(${lon.toFixed(1)}deg) rotateX(${lat}deg) translateZ(250px)`,
        opacity: Number((0.45 + 0.55 * cos).toFixed(2)),
      })
    }
  }
  return out
})()

const RINGS: CSSProperties[] = [
  { transform: 'rotateX(90deg)' },
  {},
  { transform: 'rotateY(60deg)' },
  { transform: 'rotateY(120deg)' },
]

/** Decorative CSS 3D globe behind the starter card (hidden on small screens). */
export function Globe() {
  const ref = useRef<HTMLDivElement>(null)
  const [offscreen, setOffscreen] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setOffscreen(!entry.isIntersecting))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} aria-hidden="true" className={`hm-globe${offscreen ? ' is-offscreen' : ''}`}>
      <div className="p3 hm-globe-tilt">
        <div className="p3 globe-in">
          {DOTS.map((d, i) => (
            <span key={i} className="dot" style={d} />
          ))}
          {RINGS.map((r, i) => (
            <span key={i} className="hm-meridian" style={r} />
          ))}
        </div>
      </div>
    </div>
  )
}

import type { HomeCopy } from './homeCopy'

export function FinalCta({
  c,
  onStart,
}: {
  c: Omit<HomeCopy['final'], 'note'> & { note?: string }
  onStart: () => void
}) {
  return (
    <section className="hm-final">
      <div className="rv">
        <h2 className="hm-final-title">{c.title}</h2>
        <p>{c.sub}</p>
        <button type="button" className="hm-final-btn" onClick={onStart}>
          {c.cta}
        </button>
        {c.note && <p className="hm-final-note">{c.note}</p>}
      </div>
    </section>
  )
}

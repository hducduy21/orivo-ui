import { useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { OrivoMark } from '../../components/shared'
import type { HomeCopy } from './homeCopy'
import { STAGE_COLORS } from './stageColors'

const OFF = -22
const STEP = 72

/** Five-sided box, one side per stage. Drag sideways, arrow keys, arrow buttons or dots. */
export function ProcessCube({ c }: { c: HomeCopy['process'] }) {
  const [rot, setRot] = useState(OFF)
  const [dragging, setDragging] = useState(false)
  const drag = useRef<{ x: number; r: number } | null>(null)
  const k = Math.round((OFF - rot) / STEP)
  const active = ((k % 5) + 5) % 5

  /** Turns the shorter way to face `i`. */
  function goTo(i: number) {
    let d = (((i - active) % 5) + 5) % 5
    if (d > 2) d -= 5
    setDragging(false)
    setRot(OFF - STEP * (k + d))
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'ArrowLeft') goTo((active + 4) % 5)
    else if (e.key === 'ArrowRight') goTo((active + 1) % 5)
    else return
    e.preventDefault()
  }

  function release() {
    if (!drag.current) return
    drag.current = null
    setDragging(false)
    setRot((r) => OFF - STEP * Math.round((OFF - r) / STEP))
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    drag.current = { x: e.clientX, r: rot }
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDragging(true)
  }

  const current = c.current(active + 1, c.stages[active].t)

  return (
    <div className="hm-cube-col">
      <div
        className={`hm-cube-stage${dragging ? ' dragging' : ''}`}
        role="group"
        aria-label={c.cubeLabel}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={(e) => {
          if (drag.current) setRot(drag.current.r + (e.clientX - drag.current.x) * 0.6)
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <div className="hm-cube-scale" aria-hidden="true">
          <div
            className="p3 hm-cube"
            style={{ transform: `rotateX(-16deg) rotateY(${rot.toFixed(1)}deg)` }}
          >
            {c.stages.map((s, i) => (
              <div
                key={s.t}
                className="f hm-face"
                style={{
                  transform: `rotateY(${i * STEP}deg) translateZ(206px)`,
                  background: `linear-gradient(145deg, ${STAGE_COLORS[i][0]}, ${STAGE_COLORS[i][1]})`,
                }}
              >
                <div className="orivo-mono">
                  {c.face} 0{i + 1}
                </div>
                <div>
                  <div className="hm-face-num">{i + 1}</div>
                  <div className="hm-face-t">{s.t}</div>
                </div>
              </div>
            ))}
            <div className="f hm-lid top">
              <OrivoMark size={120} />
            </div>
            <div className="f hm-lid bottom" />
          </div>
        </div>
      </div>
      <div className="hm-cube-nav">
        <button
          type="button"
          className="hm-arrow"
          onClick={() => goTo((active + 4) % 5)}
          aria-label={c.prev}
        >
          ‹
        </button>
        {c.stages.map((s, i) => (
          <button
            key={s.t}
            type="button"
            className="hm-dot"
            onClick={() => goTo(i)}
            aria-label={`${c.view} ${i + 1}: ${s.t}`}
            aria-pressed={i === active}
            style={{
              borderColor: i === active ? '#fff' : STAGE_COLORS[i][0],
              background: i === active ? STAGE_COLORS[i][0] : undefined,
              color: i === active && i === 1 ? '#0a0e1a' : undefined,
            }}
          >
            {i + 1}
          </button>
        ))}
        <button
          type="button"
          className="hm-arrow"
          onClick={() => goTo((active + 1) % 5)}
          aria-label={c.next}
        >
          ›
        </button>
      </div>
      <p className="hm-drag">{c.drag}</p>
      <p className="sr-only" aria-live="polite" data-testid="cube-current">
        {current}
      </p>
    </div>
  )
}

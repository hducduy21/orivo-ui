import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ProcessCube } from './ProcessCube'
import { HOME_COPY } from './homeCopy'
import css from './home.css?raw'

afterEach(cleanup)
const c = HOME_COPY.vi.process
const current = () => screen.getByTestId('cube-current').textContent
const at = (n: number) => c.current(n, c.stages[n - 1].t)

describe('ProcessCube', () => {
  it('moves with arrow buttons, wrapping around', () => {
    render(<ProcessCube c={c} />)
    expect(current()).toBe(at(1))
    fireEvent.click(screen.getByRole('button', { name: c.prev }))
    expect(current()).toBe(at(5))
    fireEvent.click(screen.getByRole('button', { name: c.next }))
    expect(current()).toBe(at(1))
  })

  it('moves with a dot and marks it pressed', () => {
    render(<ProcessCube c={c} />)
    const dot = screen.getByRole('button', { name: `${c.view} 3: ${c.stages[2].t}` })
    fireEvent.click(dot)
    expect(current()).toBe(at(3))
    expect(dot.getAttribute('aria-pressed')).toBe('true')
  })

  it('moves with the arrow keys', () => {
    render(<ProcessCube c={c} />)
    const stage = screen.getByRole('group', { name: c.cubeLabel })
    fireEvent.keyDown(stage, { key: 'ArrowRight' })
    expect(current()).toBe(at(2))
    fireEvent.keyDown(stage, { key: 'ArrowLeft' })
    expect(current()).toBe(at(1))
  })

  it('stops animations and transitions for reduced motion', () => {
    const rule = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))
    expect(rule).toContain('animation: none !important')
    expect(rule).toContain('transition: none !important')
  })
})

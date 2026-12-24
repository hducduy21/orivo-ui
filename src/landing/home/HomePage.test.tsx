import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { Lang } from '../../data/copy'
import { HomePage } from './HomePage'
import { HOME_COPY } from './homeCopy'

afterEach(cleanup)

const H1: Record<Lang, string> = {
  vi: 'Sức mạnh AI, trách nhiệm con\u00a0người',
  en: 'AI power, human accountability',
}

function setup(lang: Lang) {
  return render(
    <MemoryRouter>
      <HomePage lang={lang} setLang={vi.fn()} onSubmitLead={vi.fn()} />
    </MemoryRouter>,
  )
}

describe.each(['vi', 'en'] as const)('home page (%s)', (lang) => {
  it('has one H1 and never skips a heading level', () => {
    const { container } = setup(lang)
    const h1s = container.querySelectorAll('h1')
    expect(h1s).toHaveLength(1)
    expect(h1s[0].textContent).toBe(H1[lang])
    const levels = Array.from(container.querySelectorAll('h1,h2,h3,h4')).map((h) =>
      Number(h.tagName[1]),
    )
    expect(levels[0]).toBe(1)
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1)
    }
  })

  it('only links to existing sections and routes', () => {
    const { container } = setup(lang)
    const routes = ['/login', '/company#about', '/company#team', '/company#careers']
    for (const a of Array.from(container.querySelectorAll('a'))) {
      const href = a.getAttribute('href') ?? ''
      if (href.startsWith('#')) expect(container.querySelector(href)).not.toBeNull()
      else expect(routes).toContain(href)
      expect((a.getAttribute('aria-label') ?? a.textContent ?? '').trim()).not.toBe('')
    }
    expect(container.querySelector('a[href="/company#team"]')).not.toBeNull()
  })

  it('shows the five Why us items in the chosen language', () => {
    setup(lang)
    for (const item of HOME_COPY[lang].why.items) {
      expect(screen.getByRole('heading', { name: item.t })).toBeTruthy()
    }
  })
})

describe('home page calls to action', () => {
  it('moves focus to the starter card', () => {
    setup('vi')
    fireEvent.click(screen.getByRole('button', { name: HOME_COPY.vi.final.cta }))
    expect(document.activeElement?.id).toBe('starter')
  })
})

describe('home page hash', () => {
  it('focuses the starter card when opened at #starter', () => {
    window.history.replaceState(null, '', '/#starter')
    setup('en')
    expect(document.activeElement?.id).toBe('starter')
    window.history.replaceState(null, '', '/')
  })
})

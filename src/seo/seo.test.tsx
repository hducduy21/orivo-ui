import { describe, it, expect, beforeEach } from 'vitest'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { applyPageMeta, usePageMeta } from './usePageMeta'
import { LANDING_META } from './landingMeta'
import { isNoindexPath, NOINDEX_PREFIXES } from './noindexRoutes'
import { RouteMeta } from './RouteMeta'

const q = (sel: string) => document.head.querySelector(sel)

beforeEach(() => {
  document.head.innerHTML = `<title>Base</title><meta name="description" content="base desc"><link rel="canonical" href="https://orivo.asia/"><meta property="og:url" content="https://orivo.asia/">`
  document.documentElement.setAttribute('lang', 'vi')
  document.title = 'Base'
})

describe('applyPageMeta', () => {
  it('sets and restores title, description, og, lang', () => {
    const restore = applyPageMeta({ ...LANDING_META.en, path: '/', lang: 'en' })
    expect(document.title).toBe(LANDING_META.en.title)
    expect(q('meta[name="description"]')?.getAttribute('content')).toBe(LANDING_META.en.description)
    expect(q('meta[property="og:title"]')?.getAttribute('content')).toBe(LANDING_META.en.title)
    expect(q('meta[property="og:locale"]')?.getAttribute('content')).toBe('en_US')
    expect(q('link[rel="canonical"]')?.getAttribute('href')).toBe('https://orivo.asia/')
    expect(document.documentElement.lang).toBe('en')
    restore()
    expect(document.title).toBe('Base')
    expect(q('meta[name="description"]')?.getAttribute('content')).toBe('base desc')
    expect(q('meta[property="og:title"]')).toBeNull()
    expect(document.documentElement.lang).toBe('vi')
  })

  it('noindex adds robots, drops canonical, then restores', () => {
    const restore = applyPageMeta({ noindex: true })
    expect(q('meta[name="robots"]')?.getAttribute('content')).toBe('noindex, nofollow')
    expect(q('link[rel="canonical"]')).toBeNull()
    restore()
    expect(q('meta[name="robots"]')).toBeNull()
    expect(q('link[rel="canonical"]')?.getAttribute('href')).toBe('https://orivo.asia/')
  })
})

function Probe({ lang }: { lang: 'vi' | 'en' }) {
  usePageMeta({ ...LANDING_META[lang], path: '/', lang })
  return null
}

describe('usePageMeta', () => {
  it('follows language switch and restores on unmount', () => {
    const { rerender, unmount } = render(<Probe lang="vi" />)
    expect(document.title).toBe(LANDING_META.vi.title)
    expect(document.documentElement.lang).toBe('vi')
    rerender(<Probe lang="en" />)
    expect(document.title).toBe(LANDING_META.en.title)
    expect(q('meta[property="og:locale"]')?.getAttribute('content')).toBe('en_US')
    expect(document.documentElement.lang).toBe('en')
    rerender(<Probe lang="vi" />)
    expect(q('meta[property="og:locale"]')?.getAttribute('content')).toBe('vi_VN')
    unmount()
    expect(document.title).toBe('Base')
  })
})

describe('RouteMeta', () => {
  it.each(['/app/dashboard', '/admin/projects', '/login', '/register', '/auth/callback'])(
    'noindex on %s',
    (p) => {
      render(
        <MemoryRouter initialEntries={[p]}>
          <RouteMeta lang="en" />
        </MemoryRouter>,
      )
      expect(q('meta[name="robots"]')?.getAttribute('content')).toBe('noindex, nofollow')
    },
  )
  it.each(['/', '/company'])('indexable on %s', (p) => {
    render(
      <MemoryRouter initialEntries={[p]}>
        <RouteMeta lang="en" />
      </MemoryRouter>,
    )
    expect(q('meta[name="robots"]')).toBeNull()
  })
  it('titles app and auth routes in the UI language (BUG-159)', () => {
    const view = (l: 'vi' | 'en') => (
      <MemoryRouter initialEntries={['/app/dashboard']}>
        <RouteMeta lang={l} />
      </MemoryRouter>
    )
    const { rerender, unmount } = render(view('en'))
    expect(document.title).toBe(LANDING_META.en.title)
    rerender(view('vi'))
    expect(document.title).toBe(LANDING_META.vi.title)
    unmount()
    expect(document.title).toBe('Base')
  })
  it('leaves the invite title to the invite page', () => {
    render(
      <MemoryRouter initialEntries={['/project-invite']}>
        <RouteMeta lang="en" />
      </MemoryRouter>,
    )
    expect(document.title).toBe('Base')
  })
  it('prefix matching is segment based', () => {
    expect(isNoindexPath('/application')).toBe(false)
    expect(NOINDEX_PREFIXES).toContain('/app')
  })
})

describe('meta strings', () => {
  it.each(['vi', 'en'] as const)('%s title <= 60 and description <= 160', (l) => {
    expect(LANDING_META[l].title.length).toBeLessThanOrEqual(60)
    expect(LANDING_META[l].description.length).toBeLessThanOrEqual(160)
  })
})

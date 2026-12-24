import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import type { ReactElement } from 'react'
import { AboutSection } from './AboutSection'
import { CareersSection } from './CareersSection'
import { TeamSection } from './TeamSection'
import { CompanyPage } from './CompanyPage'
import { TEAM } from './teamData'
import { ABOUT_COPY } from './aboutData'
import { LandingFooter } from '../LandingFooter'
import { COMPANY_PAGES, PUBLIC_PATH } from './publicRoutes'

afterEach(cleanup)
const setLang = vi.fn()
const renderPage = (ui: ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('LandingFooter', () => {
  it('has Company and Legal groups, links to every page and no contact', () => {
    renderPage(<LandingFooter lang="en" />)
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'))
    for (const id of COMPANY_PAGES) expect(hrefs).toContain(PUBLIC_PATH[id])
    expect(screen.queryByText(/contact|liên hệ/i)).toBeNull()
    expect(screen.queryByText('Legal')).toBeNull()
  })
  it('uses Vietnamese labels', () => {
    renderPage(<LandingFooter lang="vi" />)
    expect(screen.getByRole('heading', { name: 'Công ty' })).toBeTruthy()
    expect(screen.queryByText(/liên hệ/i)).toBeNull()
  })
})

describe('AboutSection', () => {
  it.each(['vi', 'en'] as const)('renders story, mission and three values (%s)', (lang) => {
    renderPage(<AboutSection lang={lang} />)
    const c = ABOUT_COPY[lang]
    expect(screen.getByRole('heading', { level: 1, name: c.story.title })).toBeTruthy()
    expect(screen.getByRole('img', { name: c.story.compareLabel })).toBeTruthy()
    expect(screen.getByRole('heading', { name: c.mission.eyebrow })).toBeTruthy()
    for (const v of c.values.items)
      expect(screen.getByRole('heading', { level: 3, name: v.t })).toBeTruthy()
  })
})

describe('CareersSection', () => {
  it('reveals the empty open positions from the banner button, with no form', () => {
    renderPage(<CareersSection lang="en" />)
    const button = screen.getByRole('button', { name: 'See open positions →' })
    const panel = document.getElementById('careers-open') as HTMLElement
    expect(panel.hidden).toBe(true)
    fireEvent.click(button)
    expect(panel.hidden).toBe(false)
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('No open positions yet')).toBeTruthy()
    expect(document.querySelector('form, input[type=file]')).toBeNull()
  })
})

describe('TeamSection', () => {
  it('shows 12 members in order with avatar path and initials fallback', () => {
    expect(TEAM).toHaveLength(12)
    renderPage(<TeamSection lang="en" />)
    const names = within(document.querySelector('.tm-grid') as HTMLElement)
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent)
    expect(names).toEqual([
      'Sam',
      'Priya',
      'Lukas',
      'Aiko',
      'Viktor',
      'Amara',
      'Minh',
      'Diego',
      'Linh',
      'Oliver',
      'Chloé',
      'Mai',
    ])
    expect(screen.getByText(/AI agent/)).toBeTruthy()
    const img = screen.getByAltText('Chloé, Scribe') as HTMLImageElement
    expect(img.getAttribute('src')).toBe('/team/chloe.png')
    expect(screen.getAllByText('S').length).toBeGreaterThan(0)
    fireEvent.error(img)
    expect(screen.queryByAltText('Chloé, Scribe')).toBeNull()
  })
  it('drops initials once the image loads', () => {
    renderPage(<TeamSection lang="en" />)
    fireEvent.load(screen.getByAltText('Sam, Scrum Master / Orchestrator'))
    expect(screen.queryByText('S', { selector: '.tm-initial' })).toBeNull()
  })
})

function Where() {
  const { pathname, hash } = useLocation()
  return <output>{pathname + hash}</output>
}

describe('CompanyPage', () => {
  it('uses the home navigation with links back to the home sections', () => {
    renderPage(<CompanyPage lang="vi" setLang={setLang} />)
    const nav = screen.getByRole('navigation', { name: 'Chính' })
    const hrefs = within(nav)
      .getAllByRole('link')
      .map((a) => a.getAttribute('href'))
    expect(hrefs).toEqual(
      expect.arrayContaining(['/', '/#cong-du-an', '/#quy-trinh', '/#vi-sao', '/login']),
    )
    expect(within(nav).getByRole('link', { name: 'Giới thiệu' }).getAttribute('aria-current')).toBe(
      'page',
    )
    expect(document.title).toBe('Giới thiệu · Orivo')
  })
  it('start buttons lead to the home starter card when signed out', () => {
    render(
      <MemoryRouter initialEntries={['/company']}>
        <Routes>
          <Route path="/company" element={<CompanyPage lang="en" setLang={setLang} />} />
          <Route path="/" element={<Where />} />
        </Routes>
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Start a project →' }))
    expect(screen.getByRole('status').textContent).toBe('/#starter')
  })
  it('start buttons use the in-app flow when signed in', () => {
    const start = vi.fn()
    renderPage(
      <CompanyPage
        lang="en"
        setLang={setLang}
        dashboardPath="/app/dashboard"
        onStartInApp={start}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Start a project →' }))
    expect(start).toHaveBeenCalled()
    expect(screen.getByRole('link', { name: 'Dashboard' }).getAttribute('href')).toBe(
      '/app/dashboard',
    )
  })
  it('renders About, Team, Careers in order with anchors', () => {
    renderPage(<CompanyPage lang="en" setLang={setLang} />)
    const ids = Array.from(document.querySelectorAll('section.pg-anchor')).map((n) => n.id)
    expect(ids).toEqual(['about', 'team', 'careers'])
  })
  it('footer links point to the company anchors', () => {
    renderPage(<LandingFooter lang="en" />)
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'))
    expect(hrefs).toEqual(
      expect.arrayContaining(['/company#about', '/company#team', '/company#careers']),
    )
  })
})

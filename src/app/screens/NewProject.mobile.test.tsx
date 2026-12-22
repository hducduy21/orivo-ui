import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { projectsApi } from '../../api/projects'
import { makeT } from '../../data/i18n'
import { ENTITY_TYPE_KEYS } from '../../data/projectOptions'
import { stubCompact } from '../../test/compact'
import { ScreenNewProject } from './NewProject'

vi.mock('../../api/projects', () => ({ projectsApi: { create: vi.fn() } }))

const t = makeT('en')
const click = (label: string) =>
  fireEvent.click(screen.getByRole('button', { name: (name) => name.includes(label) }))
const entity = ENTITY_TYPE_KEYS.find((k) => k !== 'individual') ?? ENTITY_TYPE_KEYS[1]
const type = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } })
const nameInput = () => screen.getByPlaceholderText(t(`newp_extra.entityTypes.${entity}.namePh`))
const currentStep = () =>
  within(screen.getByRole('list', { name: t('newProject.stepperLabel') }))
    .getAllByRole('listitem')
    .findIndex((li) => li.getAttribute('aria-current') === 'step')

const scrollIntoView = vi.fn()

function fillEntity() {
  click(t(`newp_extra.entityTypes.${entity}.l`))
  type(nameInput(), 'Acme')
  type(screen.getByPlaceholderText('vd. 123 Nguyễn Huệ, Q1, TP.HCM'), '1 Main St')
  type(screen.getByPlaceholderText('901 234 567'), '901234567')
}

beforeEach(() => {
  stubCompact()
  window.scrollTo = vi.fn()
  Element.prototype.scrollIntoView = scrollIntoView
  render(
    <MemoryRouter>
      <ScreenNewProject t={t} />
    </MemoryRouter>,
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

describe('new project wizard on phones', () => {
  it('moves the indicator with Continue and Back and keeps the values', () => {
    expect(currentStep()).toBe(0)
    fillEntity()
    click(t('common.continue'))
    expect(currentStep()).toBe(1)
    click(t('common.back'))
    expect(currentStep()).toBe(0)
    expect((nameInput() as HTMLInputElement).value).toBe('Acme')
  })

  it('scrolls the first invalid field into view', () => {
    fillEntity()
    type(nameInput(), ' ')
    click(t('common.continue'))
    expect(currentStep()).toBe(0)
    expect(document.activeElement).toBe(nameInput())
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center' })
  })

  it('cannot be submitted twice while pending', () => {
    vi.mocked(projectsApi.create).mockReturnValue(new Promise(() => {}))
    fillEntity()
    click(t('common.continue'))
    type(screen.getByPlaceholderText('vd. Website bán hàng Orivo Studio'), 'Shop')
    type(screen.getByPlaceholderText(t('newp_extra.descPh')), 'A shop')
    click(t('newp_extra.timelines.URGENT.l'))
    click(t('newp.types.website.l'))
    click(t('common.continue'))
    click(t('newp_extra.skipStep'))
    click(t('newp_extra.contracts.FIXED_PRICE.l'))
    click(t('newp_extra.placeOrder'))
    const button = screen.getByRole<HTMLButtonElement>('button', {
      name: (n) => n.includes(t('newp_extra.placingOrder')),
    })
    expect(button.disabled).toBe(true)
    fireEvent.click(button)
    expect(projectsApi.create).toHaveBeenCalledTimes(1)
  })
})

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { projectsApi } from '../../api/projects'
import { makeT } from '../../data/i18n'
import { ENTITY_TYPE_KEYS } from '../../data/projectOptions'
import { ScreenNewProject } from './NewProject'

vi.mock('../../api/projects', () => ({ projectsApi: { create: vi.fn() } }))

const t = makeT('en')
/** Option cards include a description in their accessible name, so match on the label inside it. */
const click = (label: string) =>
  fireEvent.click(screen.getByRole('button', { name: (name) => name.includes(label) }))
const entity = ENTITY_TYPE_KEYS.find((k) => k !== 'individual') ?? ENTITY_TYPE_KEYS[1]
const type = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } })
const position = () => screen.getByLabelText(t('newp_extra.entityPositionLabel'), { exact: false })

function fillEntity(value: string) {
  render(
    <MemoryRouter>
      <ScreenNewProject t={t} />
    </MemoryRouter>,
  )
  click(t(`newp_extra.entityTypes.${entity}.l`))
  type(screen.getByPlaceholderText(t(`newp_extra.entityTypes.${entity}.namePh`)), 'Acme')
  type(screen.getByPlaceholderText('vd. 123 Nguyễn Huệ, Q1, TP.HCM'), '1 Main St')
  type(screen.getByPlaceholderText('901 234 567'), '901234567')
  type(position(), value)
  click(t('common.continue'))
}

function submitRest() {
  type(screen.getByPlaceholderText('vd. Website bán hàng Orivo Studio'), 'Shop')
  type(screen.getByPlaceholderText(t('newp_extra.descPh')), 'A shop')
  click(t('newp_extra.timelines.URGENT.l'))
  click(t('newp.types.website.l'))
  click(t('common.continue'))
  click(t('newp_extra.skipStep'))
  click(t('newp_extra.contracts.FIXED_PRICE.l'))
  click(t('newp_extra.placeOrder'))
}

const sent = () => vi.mocked(projectsApi.create).mock.calls[0][0]

describe('ScreenNewProject entity position', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    window.scrollTo = vi.fn()
    vi.mocked(projectsApi.create).mockResolvedValue({ success: false, message: 'no', data: null })
  })
  afterEach(cleanup)

  it.each([
    ['vi', 'chức vụ của bạn'],
    ['en', 'your position'],
  ] as const)('hints the empty position input in %s without filling it', (lang, hint) => {
    const tl = makeT(lang)
    render(
      <MemoryRouter>
        <ScreenNewProject t={tl} />
      </MemoryRouter>,
    )
    click(tl(`newp_extra.entityTypes.${entity}.l`))
    const input = screen.getByPlaceholderText<HTMLInputElement>(hint)
    expect(input.id).toBe('entity-position')
    expect(input.value).toBe('')
  })

  it('blocks 256 characters with an error', () => {
    fillEntity('a'.repeat(256))
    expect(document.getElementById('entity-position-error')?.textContent).toBe(t('newp_extra.entityPositionTooLong'))
    expect(position()).toBeTruthy()
  })

  it('omits an empty position', () => {
    fillEntity('   ')
    submitRest()
    expect(sent()).not.toHaveProperty('entityUserPosition')
  })

  it('sends the trimmed position and shows the localized server field error', async () => {
    vi.mocked(projectsApi.create).mockRejectedValue({
      isAxiosError: true,
      response: { data: { data: { fieldErrors: { entityUserPosition: 'server says no' } } } },
    })
    fillEntity(' Director ')
    submitRest()
    expect(sent().entityUserPosition).toBe('Director')
    await screen.findByText(t('projectErrors.field.entityUserPosition'))
    expect(screen.queryByText('server says no')).toBeNull()
    expect(position().getAttribute('aria-describedby')).toBe('entity-position-error')
  })
})

describe('ScreenNewProject currency', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    window.scrollTo = vi.fn()
    vi.mocked(projectsApi.create).mockResolvedValue({ success: false, message: 'no', data: null })
  })
  afterEach(cleanup)

  it('lays out the budget row: amount grows, currency select is compact (not width:100%)', () => {
    fillEntity('')
    type(screen.getByPlaceholderText('vd. Website bán hàng Orivo Studio'), 'Shop')
    type(screen.getByPlaceholderText(t('newp_extra.descPh')), 'A shop')
    click(t('newp_extra.timelines.URGENT.l'))
    click(t('newp.types.website.l'))
    const amount = screen.getByRole('textbox', { name: t('newp_extra.budgetLabel') })
    const select = screen.getByRole('combobox', { name: t('money.currency') })
    expect(amount.className).toContain('v2-input-grow')
    expect(select.className).toContain('v2-input-auto')
  })

  it('sends VND by default, even without a budget', () => {
    fillEntity('')
    submitRest()
    expect(sent().budgetCurrency).toBe('VND')
    expect(sent()).not.toHaveProperty('budget')
  })

  it('offers only VND and USD and sends a USD budget with decimals', () => {
    fillEntity('')
    type(screen.getByPlaceholderText('vd. Website bán hàng Orivo Studio'), 'Shop')
    type(screen.getByPlaceholderText(t('newp_extra.descPh')), 'A shop')
    click(t('newp_extra.timelines.URGENT.l'))
    click(t('newp.types.website.l'))
    const select = screen.getByRole('combobox', { name: t('money.currency') }) as HTMLSelectElement
    expect(select.value).toBe('VND')
    expect([...select.options].map((o) => o.value)).toEqual(['VND', 'USD'])
    type(select, 'USD')
    type(screen.getByRole('textbox', { name: t('newp_extra.budgetLabel') }), '2000,50')
    click(t('common.continue'))
    click(t('newp_extra.skipStep'))
    click(t('newp_extra.contracts.FIXED_PRICE.l'))
    click(t('newp_extra.placeOrder'))
    expect(sent()).toMatchObject({ budget: 2000.5, budgetCurrency: 'USD' })
  })
})

describe('ScreenNewProject currency', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    window.scrollTo = vi.fn()
    vi.mocked(projectsApi.create).mockResolvedValue({ success: false, message: 'no', data: null })
  })
  afterEach(cleanup)

  it('sends VND by default, even without a budget', () => {
    fillEntity('')
    submitRest()
    expect(sent().budgetCurrency).toBe('VND')
    expect(sent()).not.toHaveProperty('budget')
  })

  it('offers only VND and USD and sends a USD budget with decimals', () => {
    fillEntity('')
    type(screen.getByPlaceholderText('vd. Website bán hàng Orivo Studio'), 'Shop')
    type(screen.getByPlaceholderText(t('newp_extra.descPh')), 'A shop')
    click(t('newp_extra.timelines.URGENT.l'))
    click(t('newp.types.website.l'))
    const select = screen.getByRole('combobox', { name: t('money.currency') }) as HTMLSelectElement
    expect(select.value).toBe('VND')
    expect([...select.options].map((o) => o.value)).toEqual(['VND', 'USD'])
    type(select, 'USD')
    type(screen.getByRole('textbox', { name: t('newp_extra.budgetLabel') }), '2000,50')
    click(t('common.continue'))
    click(t('newp_extra.skipStep'))
    click(t('newp_extra.contracts.FIXED_PRICE.l'))
    click(t('newp_extra.placeOrder'))
    expect(sent()).toMatchObject({ budget: 2000.5, budgetCurrency: 'USD' })
  })
  function openBudget() {
    fillEntity('')
    type(screen.getByPlaceholderText('vd. Website bán hàng Orivo Studio'), 'Shop')
    type(screen.getByPlaceholderText(t('newp_extra.descPh')), 'A shop')
    click(t('newp_extra.timelines.URGENT.l'))
    click(t('newp.types.website.l'))
    return screen.getByRole<HTMLInputElement>('textbox', { name: t('newp_extra.budgetLabel') })
  }

  it.each(['25.000.000', '25,000,000'])('sends a budget typed as %s in full', (keys) => {
    const budget = openBudget()
    for (const key of keys) type(budget, budget.value + key)
    click(t('common.continue'))
    click(t('newp_extra.skipStep'))
    click(t('newp_extra.contracts.FIXED_PRICE.l'))
    click(t('newp_extra.placeOrder'))
    expect(sent()).toMatchObject({ budget: 25000000, budgetCurrency: 'VND' })
  })

  it.each(['-1', '100.5'])('stays on the step for a budget of %s', (bad) => {
    const budget = openBudget()
    for (const key of bad) type(budget, budget.value + key)
    expect(budget.value).toBe(bad)
    click(t('common.continue'))
    expect(screen.getByText(t('money.errorInvalidAmountVnd'))).toBeTruthy()
    expect(budget.getAttribute('aria-invalid')).toBe('true')
  })

  it('limits the name and description length (SD §9)', () => {
    fillEntity('')
    expect(screen.getByPlaceholderText('vd. Website bán hàng Orivo Studio').getAttribute('maxlength')).toBe('255')
    expect(screen.getByPlaceholderText(t('newp_extra.descPh')).getAttribute('maxlength')).toBe('10000')
  })

  it('blocks step 2 inline for a budget above 9,999,999,999.99 (BUG-124)', () => {
    const budget = openBudget()
    type(budget, '99999999999')
    click(t('common.continue'))
    const message = t('newp_extra.budgetOutOfRange', { max: '9,999,999,999.99' })
    expect(document.getElementById('newp-err-budget')?.textContent).toBe(message)
    expect(budget.getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(budget)
    expect(screen.queryByText(t('newp_extra.skipStep'))).toBeNull()
    expect(projectsApi.create).not.toHaveBeenCalled()
  })

  it('accepts the maximum budget', () => {
    const budget = openBudget()
    type(budget, '9.999.999.999')
    click(t('common.continue'))
    expect(screen.getByText(t('newp_extra.skipStep'))).toBeTruthy()
  })
})

const rejectWith = (fieldErrors: Record<string, string>) =>
  vi.mocked(projectsApi.create).mockRejectedValue({
    isAxiosError: true,
    response: { status: 400, data: { success: false, code: 'VALIDATION_ERROR', message: 'Validation failed', data: { fieldErrors } } },
  })

/** The element an input points to with aria-describedby. */
const describedBy = (el: HTMLElement) => document.getElementById(el.getAttribute('aria-describedby') ?? '')

describe('ScreenNewProject accessibility and server field errors (BUG-062)', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    window.scrollTo = vi.fn()
  })
  afterEach(cleanup)

  it('labels every entity input', () => {
    render(
      <MemoryRouter>
        <ScreenNewProject t={t} />
      </MemoryRouter>,
    )
    click(t(`newp_extra.entityTypes.${entity}.l`))
    for (const label of [
      t('newp_extra.entityNameLabel'),
      t('newp_extra.entityPositionLabel'),
      t('newp_extra.entityAddressLabel'),
      t('newp_extra.entityPhoneLabel'),
      t('newp_extra.entityEmailLabel'),
      t('newp_extra.entityTaxLabel'),
      t('newp_extra.entityTimezoneLabel'),
      t('projectErrors.phonePrefix'),
    ]) {
      expect(screen.getByLabelText(label, { exact: false })).toBeTruthy()
    }
    for (const input of document.querySelectorAll('input, textarea, select')) {
      const id = input.getAttribute('id')
      const named = input.getAttribute('aria-label') || (id && document.querySelector(`label[for="${id}"]`))
      expect(named, `unlabelled ${input.outerHTML}`).toBeTruthy()
    }
  })

  it('labels the project step inputs', () => {
    fillEntity('')
    expect(screen.getByLabelText(t('newp.name_l'), { exact: false }).tagName).toBe('INPUT')
    expect(screen.getByLabelText(t('newp_extra.describeLabel'), { exact: false }).tagName).toBe('TEXTAREA')
    expect(screen.getByRole('group', { name: (n) => n.includes(t('newp_extra.timelineLabel')) })).toBeTruthy()
    expect(screen.getByRole('group', { name: (n) => n.includes(t('newp_extra.productTypeLabel')) })).toBeTruthy()
  })

  it('shows a localized server error at the field, linked via aria, and clears it on edit', async () => {
    rejectWith({ description: 'is required' })
    fillEntity('')
    submitRest()
    // Back on the project step, where the description is.
    const desc = await screen.findByLabelText(t('newp_extra.describeLabel'), { exact: false })
    expect(desc.getAttribute('aria-invalid')).toBe('true')
    expect(describedBy(desc)?.textContent).toBe(t('projectErrors.field.description'))
    expect(screen.getByRole('alert').textContent).toBe(t('projectErrors.summary'))
    expect(screen.queryByText(/is required/)).toBeNull()
    expect(screen.queryByText(/description:/)).toBeNull()

    type(desc, 'A better shop')
    expect(desc.getAttribute('aria-invalid')).toBeNull()
    expect(screen.queryByText(t('projectErrors.field.description'))).toBeNull()
  })

  it('shows the error in Vietnamese with the vi dictionary', async () => {
    const vi_ = makeT('vi')
    rejectWith({ name: 'must be at most 255 characters' })
    render(
      <MemoryRouter>
        <ScreenNewProject t={vi_} />
      </MemoryRouter>,
    )
    click(vi_(`newp_extra.entityTypes.${entity}.l`))
    type(screen.getByPlaceholderText(vi_(`newp_extra.entityTypes.${entity}.namePh`)), 'Acme')
    type(screen.getByPlaceholderText('vd. 123 Nguyễn Huệ, Q1, TP.HCM'), '1 Main St')
    type(screen.getByPlaceholderText('901 234 567'), '901234567')
    click(vi_('common.continue'))
    type(screen.getByPlaceholderText('vd. Website bán hàng Orivo Studio'), 'Shop')
    type(screen.getByPlaceholderText(vi_('newp_extra.descPh')), 'A shop')
    click(vi_('newp_extra.timelines.URGENT.l'))
    click(vi_('newp.types.website.l'))
    click(vi_('common.continue'))
    click(vi_('newp_extra.skipStep'))
    click(vi_('newp_extra.contracts.FIXED_PRICE.l'))
    click(vi_('newp_extra.placeOrder'))
    const name = await screen.findByLabelText(vi_('newp.name_l'), { exact: false })
    expect(describedBy(name)?.textContent).toBe(vi_('projectErrors.field.name'))
    expect(screen.queryByText(/must be at most/)).toBeNull()
  })

  it('opens the details section and links a features error to its input', async () => {
    rejectWith({ 'features[2]': 'must not be blank' })
    fillEntity('')
    submitRest()
    const input = await screen.findByLabelText(t('newp_extra.featuresNeeded'), { exact: false })
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(describedBy(input)?.textContent).toBe(t('projectErrors.field.features'))
  })

  it('returns to the project step for a budget error', async () => {
    rejectWith({ budget: 'must be at most 2 decimals' })
    fillEntity('')
    submitRest()
    const budget = await screen.findByRole('textbox', { name: t('newp_extra.budgetLabel') })
    expect(describedBy(budget)?.textContent).toBe(t('projectErrors.field.budget'))
  })
})

describe('ScreenNewProject field errors (TC-US10-018, email a@b)', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    window.scrollTo = vi.fn()
  })
  afterEach(cleanup)

  it('shows the error under a blank project name', () => {
    fillEntity('')
    type(screen.getByPlaceholderText('vd. Website bán hàng Orivo Studio'), '   ')
    click(t('common.continue'))
    expect(document.getElementById('newp-err-name')?.textContent).toBe(t('projectErrors.field.name'))
  })

  it('rejects an entity email without a dot in the domain', () => {
    render(
      <MemoryRouter>
        <ScreenNewProject t={t} />
      </MemoryRouter>,
    )
    click(t(`newp_extra.entityTypes.${entity}.l`))
    type(screen.getByPlaceholderText(t(`newp_extra.entityTypes.${entity}.namePh`)), 'Acme')
    type(screen.getByPlaceholderText('901 234 567'), '901234567')
    type(screen.getByPlaceholderText('vd. lien@congty.com'), 'a@b')
    click(t('common.continue'))
    expect(document.getElementById('newp-err-entityEmail')?.textContent).toBe(
      t('projectErrors.field.entityEmail'),
    )
    expect(screen.queryByPlaceholderText('vd. Website bán hàng Orivo Studio')).toBeNull()
  })

  it('shows a 4-step stepper and keeps data when going back', () => {
    render(
      <MemoryRouter>
        <ScreenNewProject t={t} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('list', { name: t('newProject.stepperLabel') }).querySelectorAll('li')).toHaveLength(4)
    click(t(`newp_extra.entityTypes.${entity}.l`))
    type(screen.getByPlaceholderText(t(`newp_extra.entityTypes.${entity}.namePh`)), 'Acme')
    type(screen.getByPlaceholderText('vd. 123 Nguyễn Huệ, Q1, TP.HCM'), '1 Main St')
    type(screen.getByPlaceholderText('901 234 567'), '901234567')
    click(t('common.continue'))
    fireEvent.click(screen.getByRole('button', { name: t('common.back') }))
    expect((screen.getByPlaceholderText(t(`newp_extra.entityTypes.${entity}.namePh`)) as HTMLInputElement).value).toBe('Acme')
  })

  it('asks to confirm Cancel when data was entered', () => {
    render(
      <MemoryRouter>
        <ScreenNewProject t={t} />
      </MemoryRouter>,
    )
    click(t('common.cancel'))
    expect(screen.queryByRole('dialog')).toBeNull()
    click(t(`newp_extra.entityTypes.${entity}.l`))
    click(t('common.cancel'))
    expect(screen.getByRole('dialog')).toBeTruthy()
    click(t('newProject.stay'))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  const toCollaboration = () => {
    fillEntity('')
    type(screen.getByPlaceholderText('vd. Website bán hàng Orivo Studio'), 'Shop')
    type(screen.getByPlaceholderText(t('newp_extra.descPh')), 'A shop')
    click(t('newp_extra.timelines.URGENT.l'))
    click(t('newp.types.website.l'))
    click(t('common.continue'))
    click(t('newp_extra.skipStep'))
  }

  it('offers Fixed Price (preselected) and continuous development (US-137)', () => {
    vi.mocked(projectsApi.create).mockResolvedValue({ success: false, message: 'no', data: null })
    toCollaboration()
    const card = (key: string) =>
      screen.getByRole('button', { name: (n) => n.includes(t(`newp_extra.contracts.${key}.l`)) })
    expect(card('FIXED_PRICE').getAttribute('aria-pressed')).toBe('true')
    expect(screen.queryByText(t('newp_extra.contracts.RETAINER.l'))).toBeNull()
    expect(screen.getByText(t('continuous.modelHint'))).toBeTruthy()
    click(t('newp_extra.placeOrder'))
    expect(sent().contractType).toBe('FIXED_PRICE')
  })

  it('sends CONTINUOUS and drops the deposit sentence (US-137)', () => {
    vi.mocked(projectsApi.create).mockResolvedValue({ success: false, message: 'no', data: null })
    toCollaboration()
    click(t('newp_extra.contracts.CONTINUOUS.l'))
    expect(document.body.textContent).toContain(t('continuous.terms'))
    expect(document.body.textContent).not.toContain(t('newp_extra.termsDeposit'))
    click(t('newp_extra.placeOrder'))
    expect(sent().contractType).toBe('CONTINUOUS')
  })
})

describe('ScreenNewProject focus and aria-invalid on failed validation (BUG-125)', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    window.scrollTo = vi.fn()
  })
  afterEach(cleanup)

  function renderWizard() {
    render(
      <MemoryRouter>
        <ScreenNewProject t={t} />
      </MemoryRouter>,
    )
  }

  it('step 1 focuses the first invalid field and marks the empty name and address', () => {
    renderWizard()
    click(t(`newp_extra.entityTypes.${entity}.l`))
    click(t('common.continue'))
    const name = screen.getByPlaceholderText(t(`newp_extra.entityTypes.${entity}.namePh`))
    const address = screen.getByPlaceholderText('vd. 123 Nguyễn Huệ, Q1, TP.HCM')
    expect(document.activeElement).toBe(name)
    expect(name.getAttribute('aria-invalid')).toBe('true')
    expect(address.getAttribute('aria-invalid')).toBe('true')
  })

  it('step 2 focuses the name and also marks a whitespace-only description', () => {
    fillEntity('')
    const name = screen.getByPlaceholderText('vd. Website bán hàng Orivo Studio')
    const desc = screen.getByPlaceholderText(t('newp_extra.descPh'))
    type(desc, '   ')
    click(t('common.continue'))
    expect(document.activeElement).toBe(name)
    expect(name.getAttribute('aria-invalid')).toBe('true')
    expect(desc.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById('newp-err-description')).toBeTruthy()
  })

  it('step 2 focuses the first option of the timeline group when only that is missing', () => {
    fillEntity('')
    type(screen.getByPlaceholderText('vd. Website bán hàng Orivo Studio'), 'Shop')
    type(screen.getByPlaceholderText(t('newp_extra.descPh')), 'A shop')
    click(t('newp.types.website.l'))
    click(t('common.continue'))
    expect(document.activeElement).toBe(
      document.querySelector('[aria-labelledby="newp-label-timeline"] button'),
    )
  })
})

describe('ScreenNewProject entity type rules', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn()
  })
  afterEach(cleanup)

  it('hides the position for an individual and does not require phone or address', () => {
    render(
      <MemoryRouter>
        <ScreenNewProject t={t} />
      </MemoryRouter>,
    )
    click(t('newp_extra.entityTypes.individual.l'))
    expect(screen.queryByLabelText(t('newp_extra.entityPositionLabel'), { exact: false })).toBeNull()
    type(screen.getByPlaceholderText(t('newp_extra.entityTypes.individual.namePh')), 'Acme')
    click(t('common.continue'))
    expect(screen.queryByPlaceholderText('vd. Website bán hàng Orivo Studio')).not.toBeNull()
  })

  it('requires the address and shows no phone error when the phone is empty for a business', () => {
    render(
      <MemoryRouter>
        <ScreenNewProject t={t} />
      </MemoryRouter>,
    )
    click(t(`newp_extra.entityTypes.${entity}.l`))
    type(screen.getByPlaceholderText(t(`newp_extra.entityTypes.${entity}.namePh`)), 'Acme')
    click(t('common.continue'))
    expect(screen.getByPlaceholderText('vd. 123 Nguyễn Huệ, Q1, TP.HCM').getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByPlaceholderText('901 234 567').getAttribute('aria-invalid')).not.toBe('true')
  })
})

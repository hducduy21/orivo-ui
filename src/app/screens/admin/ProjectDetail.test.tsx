import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { adminApi } from '../../../api/admin'
import { projectsApi } from '../../../api/projects'
import type { ProjectDetailResponse } from '../../../api/types'
import { CONTRACT_LOCKED_MESSAGE } from '../../../data/contractLock'
import { makeT } from '../../../data/i18n'
import { formatMoney } from '../../../data/money'
import { ScreenAdminProjectDetail } from './ProjectDetail'

vi.mock('../../../api/changeRequests', () => ({
  changeRequestsApi: { list: vi.fn(async () => ({ success: true, message: '', data: [] })) },
}))
vi.mock('../../../api/admin', () => ({
  adminApi: {
    updateProject: vi.fn(),
    setPrice: vi.fn(),
    setPointRate: vi.fn(),
    assignLead: vi.fn(),
    invoices: vi.fn(async () => ({ success: true, message: '', data: [] })),
  },
}))
vi.mock('../../../api/progress', () => ({
  progressApi: { get: vi.fn(async () => ({ success: true, message: '', data: null })) },
}))
vi.mock('../../../api/projects', () => ({ projectsApi: { get: vi.fn(), activity: vi.fn() } }))

const t = makeT('en')
const project = {
  id: 'p1',
  name: 'Shop',
  type: 'WEBSITE',
  description: 'd',
  step: 'REQUIREMENT_ANALYSIS',
  status: 'ACTIVE',
  price: null,
  paid: 0,
  createdAt: '2026-01-01T00:00:00Z',
  entityName: 'Acme',
  entityUserPosition: 'Director',
} as ProjectDetailResponse

async function edit(position: string) {
  render(
    <MemoryRouter initialEntries={['/admin/projects/p1']}>
      <Routes>
        <Route path="/admin/projects/:id" element={<ScreenAdminProjectDetail t={t} />} />
      </Routes>
    </MemoryRouter>,
  )
  fireEvent.click(await screen.findByRole('button', { name: t('admin.projectDetail.edit') }))
  const input = screen.getByRole('textbox', { name: t('admin.projectDetail.f_entityUserPosition') })
  fireEvent.change(input, { target: { value: position } })
  fireEvent.click(screen.getByRole('button', { name: t('admin.projectDetail.save') }))
}

describe('ScreenAdminProjectDetail entity position', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(projectsApi.get).mockResolvedValue({ success: true, message: '', data: project })
    vi.mocked(projectsApi.activity).mockResolvedValue({ success: true, message: '', data: [] })
    vi.mocked(adminApi.updateProject).mockResolvedValue({
      success: true,
      message: '',
      data: project,
    })
  })
  afterEach(cleanup)

  it('hides the position for an individual entity', async () => {
    vi.mocked(projectsApi.get).mockResolvedValue({ success: true, message: '', data: { ...project, entityType: 'individual' } as ProjectDetailResponse })
    render(
      <MemoryRouter initialEntries={['/admin/projects/p1']}>
        <Routes>
          <Route path="/admin/projects/:id" element={<ScreenAdminProjectDetail t={t} />} />
        </Routes>
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByRole('button', { name: t('admin.projectDetail.edit') }))
    expect(screen.queryByText(t('admin.projectDetail.f_entityUserPosition'))).toBeNull()
  })

  it('requires an address for a non-individual entity', async () => {
    vi.mocked(projectsApi.get).mockResolvedValue({ success: true, message: '', data: { ...project, entityType: 'company', entityAddress: 'Old' } as ProjectDetailResponse })
    render(
      <MemoryRouter initialEntries={['/admin/projects/p1']}>
        <Routes>
          <Route path="/admin/projects/:id" element={<ScreenAdminProjectDetail t={t} />} />
        </Routes>
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByRole('button', { name: t('admin.projectDetail.edit') }))
    fireEvent.change(screen.getByRole('textbox', { name: /Address/ }), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: t('admin.projectDetail.save') }))
    expect((await screen.findAllByText(t('newp_extra.errorEntityAddress'))).length).toBeGreaterThan(0)
    expect(adminApi.updateProject).not.toHaveBeenCalled()
  })

  it('sends the changed position', async () => {
    await edit('CEO')
    await waitFor(() =>
      expect(adminApi.updateProject).toHaveBeenCalledWith('p1', { entityUserPosition: 'CEO' }),
    )
  })

  it('sends an empty string to clear it', async () => {
    await edit('  ')
    await waitFor(() =>
      expect(adminApi.updateProject).toHaveBeenCalledWith('p1', { entityUserPosition: '' }),
    )
  })

  it('labels the edit inputs', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/projects/p1']}>
        <Routes>
          <Route path="/admin/projects/:id" element={<ScreenAdminProjectDetail t={t} />} />
        </Routes>
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByRole('button', { name: t('admin.projectDetail.edit') }))
    const label = screen.getByText(t('admin.projectDetail.f_entityUserPosition'))
    expect((label as HTMLLabelElement).control).toBe(screen.getByDisplayValue('Director'))
  })

  it.each([
    ['vi', 'chức vụ của bạn'],
    ['en', 'your position'],
  ] as const)('hints the position edit input in %s without saving the hint', async (lang, hint) => {
    const tl = makeT(lang)
    render(
      <MemoryRouter initialEntries={['/admin/projects/p1']}>
        <Routes>
          <Route path="/admin/projects/:id" element={<ScreenAdminProjectDetail t={tl} />} />
        </Routes>
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByRole('button', { name: tl('admin.projectDetail.edit') }))
    const input = screen.getByPlaceholderText<HTMLInputElement>(hint)
    expect(input.value).toBe('Director')
    fireEvent.change(input, { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: tl('admin.projectDetail.save') }))
    await waitFor(() =>
      expect(adminApi.updateProject).toHaveBeenCalledWith('p1', { entityUserPosition: '' }),
    )
  })

  it('does not save 256 characters', async () => {
    await edit('a'.repeat(256))
    expect(screen.getAllByText(t('newp_extra.entityPositionTooLong')).length).toBeGreaterThan(0)
    expect(adminApi.updateProject).not.toHaveBeenCalled()
  })
})

describe('ScreenAdminProjectDetail price', () => {
  afterEach(cleanup)

  async function typePrice(currency: string) {
    vi.resetAllMocks()
    vi.mocked(projectsApi.get).mockResolvedValue({
      success: true,
      message: '',
      data: { ...project, currency, step: 'CONFIRM_PRICE_ESTIMATING' },
    })
    vi.mocked(projectsApi.activity).mockResolvedValue({ success: true, message: '', data: [] })
    render(
      <MemoryRouter initialEntries={['/admin/projects/p1']}>
        <Routes>
          <Route path="/admin/projects/:id" element={<ScreenAdminProjectDetail t={t} />} />
        </Routes>
      </MemoryRouter>,
    )
    const input = await screen.findByRole('textbox', { name: t('admin.projects.setPriceTitle') })
    fireEvent.change(input, { target: { value: '1000,5' } })
    fireEvent.change(screen.getByLabelText(`${t('contractLock.daysInput')} *`), {
      target: { value: '10' },
    })
    return screen.getByRole('button', { name: t('admin.projects.setPrice') }) as HTMLButtonElement
  }

  it('rejects decimals for VND', async () => {
    expect((await typePrice('VND')).disabled).toBe(true)
    expect(screen.getByRole('alert').textContent).toBe(t('money.errorInvalidAmountVnd'))
  })

  it('accepts decimals for USD', async () => {
    expect((await typePrice('USD')).disabled).toBe(false)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('offers no way to change the currency', async () => {
    await typePrice('USD')
    fireEvent.click(screen.getByRole('button', { name: t('admin.projectDetail.edit') }))
    expect(screen.queryByRole('option', { name: 'VND' })).toBeNull()
  })
})

describe('ScreenAdminProjectDetail price', () => {
  afterEach(cleanup)

  async function typePrice(currency: string) {
    vi.resetAllMocks()
    vi.mocked(projectsApi.get).mockResolvedValue({
      success: true,
      message: '',
      data: { ...project, currency, step: 'CONFIRM_PRICE_ESTIMATING' },
    })
    vi.mocked(projectsApi.activity).mockResolvedValue({ success: true, message: '', data: [] })
    render(
      <MemoryRouter initialEntries={['/admin/projects/p1']}>
        <Routes>
          <Route path="/admin/projects/:id" element={<ScreenAdminProjectDetail t={t} />} />
        </Routes>
      </MemoryRouter>,
    )
    const input = await screen.findByRole('textbox', { name: t('admin.projects.setPriceTitle') })
    fireEvent.change(input, { target: { value: '1000,5' } })
    fireEvent.change(screen.getByLabelText(`${t('contractLock.daysInput')} *`), {
      target: { value: '10' },
    })
    return screen.getByRole('button', { name: t('admin.projects.setPrice') }) as HTMLButtonElement
  }

  it('rejects decimals for VND', async () => {
    expect((await typePrice('VND')).disabled).toBe(true)
    expect(screen.getByRole('alert').textContent).toBe(t('money.errorInvalidAmountVnd'))
  })

  it('accepts decimals for USD', async () => {
    expect((await typePrice('USD')).disabled).toBe(false)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('offers no way to change the currency', async () => {
    await typePrice('USD')
    fireEvent.click(screen.getByRole('button', { name: t('admin.projectDetail.edit') }))
    expect(screen.queryByRole('option', { name: 'VND' })).toBeNull()
  })
})

describe('ScreenAdminProjectDetail development days and contract lock', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(projectsApi.activity).mockResolvedValue({ success: true, message: '', data: [] })
    vi.mocked(adminApi.updateProject).mockResolvedValue({ success: true, message: '', data: project })
    vi.mocked(adminApi.setPrice).mockResolvedValue({ success: true, message: '', data: project })
  })
  afterEach(cleanup)

  function open(data: Partial<ProjectDetailResponse>) {
    vi.mocked(projectsApi.get).mockResolvedValue({
      success: true,
      message: '',
      data: { ...project, currency: 'VND', ...data },
    })
    render(
      <MemoryRouter initialEntries={['/admin/projects/p1?tab=info']}>
        <Routes>
          <Route path="/admin/projects/:id" element={<ScreenAdminProjectDetail t={t} />} />
        </Routes>
      </MemoryRouter>,
    )
  }
  const estimating = { step: 'CONFIRM_PRICE_ESTIMATING' } as const
  const daysInput = () =>
    screen.findByLabelText<HTMLInputElement>(`${t('contractLock.daysInput')} *`)
  const typePrice = () =>
    fireEvent.change(screen.getByRole('textbox', { name: t('admin.projects.setPriceTitle') }), {
      target: { value: '1000' },
    })

  it.each(['', '0', '-1', '5.5', '3651'])('blocks sending days "%s"', async (value) => {
    open(estimating)
    const input = await daysInput()
    typePrice()
    fireEvent.change(input, { target: { value } })
    const button = screen.getByRole<HTMLButtonElement>('button', {
      name: t('admin.projects.setPrice'),
    })
    expect(button.disabled).toBe(true)
  })

  it('prefills the days on re-estimate and sends them with the price', async () => {
    open({ step: 'CONFIRM_PRICE_RE_ESTIMATE', price: 500, developmentDays: 30 })
    expect((await daysInput()).value).toBe('30')
    expect(screen.getByTestId('development-days').textContent).toBe('30')
    typePrice()
    fireEvent.click(screen.getByRole('button', { name: t('admin.projectDetail.updatePrice') }))
    await waitFor(() => expect(adminApi.setPrice).toHaveBeenCalledWith('p1', 1000, 30))
  })

  it('renders contract fields read-only and never sends them when locked', async () => {
    open({ step: 'BUILD', price: 500, contractDataLocked: true, developmentDays: null })
    fireEvent.click(await screen.findByRole('button', { name: t('admin.projectDetail.edit') }))
    expect(
      screen.queryByRole('textbox', { name: t('admin.projectDetail.f_entityUserPosition') }),
    ).toBeNull()
    expect(screen.queryByDisplayValue('Shop')).toBeNull()
    expect(screen.queryByDisplayValue('Acme')).toBeNull()
    expect(screen.queryByLabelText(`${t('contractLock.daysInput')} *`)).toBeNull()
    expect(screen.queryByRole('button', { name: new RegExp(`^${t('specs.edit')}:`) })).toBeNull()
    expect(screen.getByTestId('development-days').textContent).toBe('—')
    const url = document.querySelector<HTMLInputElement>('input[type="date"]')!
    fireEvent.change(url, { target: { value: '2027-01-02' } })
    fireEvent.click(screen.getByRole('button', { name: t('admin.projectDetail.save') }))
    await waitFor(() => expect(adminApi.updateProject).toHaveBeenCalledTimes(1))
    expect(vi.mocked(adminApi.updateProject).mock.calls[0][1]).toEqual({ dueDate: '2027-01-02' })
  })

  it('maps CONTRACT_DATA_LOCKED and reloads the project', async () => {
    vi.mocked(adminApi.updateProject).mockRejectedValue({
      isAxiosError: true,
      response: { status: 400, data: { message: CONTRACT_LOCKED_MESSAGE } },
    })
    open({})
    fireEvent.click(await screen.findByRole('button', { name: t('admin.projectDetail.edit') }))
    fireEvent.change(screen.getByDisplayValue('Shop'), { target: { value: 'New' } })
    fireEvent.click(screen.getByRole('button', { name: t('admin.projectDetail.save') }))
    expect(await screen.findByText(t('contractLock.errorLocked'))).toBeTruthy()
    // The reload runs in an effect, which can flush after the message is on screen.
    await waitFor(() => expect(projectsApi.get).toHaveBeenCalledTimes(2))
  })
})

describe('ScreenAdminProjectDetail balance with CR deposits (US-30)', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(projectsApi.activity).mockResolvedValue({ success: true, message: '', data: [] })
  })
  afterEach(cleanup)

  it('computes paid and outstanding without crPaid', async () => {
    vi.mocked(projectsApi.get).mockResolvedValue({
      success: true,
      message: '',
      data: {
        ...project,
        currency: 'USD',
        step: 'BUILD',
        price: 1000,
        paid: 700,
        crPaid: 200,
      },
    })
    render(
      <MemoryRouter initialEntries={['/admin/projects/p1?tab=info']}>
        <Routes>
          <Route path="/admin/projects/:id" element={<ScreenAdminProjectDetail t={t} />} />
        </Routes>
      </MemoryRouter>,
    )
    const value = async (key: string) =>
      (await screen.findByText(t(key))).nextElementSibling?.textContent
    expect(await value('admin.projectDetail.f_paid')).toBe(formatMoney(500, 'USD'))
    expect(await value('admin.projectDetail.f_outstanding')).toBe(formatMoney(500, 'USD'))
    expect(await value('cr.paidTotal')).toBe(formatMoney(200, 'USD'))
  })
})

describe('ScreenAdminProjectDetail clearing optional fields', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(projectsApi.activity).mockResolvedValue({ success: true, message: '', data: [] })
    vi.mocked(adminApi.updateProject).mockResolvedValue({ success: true, message: '', data: project })
  })
  afterEach(cleanup)

  const texts = [
    'description', 'entityName', 'entityUserPosition', 'entityPhone', 'entityEmail', 'entityAddress',
    'entityTaxId', 'entityTimezone', 'currentWebsiteUrl', 'styleDescription', 'styleReferenceUrl',
    'expectedUsers',
  ] as const
  const links = ['designLink', 'documentsLink', 'repoLink', 'meetingLink', 'boardLink'] as const

  it('sends "" and never null for every emptied field', async () => {
    const filled = {
      ...project,
      ...Object.fromEntries(texts.map((k) => [k, '123456789'])),
      entityType: 'COMPANY',
      timeline: 'ASAP',
      budget: 500,
      dueDate: '2027-01-02',
      links: Object.fromEntries(links.map((k) => [k, 'https://example.com'])),
    } as unknown as ProjectDetailResponse
    vi.mocked(projectsApi.get).mockResolvedValue({ success: true, message: '', data: filled })
    render(
      <MemoryRouter initialEntries={['/admin/projects/p1']}>
        <Routes>
          <Route path="/admin/projects/:id" element={<ScreenAdminProjectDetail t={t} />} />
        </Routes>
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByRole('button', { name: t('admin.projectDetail.edit') }))
    for (const key of [...texts, ...links, 'entityType', 'timeline', 'budget', 'dueDate']) {
      fireEvent.change(document.getElementById(`field-${key}`)!, { target: { value: '' } })
    }
    fireEvent.click(screen.getByRole('button', { name: t('admin.projectDetail.save') }))
    await waitFor(() => expect(adminApi.updateProject).toHaveBeenCalledTimes(1))
    const cleared = [...texts, 'entityType', 'timeline', 'budget', 'dueDate']
    expect(vi.mocked(adminApi.updateProject).mock.calls[0][1]).toStrictEqual({
      ...Object.fromEntries(cleared.map((k) => [k, ''])),
      links: Object.fromEntries(links.map((k) => [k, ''])),
    })
  })
})

describe('ScreenAdminProjectDetail assign lead errors (BUG-065)', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(projectsApi.get).mockResolvedValue({ success: true, message: '', data: project })
    vi.mocked(projectsApi.activity).mockResolvedValue({ success: true, message: '', data: [] })
  })
  afterEach(cleanup)

  async function assignWith(code: string, message: string) {
    const vi_ = makeT('vi')
    vi.mocked(adminApi.assignLead).mockRejectedValue({
      isAxiosError: true,
      response: { status: 400, data: { success: false, message, code } },
    })
    render(
      <MemoryRouter initialEntries={['/admin/projects/p1']}>
        <Routes>
          <Route path="/admin/projects/:id" element={<ScreenAdminProjectDetail t={vi_} />} />
        </Routes>
      </MemoryRouter>,
    )
    fireEvent.change(await screen.findByPlaceholderText(vi_('admin.projects.assignLeadPlaceholder')), {
      target: { value: 'u1' },
    })
    fireEvent.click(screen.getByRole('button', { name: vi_('admin.projects.assignLead') }))
    await waitFor(() => expect(adminApi.assignLead).toHaveBeenCalledWith('p1', 'u1'))
    return vi_
  }

  it('shows the localized INVALID_LEAD message, not the backend text', async () => {
    const vi_ = await assignWith('INVALID_LEAD', 'The project lead must be an admin')
    expect(await screen.findByText(vi_('leadErrors.code.INVALID_LEAD'))).toBeTruthy()
    expect(screen.queryByText('The project lead must be an admin')).toBeNull()
  })

  it('falls back to the generic localized lead message for unknown codes', async () => {
    const vi_ = await assignWith('INTERNAL_ERROR', 'An unexpected error occurred')
    expect(await screen.findByText(vi_('leadErrors.generic'))).toBeTruthy()
    expect(screen.queryByText('An unexpected error occurred')).toBeNull()
  })
})

describe('ScreenAdminProjectDetail edit form (BUG-034, BUG-035, TC-US10-018)', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(projectsApi.get).mockResolvedValue({
      success: true,
      message: '',
      data: { ...project, contractType: 'FIXED_PRICE', nda: true },
    })
    vi.mocked(projectsApi.activity).mockResolvedValue({ success: true, message: '', data: [] })
  })
  afterEach(cleanup)

  const field = (key: string) =>
    screen.getByLabelText<HTMLInputElement>(new RegExp(`^${t(`admin.projectDetail.f_${key}`)}`))

  async function open() {
    render(
      <MemoryRouter initialEntries={['/admin/projects/p1']}>
        <Routes>
          <Route path="/admin/projects/:id" element={<ScreenAdminProjectDetail t={t} />} />
        </Routes>
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByRole('button', { name: t('admin.projectDetail.edit') }))
  }
  const save = () =>
    fireEvent.click(screen.getByRole('button', { name: t('admin.projectDetail.save') }))

  it('offers no empty option for a stored contract type or NDA', async () => {
    await open()
    for (const key of ['contractType', 'nda']) {
      const values = Array.from(field(key).querySelectorAll('option'), (o) => o.value)
      expect(values).not.toContain('')
    }
  })

  it('offers only fields the API can save', async () => {
    await open()
    for (const key of ['domain', 'market', 'complexity', 'targetLaunch', 'audience', 'inspirationUrl', 'targetCountries']) {
      expect(document.getElementById(`field-${key}`)).toBeNull()
    }
  })

  it.each([
    ['name', '   ', 'projectErrors.field.name'],
    ['entityEmail', 'a@b', 'projectErrors.field.entityEmail'],
  ])('shows an error under %s and does not save', async (key, value, message) => {
    await open()
    fireEvent.change(field(key), { target: { value } })
    save()
    expect(document.getElementById(`field-${key}-error`)?.textContent).toBe(t(message))
    expect(field(key).getAttribute('aria-invalid')).toBe('true')
    expect(adminApi.updateProject).not.toHaveBeenCalled()
  })
})

describe('ScreenAdminProjectDetail tabs (US-60)', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(projectsApi.get).mockResolvedValue({ success: true, message: '', data: project })
    vi.mocked(projectsApi.activity).mockResolvedValue({ success: true, message: '', data: [] })
  })
  afterEach(cleanup)

  it('keeps unsaved edits while another tab is open', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/projects/p1']}>
        <Routes>
          <Route path="/admin/projects/:id" element={<ScreenAdminProjectDetail t={t} />} />
        </Routes>
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByRole('button', { name: t('admin.projectDetail.edit') }))
    fireEvent.change(screen.getByDisplayValue('Shop'), { target: { value: 'Draft name' } })
    fireEvent.click(screen.getByRole('tab', { name: t('projectTabs.progress') }))
    expect(await screen.findByText(t('progressUpload.empty'))).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: t('projectTabs.info') }))
    expect(screen.getByDisplayValue('Draft name')).toBeTruthy()
  })
})

describe('ScreenAdminProjectDetail continuous development (US-137)', () => {
  const continuous = {
    ...project,
    contractType: 'CONTINUOUS',
    currency: 'VND',
    step: 'CONFIRM_PRICE_ESTIMATING',
    defaultPointRate: 52000,
  } as ProjectDetailResponse
  const renderScreen = () =>
    render(
      <MemoryRouter initialEntries={['/admin/projects/p1']}>
        <Routes>
          <Route path="/admin/projects/:id" element={<ScreenAdminProjectDetail t={t} />} />
        </Routes>
      </MemoryRouter>,
    )

  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(projectsApi.get).mockResolvedValue({ success: true, message: '', data: continuous })
    vi.mocked(projectsApi.activity).mockResolvedValue({ success: true, message: '', data: [] })
    vi.mocked(adminApi.invoices).mockResolvedValue({ success: true, message: '', data: [] })
    vi.mocked(adminApi.setPointRate).mockResolvedValue({ success: true, message: '', data: continuous })
  })
  afterEach(cleanup)

  it('sends the prefilled rate, with no price or development time inputs', async () => {
    renderScreen()
    const input = await screen.findByLabelText<HTMLInputElement>(`${t('continuous.admin.inputLabel')} *`)
    expect(input.value).toBe('52.000')
    expect(screen.queryByLabelText(`${t('contractLock.daysInput')} *`)).toBeNull()
    expect(screen.queryByTestId('development-days')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: t('continuous.admin.send') }))
    await waitFor(() => expect(adminApi.setPointRate).toHaveBeenCalledWith('p1', 52000))
  })

  it('blocks a rate of 0 and a VND fraction', async () => {
    renderScreen()
    const input = await screen.findByLabelText(`${t('continuous.admin.inputLabel')} *`)
    const send = screen.getByRole<HTMLButtonElement>('button', { name: t('continuous.admin.send') })
    fireEvent.change(input, { target: { value: '0' } })
    expect(send.disabled).toBe(true)
    fireEvent.change(input, { target: { value: '100.5' } })
    expect(send.disabled).toBe(true)
  })

  it('does not offer the model for editing after requirement analysis', async () => {
    renderScreen()
    fireEvent.click(await screen.findByRole('button', { name: t('admin.projectDetail.edit') }))
    expect(document.getElementById('field-contractType')).toBeNull()
  })

  it('offers Fixed Price and continuous at requirement analysis', async () => {
    vi.mocked(projectsApi.get).mockResolvedValue({
      success: true,
      message: '',
      data: { ...continuous, step: 'REQUIREMENT_ANALYSIS' },
    })
    renderScreen()
    fireEvent.click(await screen.findByRole('button', { name: t('admin.projectDetail.edit') }))
    const select = document.getElementById('field-contractType') as HTMLSelectElement
    expect([...select.options].map((o) => o.value)).toEqual(['FIXED_PRICE', 'CONTINUOUS'])
  })
})

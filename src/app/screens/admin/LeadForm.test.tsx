import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { adminLeadsApi } from '../../../api/leads'
import { makeT } from '../../../data/i18n'
import { ScreenAdminLeadNew } from './LeadNew'

const t = makeT('en')
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function open() {
  render(
    <MemoryRouter initialEntries={['/admin/leads/new']}>
      <Routes>
        <Route path="/admin/leads/new" element={<ScreenAdminLeadNew t={t} />} />
        <Route path="/admin/leads/:id" element={<p>detail page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}
const field = (id: string) => document.getElementById(`lead-${id}`) as HTMLInputElement
const type = (id: string, value: string) => fireEvent.change(field(id), { target: { value } })
const save = () => fireEvent.click(screen.getByRole('button', { name: t('leads.save') }))

function fill() {
  type('contactEmail', 'a@b.vn')
  type('name', 'Shop')
  type('type', 'WEBSITE')
}

describe('create lead', () => {
  it('requires name, type and a contact, and sends nothing', () => {
    const create = vi.spyOn(adminLeadsApi, 'create')
    open()
    save()
    for (const key of ['name', 'type', 'emailOrPhone']) {
      expect(screen.getByText(t(`leads.errors.${key}`))).toBeTruthy()
    }
    expect(field('name').getAttribute('aria-invalid')).toBe('true')
    expect(create).not.toHaveBeenCalled()
  })

  it('shows server errors on the fields, incl. nested spec keys, and keeps the input', async () => {
    const error = new AxiosError('bad', 'ERR', {} as InternalAxiosRequestConfig, null, {
      status: 400,
      statusText: '',
      headers: {},
      config: {} as InternalAxiosRequestConfig,
      data: {
        data: { fieldErrors: { contactPhone: 'bad', 'featureSpecs[0].name': 'too long' } },
      },
    })
    vi.spyOn(adminLeadsApi, 'create').mockRejectedValue(error)
    open()
    fill()
    fireEvent.click(screen.getByRole('button', { name: `+ ${t('specs.featureSpecs.add')}` }))
    type('featureSpecs[0].name', 'Login')
    save()
    await waitFor(() => screen.getByText(t('leads.errors.phone')))
    expect(field('featureSpecs[0].name').getAttribute('aria-invalid')).toBe('true')
    expect(field('name').value).toBe('Shop')
  })

  it('sends the normalized request and opens the detail', async () => {
    const create = vi
      .spyOn(adminLeadsApi, 'create')
      .mockResolvedValue({ success: true, message: '', data: { id: 'l1' } as never })
    open()
    fill()
    type('budget', '5000000')
    save()
    await waitFor(() => screen.getByText('detail page'))
    expect(create.mock.calls[0][0]).toMatchObject({
      name: 'Shop',
      type: 'WEBSITE',
      contactEmail: 'a@b.vn',
      contactPhone: null,
      budget: 5000000,
      budgetCurrency: 'VND',
      features: [],
      featureSpecs: [],
    })
  })
})

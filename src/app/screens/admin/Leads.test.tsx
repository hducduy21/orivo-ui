import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { adminLeadsApi } from '../../../api/leads'
import type { ProjectLeadSummary } from '../../../api/types'
import { makeT } from '../../../data/i18n'
import { ScreenAdminLeads } from './Leads'

const t = makeT('en')
const lead: ProjectLeadSummary = {
  id: 'l1',
  name: null,
  type: 'WEBSITE',
  contactEmail: 'a@b.vn',
  source: 'WEBSITE',
  status: 'NEW',
  linkState: 'NONE',
  createdAt: '2026-12-22T00:00:00',
}
const page = (items: ProjectLeadSummary[], totalPages = 1) => ({
  success: true,
  message: '',
  data: { items, page: 0, size: 20, totalElements: items.length, totalPages },
})

let list: MockInstance<typeof adminLeadsApi.list>
beforeEach(() => {
  list = vi.spyOn(adminLeadsApi, 'list').mockResolvedValue(page([lead], 3))
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const open = (url = '/admin/leads') =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <ScreenAdminLeads t={t} />
    </MemoryRouter>,
  )

describe('lead list', () => {
  it('builds the query from the URL and shows the type for an unnamed lead', async () => {
    open('/admin/leads?status=NEW&source=WEBSITE&q=abc&page=2')
    await waitFor(() => screen.getByRole('link', { name: /Unnamed \(/ }))
    expect(list).toHaveBeenLastCalledWith({
      status: 'NEW',
      source: 'WEBSITE',
      q: 'abc',
      page: 1,
      size: 20,
    })
  })

  it('debounces the search and resets the page; filters apply at once', async () => {
    open('/admin/leads?page=2')
    await waitFor(() => screen.getByText('a@b.vn'))
    fireEvent.change(screen.getByLabelText(t('leads.search')), { target: { value: ' shop ' } })
    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'shop', page: 0 })),
    )
    fireEvent.change(screen.getByLabelText(t('leads.filterStatus')), {
      target: { value: 'DRAFT' },
    })
    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'DRAFT' })),
    )
  })

  it('tells an empty list from no match', async () => {
    list.mockResolvedValue(page([]))
    open()
    await waitFor(() => screen.getByText(t('leads.empty')))
    cleanup()
    open('/admin/leads?q=x')
    await waitFor(() => screen.getByText(t('leads.noMatch')))
  })

  it('offers a retry after an error', async () => {
    list.mockRejectedValueOnce(new Error('x'))
    open()
    fireEvent.click(await screen.findByRole('button', { name: t('common.retry') }))
    await waitFor(() => screen.getByText('a@b.vn'))
  })
})

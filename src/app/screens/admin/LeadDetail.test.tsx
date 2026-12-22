import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { adminLeadsApi } from '../../../api/leads'
import type { ProjectLeadDetail } from '../../../api/types'
import { makeT } from '../../../data/i18n'
import { leadDetail } from '../../../test/leadFixture'
import { axiosError } from '../../../test/axiosError'
import { ScreenAdminLeadDetail } from './LeadDetail'

const t = makeT('en')
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const ok = (data: ProjectLeadDetail) => ({ success: true, message: '', data })
function open(...leads: ProjectLeadDetail[]) {
  const get = vi.spyOn(adminLeadsApi, 'get')
  for (const lead of leads) get.mockResolvedValueOnce(ok(lead))
  render(
    <MemoryRouter initialEntries={['/admin/leads/l1']}>
      <Routes>
        <Route path="/admin/leads/:id" element={<ScreenAdminLeadDetail t={t} />} />
      </Routes>
    </MemoryRouter>,
  )
  return get
}
const button = (name: string) => screen.queryByRole('button', { name })
const edit = async () =>
  fireEvent.click(await screen.findByRole('button', { name: t('leads.edit') }))

describe('lead detail', () => {
  it('shows not found for an unknown id', async () => {
    vi.spyOn(adminLeadsApi, 'get').mockRejectedValue(axiosError(404))
    render(
      <MemoryRouter>
        <ScreenAdminLeadDetail t={t} />
      </MemoryRouter>,
    )
    await screen.findByText(t('leads.notFound'))
  })

  it('is read only when claimed and links to the project', async () => {
    open(
      leadDetail({ status: 'CLAIMED', projectId: 'p1', projectCode: 'ORV-1', claimedByName: 'An' }),
    )
    const link = await screen.findByRole('link', {
      name: t('leads.openProject', { code: 'ORV-1' }),
    })
    expect(link.getAttribute('href')).toBe('/admin/projects/p1')
    expect(button(t('leads.edit'))).toBeNull()
    expect(button(t('leads.cancelLead'))).toBeNull()
  })

  it('is read only with a notice when cancelled', async () => {
    open(leadDetail({ status: 'CANCELLED' }))
    await screen.findByText(t('leads.cancelledNotice'))
    expect(button(t('leads.edit'))).toBeNull()
  })

  it('cancels only after confirmation', async () => {
    const cancel = vi
      .spyOn(adminLeadsApi, 'cancel')
      .mockResolvedValue(ok(leadDetail({ status: 'CANCELLED' })))
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true)
    open(leadDetail())
    fireEvent.click(await screen.findByRole('button', { name: t('leads.cancelLead') }))
    expect(cancel).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: t('leads.cancelLead') }))
    await screen.findByText(t('leads.cancelledNotice'))
    expect(confirm).toHaveBeenCalledTimes(2)
  })

  it('requires a name before a website lead can be saved', async () => {
    const update = vi.spyOn(adminLeadsApi, 'update')
    open(leadDetail({ source: 'WEBSITE', status: 'NEW', name: null }))
    await edit()
    fireEvent.click(screen.getByRole('button', { name: t('leads.saveChanges') }))
    expect(screen.getByText(t('leads.errors.name'))).toBeTruthy()
    expect(update).not.toHaveBeenCalled()
  })

  it('reloads read only when saving answers 409', async () => {
    vi.spyOn(adminLeadsApi, 'update').mockRejectedValue(axiosError(409))
    const get = open(leadDetail(), leadDetail({ status: 'CANCELLED' }))
    await edit()
    fireEvent.click(screen.getByRole('button', { name: t('leads.saveChanges') }))
    await screen.findByText(t('leads.closedChanged'))
    await screen.findByText(t('leads.cancelledNotice'))
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2))
    expect(button(t('leads.saveChanges'))).toBeNull()
  })
})

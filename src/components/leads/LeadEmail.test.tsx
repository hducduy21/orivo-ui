import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { adminLeadsApi } from '../../api/leads'
import type { ProjectLeadDetail } from '../../api/types'
import { makeT } from '../../data/i18n'
import { axiosError } from '../../test/axiosError'
import { leadDetail } from '../../test/leadFixture'
import { LeadEmail } from './LeadEmail'

const t = makeT('en')
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const onChanged = vi.fn()
const open = (over: Partial<ProjectLeadDetail> = {}) =>
  render(<LeadEmail lead={leadDetail(over)} t={t} onChanged={onChanged} onConflict={() => false} />)
const sendButton = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: t('leads.email.send') })
const confirm = () => {
  fireEvent.click(sendButton())
  fireEvent.click(screen.getByRole('button', { name: t('leads.email.confirm') }))
}

describe('send lead email', () => {
  it.each([
    [{ contactEmail: null }, t('leads.email.needEmail')],
    [{ description: '' }, t('leads.email.needFields', { fields: t('leads.field.description') })],
  ])('is disabled with a reason for %o', (over, reason) => {
    open(over)
    expect(sendButton().disabled).toBe(true)
    expect(screen.getByText(reason)).toBeTruthy()
  })

  it('shows the recipient, sends in Vietnamese by default and updates the lead', async () => {
    const data = leadDetail({ lastEmailStatus: 'PENDING' })
    const send = vi
      .spyOn(adminLeadsApi, 'sendEmail')
      .mockResolvedValue({ success: true, message: '', data })
    open()
    fireEvent.click(sendButton())
    screen.getByText(t('leads.email.to', { email: 'a@b.vn' }))
    fireEvent.click(screen.getByRole('button', { name: t('leads.email.confirm') }))
    await waitFor(() => expect(onChanged).toHaveBeenCalledWith(data))
    expect(send).toHaveBeenCalledWith('l1', 'vi')
  })

  it('shows the last send time and status', () => {
    open({ lastEmailStatus: 'SENT', lastEmailedAt: '2026-12-22T08:00:00' })
    expect(screen.getByText(/Last email: Sent \(/)).toBeTruthy()
  })

  it.each([
    [429, undefined, t('leads.email.throttled', { n: 42 })],
    [409, { code: 'MAIL_NOT_AVAILABLE' }, t('leads.email.notAvailable')],
    [500, undefined, t('leads.email.failed')],
  ])('explains a %i', async (status, body, message) => {
    vi.spyOn(adminLeadsApi, 'sendEmail').mockRejectedValue(
      axiosError(status, body, { 'retry-after': '42' }),
    )
    open()
    confirm()
    await screen.findByText(message)
  })
})

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { adminLeadsApi } from '../../api/leads'
import type { ProjectLeadLinkState } from '../../api/types'
import { makeT } from '../../data/i18n'
import { axiosError } from '../../test/axiosError'
import { leadDetail } from '../../test/leadFixture'
import { LeadSharePanel } from './LeadSharePanel'

const t = makeT('en')
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const props = { t, onChanged: vi.fn(), onConflict: () => false, onFix: vi.fn() }
const URL = 'https://x.vn/project-invite#tok'
const open = (state: ProjectLeadLinkState) =>
  render(
    <LeadSharePanel
      {...props}
      lead={leadDetail({ link: { state, url: URL, expiresAt: '2027-01-21T00:00:00' } })}
    />,
  )
const button = (key: string) => screen.queryByRole('button', { name: t(`leads.share.${key}`) })

describe('share panel', () => {
  it.each([
    ['NONE', ['create']],
    ['REVOKED', ['create']],
    ['ACTIVE', ['copy', 'renew', 'regenerate', 'revoke']],
    ['EXPIRED', ['copy', 'renew', 'regenerate', 'revoke']],
  ] as const)('offers the actions of state %s', (state, actions) => {
    open(state)
    for (const key of ['create', 'copy', 'renew', 'regenerate', 'revoke']) {
      expect(!!button(key)).toBe((actions as readonly string[]).includes(key))
    }
  })

  it('lists missing fields, each leading to the form', async () => {
    vi.spyOn(adminLeadsApi, 'createLink').mockRejectedValue(
      axiosError(400, {
        code: 'PROJECT_LEAD_INCOMPLETE',
        data: { fieldErrors: { name: 'required', description: 'required' } },
      }),
    )
    open('NONE')
    fireEvent.click(button('create')!)
    fireEvent.click(await screen.findByRole('button', { name: t('leads.field.description') }))
    expect(props.onFix).toHaveBeenCalledWith('description')
    expect(screen.getByRole('button', { name: t('leads.field.name') })).toBeTruthy()
  })

  it('revokes only after confirmation', async () => {
    const revoke = vi
      .spyOn(adminLeadsApi, 'revokeLink')
      .mockResolvedValue({ success: true, message: '', data: leadDetail() })
    open('ACTIVE')
    fireEvent.click(button('revoke')!)
    expect(screen.getByRole('dialog').textContent).toContain(t('leads.share.revokeText'))
    expect(revoke).not.toHaveBeenCalled()
    fireEvent.click(button('confirm')!)
    await waitFor(() => expect(props.onChanged).toHaveBeenCalled())
    expect(revoke).toHaveBeenCalledWith('l1')
  })

  it('copies the URL, or selects it when the clipboard fails', async () => {
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValue(new Error('no'))
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    open('ACTIVE')
    fireEvent.click(button('copy')!)
    await screen.findByText(t('leads.share.copied'))
    expect(writeText).toHaveBeenCalledWith(URL)
    fireEvent.click(button('copy')!)
    await screen.findByText(t('leads.share.copyFailed'))
  })
})

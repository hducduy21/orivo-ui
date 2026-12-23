import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { adminApi } from '../../api/admin'
import type { ProjectDetailResponse, ProjectStatus } from '../../api/types'
import { makeT } from '../../data/i18n'
import { axiosError } from '../../test/axiosError'
import { AdminCancelAction } from './AdminCancelAction'

vi.mock('../../api/admin', () => ({ adminApi: { cancelProject: vi.fn() } }))

const t = makeT('en')
const onDone = vi.fn()
const onError = vi.fn()

function show(status: ProjectStatus) {
  const project = { id: 'p1', name: 'Shop', status } as ProjectDetailResponse
  return render(
    <AdminCancelAction project={project} t={t} busy={false} onDone={onDone} onError={onError} />,
  )
}

const open = () => fireEvent.click(screen.getByRole('button', { name: t('projectCancel.action') }))
const type = (value: string) => fireEvent.change(screen.getByRole('textbox'), { target: { value } })
const submit = () => fireEvent.submit(screen.getByRole('textbox').closest('form')!)

describe('AdminCancelAction', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(cleanup)

  it.each<ProjectStatus>(['COMPLETED', 'CANCELLED'])('offers nothing when %s', (status) => {
    show(status)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it.each<ProjectStatus>(['ACTIVE', 'PAUSED'])(
    'cancels a %s project with a reason, after stating the money rules',
    async (status) => {
      vi.mocked(adminApi.cancelProject).mockResolvedValue({} as never)
      show(status)
      open()
      expect(screen.getByText(t('projectCancel.body'))).toBeTruthy()
      submit()
      expect(screen.getByRole('alert').textContent).toBe(t('pause.reasonRequired'))
      expect(adminApi.cancelProject).not.toHaveBeenCalled()
      type('  customer stopped  ')
      submit()
      await waitFor(() => expect(onDone).toHaveBeenCalled())
      expect(adminApi.cancelProject).toHaveBeenCalledWith('p1', 'customer stopped')
    },
  )

  it.each([
    ['a server error', axiosError(500, {})],
    ['a network error', new Error('Network Error')],
  ])('keeps the typed reason after %s', async (_name, error) => {
    vi.mocked(adminApi.cancelProject).mockRejectedValue(error)
    show('ACTIVE')
    open()
    type('customer stopped')
    submit()
    expect((await screen.findByRole('alert')).textContent).toBe(t('lifecycle.errors.generic'))
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('customer stopped')
    expect(onError).not.toHaveBeenCalled()
  })

  it('closes and hands a refusal to the page', async () => {
    const error = axiosError(400, { code: 'INVALID_PROJECT_STATUS' })
    vi.mocked(adminApi.cancelProject).mockRejectedValue(error)
    show('ACTIVE')
    open()
    type('x')
    submit()
    await waitFor(() => expect(onError).toHaveBeenCalledWith(error))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

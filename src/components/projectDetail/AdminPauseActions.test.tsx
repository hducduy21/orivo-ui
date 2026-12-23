import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { adminApi } from '../../api/admin'
import type { ProjectDetailResponse, ProjectStatus } from '../../api/types'
import { makeT } from '../../data/i18n'
import { axiosError } from '../../test/axiosError'
import { AdminPauseActions } from './AdminPauseActions'

vi.mock('../../api/admin', () => ({
  adminApi: { pauseProject: vi.fn(), resumeProject: vi.fn() },
}))

const t = makeT('en')
const onDone = vi.fn()
const onError = vi.fn()

function show(status: ProjectStatus) {
  const project = { id: 'p1', name: 'Shop', status } as ProjectDetailResponse
  return render(
    <AdminPauseActions project={project} t={t} busy={false} onDone={onDone} onError={onError} />,
  )
}

const press = (key: string) => fireEvent.click(screen.getByRole('button', { name: t(key) }))
const type = (value: string) => fireEvent.change(screen.getByRole('textbox'), { target: { value } })
const submit = () => fireEvent.submit(screen.getByRole('textbox').closest('form')!)

describe('AdminPauseActions', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(cleanup)

  it.each<ProjectStatus>(['COMPLETED', 'CANCELLED'])('offers nothing when %s', (status) => {
    show(status)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('pauses with the trimmed reason and says the customer sees it', async () => {
    vi.mocked(adminApi.pauseProject).mockResolvedValue({} as never)
    show('ACTIVE')
    press('pause.pause')
    expect(screen.getByText(t('pause.pauseBody'))).toBeTruthy()
    type('  waiting for assets  ')
    submit()
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(adminApi.pauseProject).toHaveBeenCalledWith('p1', 'waiting for assets')
  })

  it('resumes a paused project', async () => {
    vi.mocked(adminApi.resumeProject).mockResolvedValue({} as never)
    show('PAUSED')
    press('pause.resume')
    type('ready')
    submit()
    await waitFor(() => expect(adminApi.resumeProject).toHaveBeenCalledWith('p1', 'ready'))
  })

  it('requires a reason of at most 1000 characters', () => {
    show('ACTIVE')
    press('pause.pause')
    type('   ')
    submit()
    expect(screen.getByRole('alert').textContent).toBe(t('pause.reasonRequired'))
    type('a'.repeat(1001))
    submit()
    expect(screen.getByRole('alert').textContent).toBe(t('pause.reasonTooLong'))
    expect(adminApi.pauseProject).not.toHaveBeenCalled()
  })

  it('shows a server field error in the dialog', async () => {
    vi.mocked(adminApi.pauseProject).mockRejectedValue(
      axiosError(400, {
        code: 'VALIDATION_ERROR',
        data: { fieldErrors: { reason: 'must be at most 1000 characters' } },
      }),
    )
    show('ACTIVE')
    press('pause.pause')
    type('x')
    submit()
    expect((await screen.findByRole('alert')).textContent).toBe(t('pause.reasonTooLong'))
    expect(onError).not.toHaveBeenCalled()
  })

  it.each([
    ['pause', 'ACTIVE', 'pauseProject'],
    ['resume', 'PAUSED', 'resumeProject'],
  ] as const)(
    'keeps the %s reason after a server failure and retries',
    async (key, status, call) => {
      vi.mocked(adminApi[call])
        .mockRejectedValueOnce(axiosError(500, {}))
        .mockResolvedValue({} as never)
      show(status)
      press(`pause.${key}`)
      type('waiting for assets')
      submit()
      expect((await screen.findByRole('alert')).textContent).toBe(t('lifecycle.errors.generic'))
      expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('waiting for assets')
      expect(onError).not.toHaveBeenCalled()
      submit()
      await waitFor(() => expect(onDone).toHaveBeenCalled())
      expect(adminApi[call]).toHaveBeenLastCalledWith('p1', 'waiting for assets')
      expect(screen.queryByRole('dialog')).toBeNull()
    },
  )

  it('closes and hands other failures to the page', async () => {
    const error = axiosError(400, { code: 'INVALID_PROJECT_STATUS' })
    vi.mocked(adminApi.pauseProject).mockRejectedValue(error)
    show('ACTIVE')
    press('pause.pause')
    type('x')
    submit()
    await waitFor(() => expect(onError).toHaveBeenCalledWith(error))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

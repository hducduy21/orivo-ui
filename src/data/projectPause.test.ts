import { describe, expect, it } from 'vitest'
import type { NotificationResponse, ProjectSummaryResponse } from '../api/types'
import { axiosError } from '../test/axiosError'
import { crActionError, isStaleCrError } from './changeRequestActions'
import { makeT } from './i18n'
import { notificationText } from './notificationContent'
import { isCrFrozen } from './projectPause'
import { adminProjectFlag } from './utils'

const t = makeT('en')

describe('paused projects (US-124)', () => {
  it('freezes change requests of a paused or cancelled project', () => {
    expect(isCrFrozen({ projectCancelled: false, projectStatus: 'PAUSED' })).toBe(true)
    expect(isCrFrozen({ projectCancelled: true, projectStatus: 'CANCELLED' })).toBe(true)
    expect(isCrFrozen({ projectCancelled: false, projectStatus: 'ACTIVE' })).toBe(false)
  })

  it('never flags a paused project', () => {
    const p = {
      price: 100,
      paid: 0,
      step: 'BUILD',
      dueDate: '2000-01-01',
    } as ProjectSummaryResponse
    expect(adminProjectFlag({ ...p, status: 'ACTIVE' })).toBe('overdue')
    expect(adminProjectFlag({ ...p, status: 'PAUSED' })).toBeNull()
  })

  it('explains PROJECT_PAUSED from a change request action', () => {
    const err = axiosError(400, { code: 'PROJECT_PAUSED' })
    expect(crActionError(err, t)).toBe(t('pause.errorPaused'))
    expect(isStaleCrError(err)).toBe(true)
  })

  it('puts the reason in the status notification, braces included', () => {
    const n = {
      type: 'PROJECT_STATUS_CHANGED',
      title: 'stored',
      body: 'stored',
      params: { status: 'PAUSED', reason: 'Waiting for {assets}' },
    } as unknown as NotificationResponse
    expect(notificationText(n, t).body).toBe(
      'The project is now paused. Reason: Waiting for {assets}',
    )
    const resumed = { ...n, params: { status: 'ACTIVE', reason: 'Ready' } }
    expect(notificationText(resumed, t).body).toBe('The project is now resumed. Reason: Ready')
  })
})

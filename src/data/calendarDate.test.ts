import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ProjectSummaryResponse } from '../api/types'
import { businessToday, parseCalendarDate, parseServerDate } from './serverDate'
import { adminProjectFlag, formatCalendarDate, formatDate, relativeTime } from './utils'

const ZONES = [
  { zone: 'America/New_York', offset: 300, localTime: '00:04' },
  { zone: 'Asia/Ho_Chi_Minh', offset: -420, localTime: '12:04' },
]

describe.each(ZONES)('server dates in $zone', ({ zone, offset, localTime }) => {
  beforeEach(() => {
    vi.stubEnv('TZ', zone)
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it('runs with the mocked browser zone', () => {
    expect(new Date(Date.UTC(2026, 11, 31)).getTimezoneOffset()).toBe(offset)
  })

  it('shows a date-only value as the same calendar day', () => {
    const day = parseCalendarDate('2026-12-31')
    expect([day?.getDate(), day?.getMonth(), day?.getFullYear()]).toEqual([31, 11, 2026])
    expect(formatDate('2026-12-31')).toBe('31/12/2026')
    expect(formatCalendarDate('2026-12-31')).toBe('31/12/2026')
  })

  it('reads a Z date-time as an instant: just now, then local time', () => {
    const iso = '2026-12-13T05:04:03.123456Z'
    vi.setSystemTime(Date.UTC(2026, 11, 13, 5, 4, 30))
    expect(relativeTime(iso)).toBe('Just now')
    const time = parseServerDate(iso).toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    })
    expect(time).toBe(localTime)
  })

  it('flags overdue from the day after the due date in Vietnam', () => {
    const project = {
      price: 100,
      paid: 100,
      step: 'BUILD',
      dueDate: '2026-12-31',
    } as ProjectSummaryResponse
    // 23:59 on 31 December in Vietnam
    vi.setSystemTime(Date.UTC(2026, 11, 31, 16, 59))
    expect(adminProjectFlag(project)).toBeNull()
    // 00:00 on 1 January in Vietnam
    vi.setSystemTime(Date.UTC(2026, 11, 31, 17, 0))
    expect(businessToday()).toBe('2027-01-01')
    expect(adminProjectFlag(project)).toBe('overdue')
  })
})

describe('parseCalendarDate', () => {
  it.each(['2026-12-31T00:00:00Z', '', 'Dec 31'])('rejects %j', (value) => {
    expect(parseCalendarDate(value)).toBeNull()
  })
})

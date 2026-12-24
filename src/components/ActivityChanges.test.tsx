import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { makeT } from '../data/i18n'
import { ActivityChanges } from './ActivityChanges'

afterEach(cleanup)

describe('ActivityChanges', () => {
  it('shows translated stage and step values', () => {
    render(
      <ActivityChanges
        t={makeT('en')}
        changes={[
          { field: 'stage', oldValue: 'REQUIREMENTS', newValue: 'CONFIRM' },
          { field: 'step', oldValue: 'REQUIREMENT_ANALYSIS', newValue: 'CONFIRM_PRICE_ESTIMATING' },
        ]}
      />,
    )
    for (const text of ['Step:', 'Confirm', 'Requirement analysis', 'Estimating price']) {
      expect(screen.getByText(text)).toBeTruthy()
    }
  })

  it('BUG-139: struck-through old value uses the ink2 token (4.5:1 in light and dark)', () => {
    render(<ActivityChanges t={makeT('en')} changes={[{ field: 'step', oldValue: 'REQUIREMENT_ANALYSIS', newValue: 'CONFIRM_PRICE_ESTIMATING' }]} />)
    const old = screen.getByText('Requirement analysis')
    expect(old.style.color).toBe('var(--app-ink2)')
    expect(old.style.textDecoration).toBe('line-through')
  })
})

describe('ActivityChanges labels and values in Vietnamese (BUG-166)', () => {
  it.each([
    ['nda', 'true', 'NDA:', 'Có'],
    ['timeline', 'FIS_ESTIMATE', 'Tiến độ:', 'Orivo ước tính'],
    ['entity.type', 'household', 'Loại khách hàng:', 'Hộ kinh doanh'],
    ['links.repoLink', 'https://x.test', 'Liên kết mã nguồn:', 'https://x.test'],
    ['featureSpecs', '1 entry', 'Đặc tả tính năng:', '1 mục'],
    ['nonFunctional', '3 entries', 'Yêu cầu phi chức năng:', '3 mục'],
    ['dueDate', '2026-12-24', 'Ngày đến hạn:', '24/12/2026'],
    ['type', 'BUSINESS_SITE', 'Loại dự án:', 'Website doanh nghiệp'],
  ])('%s = %s', (field, newValue, label, value) => {
    render(<ActivityChanges t={makeT('vi')} changes={[{ field, oldValue: null, newValue }]} />)
    expect(screen.getByText(label)).toBeTruthy()
    expect(screen.getByText(value)).toBeTruthy()
  })
})

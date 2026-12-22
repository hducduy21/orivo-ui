import { describe, expect, it } from 'vitest'
import { makeT } from './i18n'
import { FEATURE_GROUPS, featureLabel, isPresetFeature, presetFeatureValue } from './projectOptions'
import { SELECTABLE_PROJECT_TYPES, projectTypeOptions } from './projectTypes'
import { getTypeLabel } from './utils'

const vi_ = makeT('vi')

describe('project types (FIX-2)', () => {
  it('does not offer SHEET_APP for new items but keeps it for a saved one', () => {
    expect(SELECTABLE_PROJECT_TYPES).not.toContain('SHEET_APP')
    expect(projectTypeOptions('')).toEqual(SELECTABLE_PROJECT_TYPES)
    expect(projectTypeOptions('BOT')).toEqual(SELECTABLE_PROJECT_TYPES)
    expect(projectTypeOptions('SHEET_APP')).toEqual([...SELECTABLE_PROJECT_TYPES, 'SHEET_APP'])
  })

  it('labels every type, the new and the retired one included', () => {
    expect(getTypeLabel('WEBSITE', vi_)).toBe('Web app')
    expect(getTypeLabel('BUSINESS_SITE', vi_)).toBe('Website & Bán hàng')
    expect(getTypeLabel('SHEET_APP', vi_)).toBe('Sheet App')
  })
})

describe('feature presets (FIX-3)', () => {
  it('has a label in both languages for every preset', () => {
    const keys = FEATURE_GROUPS.flatMap((g) => g.keys)
    expect(keys).toHaveLength(30)
    for (const key of keys)
      for (const t of [vi_, makeT('en')])
        expect(t(`newp.featuresList.${key}`)).not.toBe(`newp.featuresList.${key}`)
  })

  it('translates a removed preset without offering it', () => {
    expect(featureLabel('Blog or news', vi_)).toBe('Blog hoặc tin tức')
    expect(isPresetFeature('Blog or news')).toBe(false)
  })

  it('translates current presets and leaves custom text as typed', () => {
    expect(featureLabel(presetFeatureValue('roles'), vi_)).toBe('Phân quyền theo vai trò')
    expect(featureLabel('My own thing', vi_)).toBe('My own thing')
  })
})

import { makeT, type TFn } from './i18n'

export const ENTITY_TYPE_KEYS = [
  'individual', 'shop', 'store', 'restaurant',
  'household', 'sole', 'small', 'medium', 'large',
] as const
export type EntityTypeKey = typeof ENTITY_TYPE_KEYS[number]

export const TIMELINE_KEYS = ['URGENT', 'ORIVO_ESTIMATE', 'LONG_TERM'] as const
export type TimelineKey = typeof TIMELINE_KEYS[number]

export const CONTRACT_KEYS = ['FIXED_PRICE', 'CONTINUOUS', 'TIME_MATERIAL', 'RETAINER'] as const
/** The models a project can be given; the others only label stored values (US-137). */
export const SELECTABLE_CONTRACT_KEYS = ['FIXED_PRICE', 'CONTINUOUS'] as const
export type ContractKey = typeof CONTRACT_KEYS[number]

/** Preset features, grouped for the picker. Values are i18n keys under `newp.featuresList`. */
export type FeatureGroup = { groupKey: string; keys: string[] }
export const FEATURE_GROUPS: FeatureGroup[] = [
  { groupKey: 'accounts', keys: ['auth', 'social_login', 'roles', 'profile', 'otp'] },
  { groupKey: 'operations', keys: ['admin_panel', 'crud', 'approval', 'reports', 'import_export', 'search', 'audit_log'] },
  { groupKey: 'sales', keys: ['cart', 'orders', 'payment', 'subscription', 'booking', 'discount', 'invoice'] },
  { groupKey: 'engagement', keys: ['push_notification', 'email_sms', 'chat', 'reviews', 'ai_assistant'] },
  { groupKey: 'system', keys: ['api_integration', 'file_upload', 'map', 'i18n', 'cms', 'backup'] },
]

/** Former presets: no longer offered, but still translated on projects and leads that saved them. */
const LEGACY_FEATURE_KEYS = [
  'contact', 'blog', 'faq', 'gallery', 'testimonials', 'countdown', 'newsletter', 'shop', 'wishlist',
  'comparison', 'loyalty', 'affiliate', 'dashboard', 'forum', 'live_chat', 'video', 'dark_mode', 'pwa',
  'accessibility', 'analytics', 'careers',
]

/**
 * The API stores features as free text. Presets are sent as their English label
 * (e.g. "Blog or news"), so they read the same whatever language the user picked.
 */
const tEn = makeT('en')
export const presetFeatureValue = (key: string): string => tEn(`newp.featuresList.${key}`)

const keyByValue = (keys: string[]) =>
  new Map(keys.map((key) => [presetFeatureValue(key).toLowerCase(), key]))

const PRESET_KEY_BY_VALUE = keyByValue(FEATURE_GROUPS.flatMap((g) => g.keys))
const LEGACY_KEY_BY_VALUE = keyByValue(LEGACY_FEATURE_KEYS)

/** Localized label for a stored feature; custom features are shown as typed. */
export function featureLabel(value: string, t: TFn): string {
  const stored = value.trim().toLowerCase()
  const key = PRESET_KEY_BY_VALUE.get(stored) ?? LEGACY_KEY_BY_VALUE.get(stored)
  return key ? t(`newp.featuresList.${key}`) : value
}

/** True only for presets the picker offers: a legacy value is listed with the custom ones. */
export function isPresetFeature(value: string): boolean {
  return PRESET_KEY_BY_VALUE.has(value.trim().toLowerCase())
}

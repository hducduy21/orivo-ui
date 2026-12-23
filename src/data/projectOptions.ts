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
  { groupKey: 'content', keys: ['contact', 'blog', 'cms', 'faq', 'gallery', 'testimonials', 'countdown', 'search', 'newsletter'] },
  { groupKey: 'commerce', keys: ['shop', 'booking', 'payment', 'subscription', 'wishlist', 'comparison', 'loyalty', 'affiliate'] },
  { groupKey: 'users', keys: ['auth', 'social_login', 'dashboard', 'forum', 'reviews', 'live_chat', 'chat'] },
  { groupKey: 'media', keys: ['video', 'map', 'dark_mode', 'pwa', 'accessibility'] },
  { groupKey: 'ops', keys: ['analytics', 'push_notification', 'file_upload', 'api_integration', 'i18n', 'careers'] },
]

/**
 * The API stores features as free text. Presets are sent as their English label
 * (e.g. "Blog or news"), so they read the same whatever language the user picked.
 */
const tEn = makeT('en')
export const presetFeatureValue = (key: string): string => tEn(`newp.featuresList.${key}`)

const PRESET_KEY_BY_VALUE = new Map(
  FEATURE_GROUPS.flatMap((g) => g.keys).map((key) => [presetFeatureValue(key).toLowerCase(), key]),
)

/** Localized label for a stored feature; custom features are shown as typed. */
export function featureLabel(value: string, t: TFn): string {
  const key = PRESET_KEY_BY_VALUE.get(value.trim().toLowerCase())
  return key ? t(`newp.featuresList.${key}`) : value
}

export function isPresetFeature(value: string): boolean {
  return PRESET_KEY_BY_VALUE.has(value.trim().toLowerCase())
}

import { useState } from 'react'
import type { TFn } from '../data/i18n'
import { FEATURES_MAX_COUNT, FEATURE_MAX } from '../data/projectLimits'
import { FEATURE_GROUPS, featureLabel, presetFeatureValue, isPresetFeature } from '../data/projectOptions'

const MAX_FEATURE_LENGTH = Math.min(100, FEATURE_MAX)

interface Props {
  value: string[]
  onChange: (next: string[]) => void
  t: TFn
  /** Flat, smaller chips without group headings (admin edit form). */
  compact?: boolean
  /** id of the free-text input, so a `<label htmlFor>` can name it. */
  inputId?: string
  /** id of an error message for the list; marks the input invalid and links it (BUG-062). */
  errorId?: string
}

/** Toggle preset features and add free-text ones. Emits the list of feature strings the API stores. */
export function FeaturePicker({ value, onChange, t, compact = false, inputId, errorId }: Props) {
  const [custom, setCustom] = useState('')

  const has = (feat: string) => value.some((x) => x.toLowerCase() === feat.toLowerCase())
  const toggle = (feat: string) => onChange(has(feat) ? value.filter((x) => x.toLowerCase() !== feat.toLowerCase()) : [...value, feat])
  const customFeatures = value.filter((x) => !isPresetFeature(x))

  function addCustom() {
    const text = custom.trim().replace(/\s+/g, ' ')
    if (!text) return
    // Typing a preset's label (in either language) selects that preset instead of duplicating it
    const preset = FEATURE_GROUPS.flatMap((g) => g.keys).find((k) =>
      [presetFeatureValue(k), t(`newp.featuresList.${k}`)].some((l) => l.toLowerCase() === text.toLowerCase()))
    const feat = preset ? presetFeatureValue(preset) : text
    if (!has(feat) && value.length < FEATURES_MAX_COUNT) onChange([...value, feat])
    setCustom('')
  }

  const chip = (on: boolean) => ({
    padding: compact ? '4px 10px' : '6px 12px', borderRadius: compact ? 6 : 7, fontFamily: 'inherit', fontSize: compact ? 12.5 : 13, fontWeight: 500, cursor: 'pointer',
    background: on ? 'var(--blue-600)' : 'var(--app-surface)', color: on ? '#fff' : 'var(--app-ink)', border: `1px solid ${on ? 'var(--blue-600)' : 'var(--app-border)'}`,
  })
  const groupHeading = { fontSize: 11, fontWeight: 700, color: 'var(--app-ink3)', textTransform: 'uppercase' as const, letterSpacing: '.06em', marginBottom: 8 }

  const presetButtons = (keys: string[]) => keys.map((k) => {
    const feat = presetFeatureValue(k)
    return (
      <button key={k} type="button" aria-pressed={has(feat)} onClick={() => toggle(feat)} style={chip(has(feat))}>
        {t(`newp.featuresList.${k}`)}
      </button>
    )
  })

  const customSection = (
    <div>
      {!compact && <div style={groupHeading}>{t('newp_extra.featGroup_custom')}</div>}
      {customFeatures.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: compact ? 6 : 7, marginBottom: 8 }}>
          {customFeatures.map((feat) => (
            <span key={feat} style={{ ...chip(true), cursor: 'default', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {featureLabel(feat, t)}
              <button type="button" onClick={() => toggle(feat)} aria-label={t('newp_extra.removeFeature')}
                style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, fontSize: 14, lineHeight: 1 }}>×</button>
            </span>
          ))}
        </div>
      )}
      <div style={{ display: 'flex', gap: 8 }}>
        <input id={inputId} value={custom} maxLength={MAX_FEATURE_LENGTH} placeholder={t('newp_extra.customFeaturePh')}
          aria-invalid={errorId ? true : undefined} aria-describedby={errorId}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustom() } }}
          style={{ flex: 1, minWidth: 0, padding: compact ? '6px 10px' : '8px 12px', borderRadius: 7, border: '1px solid var(--app-border)', background: 'var(--app-surface)', color: 'var(--app-ink)', fontFamily: 'inherit', fontSize: 13 }} />
        <button type="button" onClick={addCustom} disabled={!custom.trim()}
          style={{ ...chip(false), cursor: custom.trim() ? 'pointer' : 'not-allowed', opacity: custom.trim() ? 1 : 0.5 }}>
          + {t('newp_extra.addFeature')}
        </button>
      </div>
    </div>
  )

  if (compact) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{presetButtons(FEATURE_GROUPS.flatMap((g) => g.keys))}</div>
        {customSection}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {FEATURE_GROUPS.map((group) => (
        <div key={group.groupKey}>
          <div style={groupHeading}>{t(`newp_extra.featGroup_${group.groupKey}`)}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>{presetButtons(group.keys)}</div>
        </div>
      ))}
      {customSection}
    </div>
  )
}

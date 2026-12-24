import type { ActivityChange } from '../api/types'
import type { TFn } from '../data/i18n'
import { formatMoney } from '../data/money'
import { stepLabel } from '../data/projectStep'
import { formatUiDateValue } from '../data/utils'

/** Returns the translation, or null when the key is missing (makeT echoes the path back). */
function tryT(t: TFn, path: string): string | null {
  const v = t(path)
  return v === path ? null : v
}

/** `targetLaunch` → `Target launch` */
function humanize(field: string): string {
  const s = field.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/_/g, ' ').toLowerCase()
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function formatValue(field: string, value: string | null, t: TFn, currency?: string): string {
  if (value == null || value === '') return t('activity.empty')
  if ((field === 'price' || field === 'budget' || field === 'pointRate') && !Number.isNaN(Number(value))) {
    return formatMoney(Number(value), currency)
  }
  if (field === 'timeline') {
    // Rows from before the rebrand say FIS_ESTIMATE.
    const key = value === 'FIS_ESTIMATE' ? 'ORIVO_ESTIMATE' : value
    return tryT(t, `newp_extra.timelines.${key}.l`) ?? value
  }
  if (field === 'entity.type') return tryT(t, `newp_extra.entityTypes.${value}.l`) ?? value
  if (field === 'nda' && (value === 'true' || value === 'false'))
    return t(`activity.values.${value === 'true' ? 'yes' : 'no'}`)
  if (field === 'featureSpecs' || field === 'nonFunctional') {
    const n = /^(\d+) entr(?:y|ies)$/.exec(value)?.[1]
    return n ? t(`activity.values.${n === '1' ? 'entriesOne' : 'entries'}`, { n }) : value
  }
  if (field === 'dueDate') return formatUiDateValue(value, t)
  if (field === 'type' && value === 'BUSINESS_SITE') return t('activity.values.businessSite')
  if (field === 'type') return tryT(t, `newp.types.${value.toLowerCase()}.l`) ?? value
  if (field === 'contractType') return tryT(t, `newp_extra.contracts.${value}.l`) ?? value
  if (field === 'step') return stepLabel(value, t)
  if (field === 'status') return tryT(t, `admin.projectDetail.statuses.${value}`) ?? value
  if (field === 'stage') return tryT(t, `stage.${value.toLowerCase().replace(/_/g, '')}`) ?? value
  return value
}

export function ActivityChanges({
  changes,
  currency,
  t,
}: {
  changes?: ActivityChange[] | null
  currency?: string
  t: TFn
}) {
  if (!changes?.length) return null
  return (
    <div className="min-w-0 wrap-anywhere" style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6, padding: '8px 10px', borderRadius: 8, background: 'var(--app-bg)', border: '1px solid var(--app-border)' }}>
      {changes.map((c, i) => (
        <div key={`${c.field}-${i}`} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 6, fontSize: 12.5, lineHeight: 1.4 }}>
          <span style={{ fontWeight: 600, color: 'var(--app-ink2)' }}>{tryT(t, `activity.fields.${c.field}`) ?? humanize(c.field)}:</span>
          {c.oldValue != null && (
            <>
              <span style={{ color: 'var(--app-ink2)', textDecoration: 'line-through' }}>{formatValue(c.field, c.oldValue, t, currency)}</span>
              <span style={{ color: 'var(--app-ink2)' }}>→</span>
            </>
          )}
          <span style={{ color: 'var(--app-ink)', fontWeight: 500 }}>{formatValue(c.field, c.newValue, t, currency)}</span>
        </div>
      ))}
    </div>
  )
}

import { useId } from 'react'
import type { CustomerCountry } from '../api/types'
import { CUSTOMER_COUNTRIES } from '../data/country'
import type { TFn } from '../data/i18n'

/** US-126: the two-option "Vietnamese / Global" control (register and the first-time modal). */
export function CountryChoice({
  t,
  value,
  onChange,
  hint,
  error,
}: {
  t: TFn
  value: CustomerCountry | null
  onChange: (country: CustomerCountry) => void
  hint?: string
  error?: string
}) {
  const id = useId()
  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={
        [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(' ') || undefined
      }
      className="flex flex-col gap-1.5"
    >
      <span id={`${id}-label`} className="text-[13px] font-semibold text-[var(--app-ink)]">
        {t('country.label')}
      </span>
      <div className="grid grid-cols-2 gap-2.5">
        {CUSTOMER_COUNTRIES.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={value === c}
            onClick={() => onChange(c)}
            className={`min-h-11 cursor-pointer rounded-xl border px-3 py-2 text-sm font-semibold text-[var(--app-ink)] ${
              value === c
                ? 'border-[#0B5FFF] bg-[var(--blue-50)] shadow-[inset_0_0_0_1px_#0B5FFF]'
                : 'border-[var(--app-border)] bg-[var(--app-surface)] hover:border-[#5C82FF]'
            }`}
          >
            {t(`country.${c}`)}
          </button>
        ))}
      </div>
      {hint && (
        <small id={`${id}-hint`} className="text-[13px] text-[var(--app-ink3)]">
          {hint}
        </small>
      )}
      {error && (
        <div id={`${id}-err`} role="alert" className="text-xs text-red-600">
          {error}
        </div>
      )}
    </div>
  )
}

import type { TFn } from '../../data/i18n'
import {
  SPEC_FIELDS,
  SPEC_MAX_ENTRIES,
  toDrafts,
  type SpecDraft,
  type SpecKind,
} from '../../data/projectSpecs'
import { FieldError } from './LeadFields'
import { controlProps, inputClass } from './leadControls'

/** Controlled list of feature specifications / non-functional requirements inside the lead form. */
export function SpecEditor({
  kind,
  value,
  onChange,
  errors,
  t,
}: {
  kind: SpecKind
  value: SpecDraft[]
  onChange: (next: SpecDraft[]) => void
  errors: Record<string, string>
  t: TFn
}) {
  const fields = SPEC_FIELDS[kind]
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
      <legend className="mb-2 p-0 text-[13px] font-semibold text-(--app-ink)">
        {t(`specs.${kind}.title`)}
      </legend>
      {value.map((draft, i) => (
        <div
          key={i}
          role="group"
          aria-label={t(`specs.${kind}.entry`, { n: i + 1 })}
          className="flex flex-col gap-2 rounded-lg border border-(--app-border) p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-(--app-ink)">
              {t(`specs.${kind}.entry`, { n: i + 1 })}
            </span>
            <button
              type="button"
              className="cursor-pointer text-[12.5px] font-semibold text-red-600"
              onClick={() => onChange(value.filter((_, x) => x !== i))}
              aria-label={`${t('specs.remove')}: ${t(`specs.${kind}.entry`, { n: i + 1 })}`}
            >
              {t('specs.remove')}
            </button>
          </div>
          {fields.map((name, f) => {
            const key = `${kind}[${i}].${name}`
            const props = {
              ...controlProps(key, errors[key]),
              className: inputClass,
              value: draft[name],
              onChange: (e: { target: { value: string } }) =>
                onChange(value.map((d, x) => (x === i ? { ...d, [name]: e.target.value } : d))),
            }
            return (
              <div key={name}>
                <label
                  htmlFor={props.id}
                  className="mb-1 block text-[12px] font-semibold text-(--app-ink2)"
                >
                  {t(`specs.fields.${name}`)}
                  {f === 0 && ' *'}
                </label>
                {f === 0 ? <input {...props} /> : <textarea {...props} rows={3} />}
                <FieldError field={key} error={errors[key]} />
              </div>
            )
          })}
        </div>
      ))}
      <button
        type="button"
        className="cursor-pointer self-start text-[12.5px] font-semibold text-(--blue-600) disabled:opacity-50"
        disabled={value.length >= SPEC_MAX_ENTRIES}
        onClick={() => onChange([...value, toDrafts(kind, [{}])[0]])}
      >
        + {t(`specs.${kind}.add`)}
      </button>
    </fieldset>
  )
}

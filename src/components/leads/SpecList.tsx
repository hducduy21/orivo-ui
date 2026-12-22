import type { TFn } from '../../data/i18n'
import { SPEC_FIELDS, type SpecKind } from '../../data/projectSpecs'

/** Read-only feature specifications / non-functional requirements. */
export function SpecList({
  kind,
  entries,
  t,
}: {
  kind: SpecKind
  entries: readonly object[]
  t: TFn
}) {
  return (
    <div className="mt-3.5">
      <div className="text-[12px] font-semibold text-(--app-ink2)">{t(`specs.${kind}.title`)}</div>
      {entries.length === 0 ? (
        <p className="m-0 text-[13px] text-(--app-ink3)">{t(`specs.${kind}.empty`)}</p>
      ) : (
        <ol className="m-0 mt-1 flex list-decimal flex-col gap-2 pl-5 text-[13.5px] text-(--app-ink)">
          {(entries as Record<string, string | null>[]).map((entry, i) => (
            <li key={i} className="break-words whitespace-pre-wrap">
              <strong>{entry[SPEC_FIELDS[kind][0]]}</strong>
              {SPEC_FIELDS[kind].slice(1).map(
                (name) =>
                  entry[name] && (
                    <div key={name}>
                      {t(`specs.fields.${name}`)}: {entry[name]}
                    </div>
                  ),
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

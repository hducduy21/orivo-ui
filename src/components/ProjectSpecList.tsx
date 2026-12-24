import { useEffect, useId, useRef, useState } from 'react'
import axios from 'axios'
import { adminApi } from '../api/admin'
import type { AdminUpdateProjectRequest, ApiResult } from '../api/types'
import { CONTRACT_LOCKED_MESSAGE, contractLockErrorText } from '../data/contractLock'
import type { TFn } from '../data/i18n'
import {
  SPEC_FIELDS,
  SPEC_MAX_ENTRIES,
  serverFieldErrors,
  toDrafts,
  toPayload,
  validateSpecs,
  type SpecDraft,
  type SpecKind,
} from '../data/projectSpecs'
import { isPausedError } from '../data/projectPause'
import { Button, Card } from './shared'
import { Card as V2Card } from './ui'

type Props = {
  kind: SpecKind
  projectId: string
  entries: readonly object[] | undefined
  t: TFn
  /** Admin only; without it the list is read-only. */
  editable?: boolean
  onSaved?: () => void
  /** UI v2 look (customer screen, read-only); the default keeps the admin look. */
  v2?: boolean
}

type Row = { key: number; values: SpecDraft }

const inputClass =
  'box-border w-full rounded-lg border border-(--app-border) bg-(--app-bg) px-3 py-2 text-[13.5px] text-(--app-ink) aria-invalid:border-red-600'
const linkClass =
  'cursor-pointer text-[12.5px] font-semibold disabled:cursor-not-allowed disabled:opacity-50'

/** Feature specifications or non-functional requirements of a project, in saved order. */
export function ProjectSpecList({ kind, projectId, entries, t, editable, onSaved, v2 }: Props) {
  const id = useId()
  const nextKey = useRef(0)
  const fields = SPEC_FIELDS[kind]
  const [draftRows, setRows] = useState<Row[] | null>(null)
  // A list that becomes read-only (contract lock) drops out of edit mode.
  const rows = editable ? draftRows : null
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  // The saved response is shown until the parent's refetched `entries` replace it.
  const [saved, setSaved] = useState<{ base: Props['entries']; value: SpecDraft[] } | null>(null)

  const current = saved && saved.base === entries ? saved.value : toDrafts(kind, entries ?? [])
  const title = t(`specs.${kind}.title`)
  // Saving, cancelling and removing unmount the focused control; these put focus back.
  const actionsRef = useRef<HTMLDivElement>(null)
  const addRef = useRef<HTMLButtonElement>(null)
  const pendingFocus = useRef<(() => void) | null>(null)

  useEffect(() => {
    if (saving) return
    pendingFocus.current?.()
    pendingFocus.current = null
  })

  /** The last header button: "Edit" when read-only, "Save" while editing. */
  function focusAction() {
    pendingFocus.current = () =>
      actionsRef.current?.querySelector<HTMLButtonElement>('button:last-of-type')?.focus()
  }

  const toRow = (values: SpecDraft): Row => ({ key: nextKey.current++, values })

  function change(next: Row[]) {
    setRows(next)
    // Server and client errors are index based, so any edit makes them stale.
    setErrors({})
    setMessage(null)
  }

  function close() {
    focusAction()
    setRows(null)
    setErrors({})
    setMessage(null)
  }

  function remove(index: number) {
    if (!rows) return
    const next = rows.filter((_, i) => i !== index)
    const neighbour = next[Math.min(index, next.length - 1)]
    pendingFocus.current = () => {
      if (neighbour) document.getElementById(`${id}-${neighbour.key}-${fields[0]}`)?.focus()
      else addRef.current?.focus()
    }
    change(next)
  }

  async function save() {
    if (!rows) return
    const drafts = rows.map((r) => r.values)
    const payload = toPayload(kind, drafts)
    if (JSON.stringify(payload) === JSON.stringify(toPayload(kind, current))) {
      close()
      return
    }
    const invalid = Object.entries(validateSpecs(kind, drafts))
    if (invalid.length) {
      setErrors(
        Object.fromEntries(
          invalid.map(([key, e]) => [
            key,
            e.code === 'required' ? t('specs.required') : t('specs.tooLong', { n: e.max }),
          ]),
        ),
      )
      setMessage({ ok: false, text: t('specs.fixErrors') })
      focusAction()
      return
    }
    setSaving(true)
    setErrors({})
    setMessage(null)
    try {
      const result = await adminApi.updateProject(projectId, {
        [kind]: payload,
      } as AdminUpdateProjectRequest)
      if (!result.success) {
        setMessage({ ok: false, text: result.message || t('specs.saveFailed') })
        return
      }
      setSaved({ base: entries, value: toDrafts(kind, result.data?.[kind] ?? payload) })
      setRows(null)
      setMessage({ ok: true, text: t('specs.saved') })
      onSaved?.()
    } catch (err) {
      setErrors(serverFieldErrors(err))
      const text = isPausedError(err)
        ? t('pause.errorPaused')
        : axios.isAxiosError<ApiResult<unknown>>(err)
          ? err.response?.data?.message
          : null
      setMessage({
        ok: false,
        text: contractLockErrorText(text, t) ?? (text || t('specs.saveFailed')),
      })
      if (text === CONTRACT_LOCKED_MESSAGE) onSaved?.()
    } finally {
      // The buttons were disabled while saving, which drops focus.
      focusAction()
      setSaving(false)
    }
  }

  const full = (rows?.length ?? 0) >= SPEC_MAX_ENTRIES

  const Wrapper = v2 ? V2Card : Card
  const wrapperProps = v2 ? { padded: true } : { pad: 20 }
  return (
    <Wrapper {...(wrapperProps as object)}>
      <section aria-labelledby={`${id}-title`}>
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <h3
            id={`${id}-title`}
            className={
              v2
                ? 'm-0 text-base font-bold tracking-tight text-v2-ink'
                : 'm-0 text-[15px] font-bold text-(--app-ink)'
            }
          >
            {title}
          </h3>
          {editable && (
            <div ref={actionsRef} className="flex gap-2">
              {rows ? (
                <>
                  <Button
                    kind="secondary"
                    size="sm"
                    onClick={close}
                    disabled={saving}
                    aria-label={`${t('specs.cancel')}: ${title}`}
                  >
                    {t('specs.cancel')}
                  </Button>
                  <Button
                    size="sm"
                    onClick={save}
                    disabled={saving}
                    aria-label={`${saving ? t('specs.saving') : t('specs.save')}: ${title}`}
                  >
                    {saving ? t('specs.saving') : t('specs.save')}
                  </Button>
                </>
              ) : (
                <Button
                  kind="secondary"
                  size="sm"
                  onClick={() => change(current.map(toRow))}
                  aria-label={`${t('specs.edit')}: ${title}`}
                >
                  {t('specs.edit')}
                </Button>
              )}
            </div>
          )}
        </div>

        {message && (
          <div
            role={message.ok ? 'status' : 'alert'}
            className={`mb-3 text-[13px] ${message.ok ? 'text-emerald-700' : 'text-red-600'}`}
          >
            {message.text}
          </div>
        )}
        {errors[kind] && (
          <div role="alert" className="mb-3 text-[13px] text-red-600">
            {errors[kind]}
          </div>
        )}

        {(rows ?? current).length === 0 && (
          <p
            className={
              v2
                ? 'm-0 rounded-v2-md border-[1.5px] border-dashed border-v2-line2 px-4 py-5 text-center text-v2-sm text-v2-ink3'
                : 'm-0 text-[13px] text-(--app-ink3)'
            }
          >
            {t(`specs.${kind}.empty`)}
          </p>
        )}

        {rows ? (
          <fieldset disabled={saving} className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
            {rows.map((row, i) => (
              <div
                key={row.key}
                role="group"
                aria-label={t(`specs.${kind}.entry`, { n: i + 1 })}
                className="flex flex-col gap-2.5 rounded-lg border border-(--app-border) p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-(--app-ink)">
                    {t(`specs.${kind}.entry`, { n: i + 1 })}
                  </span>
                  <button
                    type="button"
                    className={`${linkClass} text-red-600`}
                    onClick={() => remove(i)}
                    aria-label={`${t('specs.remove')}: ${t(`specs.${kind}.entry`, { n: i + 1 })}`}
                  >
                    {t('specs.remove')}
                  </button>
                </div>
                {fields.map((field, f) => {
                  const errorKey = `${kind}[${i}].${field}`
                  const error = errors[errorKey]
                  const props = {
                    id: `${id}-${row.key}-${field}`,
                    value: row.values[field],
                    required: f === 0,
                    'aria-invalid': !!error,
                    'aria-describedby': error ? `${id}-${row.key}-${field}-error` : undefined,
                    className: inputClass,
                    onChange: (e: { target: { value: string } }) =>
                      change(
                        rows.map((r) =>
                          r.key === row.key
                            ? { ...r, values: { ...r.values, [field]: e.target.value } }
                            : r,
                        ),
                      ),
                  }
                  return (
                    <div key={field}>
                      <label
                        htmlFor={props.id}
                        className="mb-1 block text-[12px] font-semibold text-(--app-ink2)"
                      >
                        {t(`specs.fields.${field}`)}
                        {f === 0 && ' *'}
                      </label>
                      {f === 0 ? <input {...props} /> : <textarea {...props} rows={3} />}
                      {error && (
                        <div
                          id={`${id}-${row.key}-${field}-error`}
                          className="mt-1 text-[12.5px] text-red-600"
                        >
                          {error}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-3">
              <button
                ref={addRef}
                type="button"
                className={`${linkClass} text-(--blue-600)`}
                disabled={full}
                onClick={() => change([...rows, toRow(toDrafts(kind, [{}])[0])])}
              >
                + {t(`specs.${kind}.add`)}
              </button>
              {full && (
                <span className="text-[12px] text-(--app-ink3)">
                  {t('specs.maxEntries', { n: SPEC_MAX_ENTRIES })}
                </span>
              )}
            </div>
          </fieldset>
        ) : (
          current.length > 0 && (
            <ol className="m-0 flex list-none flex-col gap-3 p-0">
              {current.map((entry, i) => (
                <li
                  key={i}
                  className={
                    v2
                      ? 'rounded-v2-md border border-v2-line p-3.5'
                      : 'rounded-lg border border-(--app-border) p-3'
                  }
                >
                  <div
                    className={
                      v2
                        ? 'text-v2-base font-semibold break-words text-v2-ink'
                        : 'text-[14px] font-semibold break-words text-(--app-ink)'
                    }
                  >
                    {entry[fields[0]]}
                  </div>
                  <dl className="m-0">
                    {fields.slice(1).map((field) => (
                      <div key={field} className="mt-2">
                        <dt
                          className={
                            v2
                              ? 'text-v2-xs font-semibold text-v2-ink3'
                              : 'text-[12px] font-semibold text-(--app-ink2)'
                          }
                        >
                          {t(`specs.fields.${field}`)}
                        </dt>
                        <dd
                          className={`m-0 break-words whitespace-pre-wrap ${v2 ? 'text-v2-sm text-v2-ink2' : 'text-[13.5px] text-(--app-ink)'}`}
                        >
                          {entry[field] || '—'}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ol>
          )
        )}
      </section>
    </Wrapper>
  )
}

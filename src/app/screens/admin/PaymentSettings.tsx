import { useState } from 'react'
import type { FormEvent } from 'react'
import { paymentSettingsApi } from '../../../api/paymentSettings'
import type { AdminSwiftSettingsResponse } from '../../../api/types'
import { LoadError } from '../../../components/LoadError'
import { errorCodeOf, fieldErrorsOf } from '../../../data/authRules'
import type { TFn } from '../../../data/i18n'
import { parseServerDate } from '../../../data/serverDate'
import {
  localizeSwiftErrors,
  SWIFT_FIELDS,
  toSwiftForm,
  toSwiftRequest,
  validateSwift,
} from '../../../data/swiftSettings'
import type { SwiftErrors, SwiftField } from '../../../data/swiftSettings'
import { formatUiDate } from '../../../data/utils'
import { useAsync } from '../../../hooks/useAsync'

export function ScreenAdminPaymentSettings({ t }: { t: TFn }) {
  const { data, loading, error, refetch } = useAsync(paymentSettingsApi.adminSwift)

  return (
    <div className="rsp-page-sm">
      <section className="rounded-xl border border-(--app-border) bg-(--app-surface) p-4 text-(--app-ink) sm:p-6">
        <h2 className="m-0 text-lg font-semibold">{t('swift.title')}</h2>
        <p className="mt-1 mb-4 text-sm text-(--app-ink2)">{t('swift.intro')}</p>
        {data ? (
          <SwiftSettingsForm initial={data} t={t} />
        ) : loading ? (
          <p role="status" className="m-0 text-sm text-(--app-ink2)">
            {t('common.loading')}
          </p>
        ) : (
          <LoadError t={t} message={error ?? ''} onRetry={refetch} />
        )}
      </section>
    </div>
  )
}

function SwiftSettingsForm({ initial, t }: { initial: AdminSwiftSettingsResponse; t: TFn }) {
  const [settings, setSettings] = useState(initial)
  const [form, setForm] = useState(() => toSwiftForm(initial.details))
  const [errors, setErrors] = useState<SwiftErrors>({})
  const [failure, setFailure] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  function set(name: SwiftField, value: string) {
    setForm((f) => ({ ...f, [name]: value }))
    setErrors((e) => ({ ...e, [name]: undefined }))
    setSaved(false)
    setFailure(null)
  }

  function showErrors(next: SwiftErrors) {
    setErrors(next)
    setFailure(t('swift.errorSummary'))
    const first = SWIFT_FIELDS.find(({ name }) => next[name])
    if (first) document.getElementById(`swift-${first.name}`)?.focus()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaved(false)
    setFailure(null)
    const invalid = validateSwift(form, t)
    if (Object.keys(invalid).length) return showErrors(invalid)
    setSaving(true)
    try {
      const result = await paymentSettingsApi.saveSwift(toSwiftRequest(form))
      if (result.success && result.data) {
        setSettings(result.data)
        setForm(toSwiftForm(result.data.details))
        setErrors({})
        setSaved(true)
      } else {
        setFailure(t('swift.saveError'))
      }
    } catch (err) {
      const server =
        errorCodeOf(err) === 'VALIDATION_ERROR' ? localizeSwiftErrors(fieldErrorsOf(err), t) : {}
      if (Object.keys(server).length) showErrors(server)
      else setFailure(t('swift.saveError'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {!settings.configured && (
        <p className="m-0 rounded-lg border border-dashed border-(--app-border) px-3 py-2.5 text-sm text-(--app-ink2)">
          {t('swift.notConfigured')}
        </p>
      )}
      {settings.configured && settings.updatedAt && (
        <p className="m-0 text-xs text-(--app-ink2)">
          {t('swift.updated', {
            name: settings.updatedByName ?? '—',
            date: formatUiDate(parseServerDate(settings.updatedAt), t),
          })}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {SWIFT_FIELDS.map(({ name, required, multiline }) => {
          const id = `swift-${name}`
          const error = errors[name]
          const props = {
            id,
            value: form[name],
            required,
            'aria-invalid': !!error,
            'aria-describedby': error ? `${id}-error` : undefined,
            className: `box-border w-full rounded-md border bg-transparent px-3 py-2 font-[inherit] text-sm text-(--app-ink) ${error ? 'border-(--accent-rose)' : 'border-(--app-border)'}`,
          }
          return (
            <div key={name} className={multiline ? 'sm:col-span-2' : undefined}>
              <label htmlFor={id} className="mb-1 block text-[13px] font-semibold">
                {t(`swift.field.${name}`)}{' '}
                {!required && (
                  <span className="font-normal text-(--app-ink2)">{t('swift.optional')}</span>
                )}
              </label>
              {multiline ? (
                <textarea {...props} rows={2} onChange={(e) => set(name, e.target.value)} />
              ) : (
                <input {...props} onChange={(e) => set(name, e.target.value)} />
              )}
              {error && (
                <p id={`${id}-error`} className="mt-1 mb-0 text-xs text-(--accent-rose)">
                  {error}
                </p>
              )}
            </div>
          )
        })}
      </div>
      {failure && (
        <p role="alert" className="m-0 text-sm text-(--accent-rose)">
          {failure}
        </p>
      )}
      {saved && (
        <p role="status" className="m-0 text-sm font-semibold text-(--blue-600)">
          {t('swift.saved')}
        </p>
      )}
      <button
        type="submit"
        disabled={saving}
        className="w-full cursor-pointer self-start rounded-md border-0 bg-(--blue-600) px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60 sm:w-auto"
      >
        {saving ? t('swift.saving') : t('swift.save')}
      </button>
    </form>
  )
}

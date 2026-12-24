import { useEffect, useRef, useState } from 'react'
import type { CustomerCountry } from '../api/types'
import type { TFn } from '../data/i18n'
import { CountryChoice } from './CountryChoice'
import { Button, Dialog } from './ui'

/** US-126: first-time country question. It cannot be dismissed; signing out is the only way past. */
export function CountryModal({
  t,
  onSave,
  onSignOut,
}: {
  t: TFn
  onSave: (country: CustomerCountry) => Promise<void>
  onSignOut: () => Promise<void>
}) {
  const [country, setCountry] = useState<CustomerCountry | null>(null)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  // Start on the question: a focus ring on the first option looks like a preselection.
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  async function submit() {
    if (!country || saving) return
    setSaving(true)
    setFailed(false)
    try {
      await onSave(country)
    } catch {
      setFailed(true)
      setSaving(false)
    }
  }

  return (
    <Dialog
      open
      onClose={() => {}}
      title={t('country.modalTitle')}
      labelledBy="country-modal-title"
    >
      <div className="flex flex-col gap-4">
        <h2
          id="country-modal-title"
          ref={heading}
          tabIndex={-1}
          className="m-0 text-xl font-bold tracking-tight outline-none"
        >
          {t('country.modalTitle')}
        </h2>
        <CountryChoice
          t={t}
          value={country}
          onChange={setCountry}
          hint={t('country.registerHint')}
        />
        {failed && (
          <div role="alert" className="v2-error">
            {t('country.saveFailed')}
          </div>
        )}
        <Button onClick={submit} disabled={!country || saving} className="min-h-11 w-full">
          {saving ? '…' : t('country.confirm')}
        </Button>
        <button
          type="button"
          onClick={onSignOut}
          disabled={saving}
          className="min-h-11 cursor-pointer border-0 bg-transparent text-sm font-semibold text-[var(--app-ink2)] underline"
        >
          {t('country.signOut')}
        </button>
      </div>
    </Dialog>
  )
}

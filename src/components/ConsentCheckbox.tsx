import { useState } from 'react'
import type { TFn } from '../data/i18n'

function PolicyDialog({ t, onClose }: { t: TFn; onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('privacy.title')}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-6"
    >
      <div className="flex max-h-[90vh] w-full max-w-[560px] flex-col rounded-2xl bg-[var(--app-surface)] shadow-2xl">
        <h2 className="m-0 border-b border-[var(--app-border)] px-7 py-5 text-lg font-bold text-[var(--app-ink)]">{t('privacy.title')}</h2>
        <div className="flex-1 overflow-y-auto px-7 py-5 text-sm leading-relaxed text-[var(--app-ink2)]">
          <p className="mb-4 mt-0">{t('privacy.intro')}</p>
          <p className="mb-2.5 mt-0">{t('privacy.purposeTitle')}</p>
          <ul className="mb-4 list-disc pl-5">
            <li className="mb-1.5">{t('privacy.item1')}</li>
            <li>{t('privacy.item2')}</li>
          </ul>
          <p className="m-0">{t('privacy.contact')}</p>
        </div>
        <div className="flex justify-end border-t border-[var(--app-border)] px-7 py-4">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="cursor-pointer rounded-[10px] border border-[var(--app-border)] bg-transparent px-5 py-2.5 text-sm font-medium text-[var(--app-ink2)]"
          >
            {t('consent.close')}
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * US-13 consent control. The label text toggles the box; the policy link (outside the label)
 * opens a read-only policy dialog and does not toggle it.
 */
export function ConsentCheckbox({ id, t, checked, onChange, error, helper, required }: {
  id: string
  t: TFn
  checked: boolean
  onChange: (checked: boolean) => void
  error?: string
  helper?: string
  /** Shows the required asterisk (the form itself blocks submit without consent). */
  required?: boolean
}) {
  const [open, setOpen] = useState(false)
  const msgId = `${id}-msg`
  const message = error || helper
  return (
    <div>
      <div className="flex items-start gap-2 text-[13px] text-[var(--app-ink2)]">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? msgId : undefined}
          className={`mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[var(--blue-600)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue-600)] ${error ? 'outline outline-2 outline-red-600' : ''}`}
        />
        <span>
          <label htmlFor={id} className="cursor-pointer">{t('consent.agree')}</label>{' '}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="cursor-pointer border-none bg-transparent p-0 font-semibold text-[var(--blue-600)] underline"
          >
            {t('consent.policy')}
          </button>
          {required && (
            <span aria-hidden="true" className="ml-0.5 text-red-600">
              *
            </span>
          )}
        </span>
      </div>
      {message && (
        <div
          id={msgId}
          role={error ? 'alert' : undefined}
          className={`mt-1 pl-6 text-xs ${error ? 'text-red-600' : 'text-[var(--app-ink3)]'}`}
        >
          {message}
        </div>
      )}
      {open && <PolicyDialog t={t} onClose={() => setOpen(false)} />}
    </div>
  )
}

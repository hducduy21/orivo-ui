import { useState } from 'react'
import type { TFn } from '../../data/i18n'

/** One bank detail with a copy button; the value stays selectable when the clipboard is blocked. */
export function CopyRow({
  label,
  value,
  copyValue = value,
  strong = false,
  t,
}: {
  label: string
  value: string
  copyValue?: string
  strong?: boolean
  t: TFn
}) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(copyValue)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="flex items-center gap-3 border-t border-v2-line py-2 first:border-t-0">
      <div className="min-w-0 flex-1">
        <dt className="text-v2-xs text-v2-ink3">{label}</dt>
        <dd
          className={`m-0 whitespace-pre-wrap wrap-anywhere tabular-nums text-v2-ink ${strong ? 'text-v2-lg font-bold' : 'text-v2-sm'}`}
        >
          {value}
        </dd>
      </div>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={t('swift.pay.copyAria', { field: label })}
        className="v2-btn v2-btn-secondary shrink-0"
      >
        <span aria-live="polite">{t(copied ? 'swift.pay.copied' : 'swift.pay.copy')}</span>
      </button>
    </div>
  )
}

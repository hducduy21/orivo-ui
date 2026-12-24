import { useId, useState } from 'react'
import { MAX_POINT_RATE } from '../data/continuous'
import type { TFn } from '../data/i18n'
import { amountToInput, formatMoneyInput, invalidAmountKey, parseMoneyInput } from '../data/money'

type Props = {
  currency: string
  /** Rate already sent, if any. */
  pointRate: number | null | undefined
  /** Server suggestion for the first rate. */
  defaultPointRate: number | null | undefined
  busy: boolean
  onSubmit: (pointRate: number, reset: () => void) => void
  t: TFn
}

/** Admin set / re-send of the rate per story point (US-137). */
export function PointRateForm({ currency, pointRate, defaultPointRate, busy, onSubmit, t }: Props) {
  const id = useId()
  // Null until typed, so the stored or suggested value shows even when it arrives after a refetch.
  const [typed, setTyped] = useState<string | null>(null)
  const stored = pointRate ?? defaultPointRate
  const text = typed ?? (stored == null ? '' : amountToInput(stored))
  const parsed = parseMoneyInput(text, currency)
  const error = Number.isNaN(parsed)
    ? invalidAmountKey(currency)
    : parsed !== undefined && parsed <= 0
      ? 'continuous.errors.PRICE_NOT_POSITIVE'
      : parsed !== undefined && parsed > MAX_POINT_RATE
        ? 'continuous.errors.PRICE_OUT_OF_RANGE'
        : null
  const blocked = busy || !parsed || error != null

  return (
    <form
      noValidate
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (!blocked) onSubmit(parsed, () => setTyped(null))
      }}
    >
      <label htmlFor={id} className="block text-[12px] font-semibold text-(--app-ink2)">
        {t('continuous.admin.inputLabel')} *
      </label>
      <div className="flex items-center gap-1.5">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          required
          value={text}
          onChange={(e) => setTyped(formatMoneyInput(e.target.value, currency, text))}
          aria-invalid={error != null}
          aria-describedby={error ? `${id}-error` : undefined}
          className="box-border w-full min-w-0 rounded-lg border border-(--app-border) bg-(--app-bg) px-3 py-2 text-[13.5px] text-(--app-ink) aria-invalid:border-red-600"
        />
        <span className="text-[12.5px] font-semibold text-(--app-ink2)">{currency}</span>
      </div>
      {error && (
        <div id={`${id}-error`} role="alert" className="text-[12.5px] text-red-600">
          {t(error)}
        </div>
      )}
      <button
        type="submit"
        disabled={blocked}
        className="cursor-pointer self-start rounded-[7px] border-0 bg-(--blue-600) px-3 py-1.5 text-[12.5px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        {t(pointRate != null ? 'continuous.admin.update' : 'continuous.admin.send')}
      </button>
    </form>
  )
}

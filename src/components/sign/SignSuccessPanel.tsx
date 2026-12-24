import { Link } from 'react-router-dom'
import type { TFn } from '../../data/i18n'
import { depositOf, formatMoney } from '../../data/money'

type Props = {
  t: TFn
  projectId: string
  /** Project price and currency from the API; the deposit text is simpler without a price. */
  price?: number | null
  currency?: string | null
  /** Continuous development has no deposit (US-137). */
  continuous?: boolean
}

/** Shown after the customer signed: the next step is the 50% deposit. */
export function SignSuccessPanel({ t, projectId, price, currency, continuous }: Props) {
  const next = continuous
    ? t('continuous.sign.successNext')
    : price != null && price > 0
      ? t('sign.successNext', { amount: formatMoney(depositOf(price, currency), currency) })
      : t('sign.successNextNoAmount')
  return (
    <div role="status" className="flex flex-col items-start gap-3.5">
      <span
        aria-hidden="true"
        className="flex h-14 w-14 items-center justify-center rounded-full bg-[#10b981] text-v2-solid"
      >
        <svg
          viewBox="0 0 24 24"
          width="28"
          height="28"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
      <h2 className="m-0 text-[22px] leading-[1.3] font-bold tracking-[-0.02em] text-v2-ink">
        {t('sign.successTitle')}
      </h2>
      <p className="m-0 text-v2-ink2">{next}</p>
      {!continuous && (
        <Link to="/app/payments" className="v2-btn v2-btn-primary no-underline">
          {t('sign.payDeposit')}
        </Link>
      )}
      <Link
        to={`/app/projects/${projectId}`}
        className="inline-flex min-h-11 items-center font-semibold text-v2-blue no-underline hover:underline"
      >
        {t('sign.toProject')}
      </Link>
    </div>
  )
}

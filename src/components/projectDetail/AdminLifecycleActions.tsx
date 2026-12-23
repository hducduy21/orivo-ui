import { useState } from 'react'
import { adminApi } from '../../api/admin'
import type { ProjectDetailResponse } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { currencyOf, formatMoney } from '../../data/money'
import { PROJECT_BALANCE_DUE_DAYS } from '../../data/lifecycle'
import { ActionDialog, primaryButton, secondaryButton } from '../changeRequests/ActionDialog'

interface Props {
  project: ProjectDetailResponse
  t: TFn
  busy: boolean
  /** Runs a mutation; the page reports its error and reloads the project. */
  onRun: (action: () => Promise<unknown>) => void
}

/** Admin actions of a project at HANDOVER: issue the balance invoice (US-122). */
export function AdminLifecycleActions({ project: p, t, busy, onRun }: Props) {
  const [pending, setPending] = useState(false)

  if (p.step !== 'HANDOVER' || p.status !== 'ACTIVE') return null

  const balance = p.projectBalance
  const canIssue = balance != null && !balance.issued
  const amount = balance?.amount

  function confirm() {
    setPending(false)
    onRun(() => adminApi.issueBalanceInvoice(p.id))
  }

  return (
    <div className="flex flex-wrap justify-end gap-2">
      {canIssue && (
        <button
          type="button"
          className={secondaryButton}
          disabled={busy}
          onClick={() => setPending(true)}
        >
          {t('lifecycle.issue')}
        </button>
      )}

      {pending && (
        <ActionDialog title={t('lifecycle.issueTitle')} onDismiss={() => setPending(false)}>
          <p className="m-0 text-left text-[13.5px] text-(--app-ink2)">
            {amount != null && amount > 0 && (
              <>
                {t('lifecycle.handoverInvoice', {
                  amount: formatMoney(amount, currencyOf(p.currency ?? p.budgetCurrency)),
                  days: PROJECT_BALANCE_DUE_DAYS,
                })}{' '}
              </>
            )}
            {t('lifecycle.issueText')}
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" className={secondaryButton} onClick={() => setPending(false)}>
              {t('lifecycle.back')}
            </button>
            <button type="button" className={primaryButton} onClick={confirm}>
              {t('lifecycle.issue')}
            </button>
          </div>
        </ActionDialog>
      )}
    </div>
  )
}

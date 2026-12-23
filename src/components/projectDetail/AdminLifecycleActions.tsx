import { useId, useState } from 'react'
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

type Pending = 'issue' | 'complete'

/** Admin actions of a project at HANDOVER: issue the balance invoice (US-122), complete (US-123). */
export function AdminLifecycleActions({ project: p, t, busy, onRun }: Props) {
  const [pending, setPending] = useState<Pending | null>(null)
  const reasonId = useId()

  if (p.step !== 'HANDOVER' || p.status === 'COMPLETED' || p.status === 'CANCELLED') return null

  const balance = p.projectBalance
  const completion = p.completion
  const paused = p.status === 'PAUSED'
  const canIssue = (p.status === 'ACTIVE' || paused) && balance != null && !balance.issued
  const amount = balance?.amount

  function confirm() {
    const action = pending
    setPending(null)
    onRun(() =>
      action === 'issue' ? adminApi.issueBalanceInvoice(p.id) : adminApi.completeProject(p.id),
    )
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex flex-wrap justify-end gap-2">
        {canIssue && (
          <button
            type="button"
            className={secondaryButton}
            disabled={busy || paused}
            onClick={() => setPending('issue')}
          >
            {t('lifecycle.issue')}
          </button>
        )}
        {completion && (
          <button
            type="button"
            className={primaryButton}
            disabled={busy || paused || !completion.ready}
            aria-describedby={reasonId}
            onClick={() => setPending('complete')}
          >
            {t('lifecycle.complete')}
          </button>
        )}
      </div>
      {completion && (
        <div
          id={reasonId}
          className={`text-right text-[12.5px] ${completion.ready ? 'font-semibold text-emerald-700' : 'text-(--app-ink2)'}`}
        >
          {completion.ready
            ? t('lifecycle.ready')
            : completion.blocker && t(`lifecycle.blocker.${completion.blocker}`)}
        </div>
      )}

      {pending && (
        <ActionDialog
          title={
            pending === 'issue'
              ? t('lifecycle.issueTitle')
              : t('lifecycle.completeTitle', { name: p.name })
          }
          onDismiss={() => setPending(null)}
        >
          <p className="m-0 text-left text-[13.5px] text-(--app-ink2)">
            {pending === 'complete' ? (
              t('lifecycle.completeText')
            ) : (
              <>
                {amount != null && amount > 0 && (
                  <>
                    {t('lifecycle.handoverInvoice', {
                      amount: formatMoney(amount, currencyOf(p.currency ?? p.budgetCurrency)),
                      days: PROJECT_BALANCE_DUE_DAYS,
                    })}{' '}
                  </>
                )}
                {t('lifecycle.issueText')}
              </>
            )}
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" className={secondaryButton} onClick={() => setPending(null)}>
              {t('lifecycle.back')}
            </button>
            <button type="button" className={primaryButton} onClick={confirm}>
              {pending === 'issue' ? t('lifecycle.issue') : t('lifecycle.complete')}
            </button>
          </div>
        </ActionDialog>
      )}
    </div>
  )
}

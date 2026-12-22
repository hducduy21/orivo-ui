import { useRef, useState } from 'react'
import { adminLeadsApi } from '../../api/leads'
import type { ApiResult, ProjectLeadDetail } from '../../api/types'
import { errorCodeOf, fieldErrorsOf } from '../../data/authRules'
import type { TFn } from '../../data/i18n'
import { parseServerDate } from '../../data/serverDate'
import { formatUiDate } from '../../data/utils'
import { ActionDialog, primaryButton, secondaryButton } from '../changeRequests/ActionDialog'
import { Button, Card } from '../shared'
import { LeadEmail } from './LeadEmail'
import { inputClass } from './leadControls'

type Confirm = 'regenerate' | 'revoke'

/** Share link of an open lead (US-103). */
export function LeadSharePanel({
  lead,
  t,
  onChanged,
  onConflict,
  onFix,
}: {
  lead: ProjectLeadDetail
  t: TFn
  onChanged: (next: ProjectLeadDetail) => void
  /** Returns true when the error means the lead is closed and the page took over. */
  onConflict: (err: unknown) => boolean
  /** Open the form on a missing field. */
  onFix: (field: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [missing, setMissing] = useState<string[]>([])
  const [error, setError] = useState('')
  const [copy, setCopy] = useState<'copied' | 'copyFailed' | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const { state, url, expiresAt } = lead.link
  const hasLink = state === 'ACTIVE' || state === 'EXPIRED'

  async function run(action: (id: string) => Promise<ApiResult<ProjectLeadDetail>>) {
    setConfirm(null)
    setBusy(true)
    setError('')
    setMissing([])
    setCopy(null)
    try {
      const result = await action(lead.id)
      if (!result.success || !result.data) throw new Error(result.message)
      onChanged(result.data)
    } catch (err) {
      if (errorCodeOf(err) === 'PROJECT_LEAD_INCOMPLETE')
        setMissing(Object.keys(fieldErrorsOf(err)))
      else if (!onConflict(err)) setError(t('leads.share.failed'))
    } finally {
      setBusy(false)
    }
  }

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(url ?? '')
      setCopy('copied')
    } catch {
      input.current?.select()
      setCopy('copyFailed')
    }
  }

  const date = expiresAt ? formatUiDate(parseServerDate(expiresAt), t) : ''

  return (
    <Card pad={20}>
      <section aria-label={t('leads.share.title')} className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="m-0 text-[15px] font-bold text-(--app-ink)">{t('leads.share.title')}</h3>
          <span className="rounded-full border border-(--app-border) px-2.5 py-0.5 text-[12px] font-semibold text-(--app-ink2)">
            {t(`leads.share.state.${state}`)}
          </span>
        </div>
        {!hasLink && (
          <>
            <p className="m-0 text-[13.5px] text-(--app-ink2)">
              {t(state === 'REVOKED' ? 'leads.share.revoked' : 'leads.share.none')}
            </p>
            <div>
              <Button size="sm" disabled={busy} onClick={() => run(adminLeadsApi.createLink)}>
                {t('leads.share.create')}
              </Button>
            </div>
          </>
        )}
        {hasLink && (
          <>
            <div className="flex flex-wrap gap-2">
              <input
                ref={input}
                readOnly
                aria-label={t('leads.share.url')}
                className={`${inputClass} min-w-0 flex-1`}
                value={url ?? ''}
                onFocus={(e) => e.target.select()}
              />
              <Button size="sm" onClick={copyUrl}>
                {t('leads.share.copy')}
              </Button>
            </div>
            <div role="status" className="text-[12.5px] text-(--app-ink2)">
              {copy && t(`leads.share.${copy}`)}
            </div>
            {date && (
              <p
                className={`m-0 text-[13px] ${state === 'EXPIRED' ? 'text-red-600' : 'text-(--app-ink2)'}`}
              >
                {t(state === 'EXPIRED' ? 'leads.share.expired' : 'leads.share.expires', { date })}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                kind="secondary"
                disabled={busy}
                onClick={() => run(adminLeadsApi.renewLink)}
              >
                {t('leads.share.renew')}
              </Button>
              <Button
                size="sm"
                kind="secondary"
                disabled={busy}
                onClick={() => setConfirm('regenerate')}
              >
                {t('leads.share.regenerate')}
              </Button>
              <Button
                size="sm"
                kind="secondary"
                disabled={busy}
                onClick={() => setConfirm('revoke')}
              >
                {t('leads.share.revoke')}
              </Button>
            </div>
          </>
        )}
        <LeadEmail lead={lead} t={t} onChanged={onChanged} onConflict={onConflict} />
        {missing.length > 0 && (
          <div role="alert" className="text-[13px] text-red-600">
            {t('leads.share.incomplete')}
            <ul className="m-0 mt-1 list-disc pl-5">
              {missing.map((field) => (
                <li key={field}>
                  <button
                    type="button"
                    className="cursor-pointer font-semibold underline"
                    onClick={() => onFix(field)}
                  >
                    {t(`leads.field.${field}`)}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {error && (
          <div role="alert" className="text-[13px] text-red-600">
            {error}
          </div>
        )}
      </section>
      {confirm && (
        <ActionDialog title={t(`leads.share.${confirm}Title`)} onDismiss={() => setConfirm(null)}>
          <p className="m-0 text-[13.5px] text-(--app-ink2)">{t(`leads.share.${confirm}Text`)}</p>
          <div className="flex justify-end gap-2">
            <button type="button" className={secondaryButton} onClick={() => setConfirm(null)}>
              {t('leads.discard')}
            </button>
            <button
              type="button"
              className={primaryButton}
              onClick={() =>
                run(confirm === 'revoke' ? adminLeadsApi.revokeLink : adminLeadsApi.regenerateLink)
              }
            >
              {t('leads.share.confirm')}
            </button>
          </div>
        </ActionDialog>
      )}
    </Card>
  )
}

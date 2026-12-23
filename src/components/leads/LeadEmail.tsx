import { useState } from 'react'
import axios from 'axios'
import { adminLeadsApi } from '../../api/leads'
import type { ProjectLeadDetail } from '../../api/types'
import { errorCodeOf, fieldErrorsOf } from '../../data/authRules'
import type { TFn } from '../../data/i18n'
import { parseServerDate } from '../../data/serverDate'
import { formatUiDate } from '../../data/utils'
import { ActionDialog, primaryButton, secondaryButton } from '../changeRequests/ActionDialog'
import { Button } from '../shared'
import { inputClass } from './leadControls'

/** "Send email" of the share panel (US-104). */
export function LeadEmail({
  lead,
  t,
  onChanged,
  onConflict,
}: {
  lead: ProjectLeadDetail
  t: TFn
  onChanged: (next: ProjectLeadDetail) => void
  onConflict: (err: unknown) => boolean
}) {
  const [open, setOpen] = useState(false)
  // US-127: a GLOBAL lead preselects English until the admin picks a language.
  const [chosenLanguage, setLanguage] = useState<'vi' | 'en' | null>(null)
  const language = chosenLanguage ?? (lead.country === 'GLOBAL' ? 'en' : 'vi')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const missing = (['name', 'description'] as const).filter((k) => !lead[k]?.trim())
  const reason = !lead.contactEmail
    ? t('leads.email.needEmail')
    : missing.length
      ? t('leads.email.needFields', {
          fields: missing.map((k) => t(`leads.field.${k}`)).join(', '),
        })
      : ''

  async function send() {
    setOpen(false)
    setBusy(true)
    setError('')
    try {
      const result = await adminLeadsApi.sendEmail(lead.id, language)
      if (!result.success || !result.data) throw new Error(result.message)
      onChanged(result.data)
    } catch (err) {
      const response = axios.isAxiosError(err) ? err.response : undefined
      const code = errorCodeOf(err)
      if (response?.status === 429)
        setError(t('leads.email.throttled', { n: Number(response.headers['retry-after']) || 60 }))
      else if (code === 'MAIL_NOT_AVAILABLE') setError(t('leads.email.notAvailable'))
      else if (code === 'PROJECT_LEAD_INCOMPLETE')
        setError(
          t('leads.email.needFields', {
            fields: Object.keys(fieldErrorsOf(err))
              .map((k) => t(`leads.field.${k}`))
              .join(', '),
          }),
        )
      else if (!onConflict(err)) setError(t('leads.email.failed'))
    } finally {
      setBusy(false)
    }
  }

  const sent = lead.lastEmailedAt ? parseServerDate(lead.lastEmailedAt) : null
  const last =
    lead.lastEmailStatus &&
    t(sent ? 'leads.email.lastAt' : 'leads.email.last', {
      status: t(`leads.email.status.${lead.lastEmailStatus}`),
      time: sent
        ? `${formatUiDate(sent, t)} ${sent.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
        : '',
    })

  return (
    <div className="flex flex-col gap-1.5 border-t border-(--app-border) pt-3">
      <div>
        <Button size="sm" disabled={busy || !!reason} onClick={() => setOpen(true)}>
          {t('leads.email.send')}
        </Button>
      </div>
      {reason && <p className="m-0 text-[12.5px] text-(--app-ink2)">{reason}</p>}
      {last && <p className="m-0 text-[13px] text-(--app-ink2)">{last}</p>}
      {error && (
        <div role="alert" className="text-[13px] text-red-600">
          {error}
        </div>
      )}
      {open && (
        <ActionDialog title={t('leads.email.title')} onDismiss={() => setOpen(false)}>
          <p className="m-0 text-[13.5px] break-all text-(--app-ink)">
            {t('leads.email.to', { email: lead.contactEmail ?? '' })}
          </p>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-(--app-ink2)">
            {t('leads.email.language')}
            <select
              className={inputClass}
              value={language}
              onChange={(e) => setLanguage(e.target.value as 'vi' | 'en')}
            >
              <option value="vi">Tiếng Việt</option>
              <option value="en">English</option>
            </select>
          </label>
          <p className="m-0 text-[13px] text-(--app-ink2)">{t('leads.email.hint')}</p>
          <div className="flex justify-end gap-2">
            <button type="button" className={secondaryButton} onClick={() => setOpen(false)}>
              {t('leads.discard')}
            </button>
            <button type="button" className={primaryButton} onClick={send}>
              {t('leads.email.confirm')}
            </button>
          </div>
        </ActionDialog>
      )}
    </div>
  )
}

import type { EmailLanguage, NotificationPreferenceResponse } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { useNotificationPreferences } from '../../hooks/useNotificationPreferences'
import { Button, Card, Select, Switch } from '../ui'

type SwitchKey = Exclude<keyof NotificationPreferenceResponse, 'emailLanguage'>

const CATEGORIES: { key: string; inApp: SwitchKey; email: SwitchKey; emailLocked?: boolean }[] = [
  { key: 'progress', inApp: 'stageChanges', email: 'stageChangesEmail' },
  { key: 'payments', inApp: 'paymentReceipts', email: 'paymentReceiptsEmail' },
  // Chat email cannot be turned off (openapi note): shown ON and non-editable.
  { key: 'messages', inApp: 'teamMessages', email: 'teamMessagesEmail', emailLocked: true },
  { key: 'product', inApp: 'productUpdates', email: 'productUpdatesEmail' },
]

// Phones (<= 820px) keep the switches in aligned columns too.
const COLUMNS =
  'sm:grid sm:grid-cols-[minmax(0,1fr)_72px_72px] sm:items-center sm:gap-3 compact:grid compact:grid-cols-[minmax(0,1fr)_52px_52px] compact:items-center compact:gap-2'

/** Notification preferences table and email language of the customer Settings (UI v2, US-84). */
export function CustomerNotificationPreferences({ t, email }: { t: TFn; email: string }) {
  const { values, loading, failed, refetch, dirty, saveState, languageRejected, change, save } =
    useNotificationPreferences()
  const disabled = !values || saveState === 'saving'

  function cell(key: SwitchKey, category: string, channel: 'inApp' | 'email', locked = false) {
    const channelName = t(`set.pref.${channel}`)
    const label = `${category}: ${channelName}`
    return (
      <div className="flex items-center gap-2 sm:justify-center compact:justify-center">
        <Switch
          aria-label={label}
          label={null}
          checked={locked ? true : (values?.[key] ?? false)}
          onChange={() => change({ [key]: !values?.[key] })}
          disabled={disabled || locked}
        />
        <span aria-hidden="true" className="text-[13px] text-(--v2-ink3) sm:hidden compact:hidden">
          {channelName}
        </span>
      </div>
    )
  }

  return (
    <Card padded className="p-[30px]">
      <h2 className="m-0 mb-[18px] text-lg font-bold text-(--v2-ink)">{t('set.notifPrefs')}</h2>

      {failed && !loading && (
        <div role="alert" className="v2-error mb-3 flex flex-wrap items-center gap-3">
          <span>{t('set.notifLoadFailed')}</span>
          <Button variant="secondary" onClick={refetch}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      {loading && (
        <div role="status" className="v2-hint mb-3">
          {t('set.notifLoading')}
        </div>
      )}

      <div
        aria-hidden="true"
        className={`hidden pb-3 text-[13px] compact:wrap-anywhere text-(--v2-ink3) ${COLUMNS}`}
      >
        <span>{t('set.pref.category')}</span>
        <span className="text-center">{t('set.pref.inApp')}</span>
        <span className="text-center">{t('set.pref.email')}</span>
      </div>

      {CATEGORIES.map((c) => {
        const name = t(`set.pref.${c.key}.l`)
        return (
          <div key={c.key} className={`border-t border-(--v2-line) py-4 ${COLUMNS}`}>
            <div className="min-w-0">
              <div className="font-semibold text-(--v2-ink)">{name}</div>
              <div className="text-[13px] text-(--v2-ink3)">{t(`set.pref.${c.key}.d`)}</div>
            </div>
            <div className="mt-3 flex gap-6 sm:contents compact:contents">
              {cell(c.inApp, name, 'inApp')}
              {cell(c.email, name, 'email', c.emailLocked)}
            </div>
          </div>
        )
      })}

      <div className="max-w-80 border-t border-(--v2-line) pt-5">
        <Select
          label={t('set.pref.language')}
          value={values?.emailLanguage ?? 'vi'}
          disabled={disabled}
          onChange={(e) => change({ emailLanguage: e.target.value as EmailLanguage })}
          error={languageRejected ? t('set.pref.languageInvalid') : undefined}
        >
          {/* Language names stay in their own language. */}
          <option value="vi">Tiếng Việt</option>
          <option value="en">English</option>
        </Select>
      </div>
      <p className="mt-2 mb-[22px] text-[13px] wrap-anywhere text-(--v2-ink3)">
        {t('set.pref.languageHelp', { email })}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => void save()} disabled={disabled || !dirty}>
          {saveState === 'saving' ? t('set.pref.saving') : t('set.savePrefs')}
        </Button>
        {saveState === 'saved' && (
          <span role="status" className="text-(--v2-okink)">
            {t('common.saved')}
          </span>
        )}
        {saveState === 'error' && (
          <span role="alert" className="v2-error">
            {t('common.saveFailed')}
          </span>
        )}
      </div>
    </Card>
  )
}

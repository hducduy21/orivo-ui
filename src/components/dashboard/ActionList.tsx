import { Link } from 'react-router-dom'
import type { ActionItem } from '../../data/dashboardActions'
import type { TFn } from '../../data/i18n'
import { notificationText } from '../../data/notificationContent'
import { ActionIcon } from './ActionIcon'

/** "Needs your attention" card (warning tone). Renders nothing without items. */
export function ActionList({ t, items }: { t: TFn; items: ActionItem[] }) {
  if (items.length === 0) return null
  return (
    <section
      aria-labelledby="dash-actions"
      className="v2-card overflow-hidden border-(--v2-warnline) bg-(--v2-warnbg)"
    >
      <h2 id="dash-actions" className="px-6 pt-[18px] pb-3.5 compact:px-4 text-lg font-bold tracking-[-0.02em]">
        {t('dashboard.actions')}
      </h2>
      <ul className="m-0 list-none p-0">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-(--v2-warnline) px-6 py-4 compact:px-4 compact:py-3.5"
          >
            <span
              aria-hidden="true"
              className="hidden size-10 flex-none items-center justify-center rounded-full bg-(--v2-warntint) text-lg text-(--v2-warnink) compact:flex"
            >
              <ActionIcon kind={item.kind} />
            </span>
            <div className="min-w-[240px] flex-1 wrap-anywhere compact:min-w-0 compact:flex-[1_1_180px]">
              <div className="font-semibold">
                {t(`dashboard.action.${item.kind}.title`, { p: item.projectName })}
              </div>
              <div className="text-[13px] text-(--v2-ink2)">
                {item.source
                  ? notificationText(item.source, t).body
                  : t(`dashboard.action.${item.kind}.desc`, { code: item.code ?? '' })}
              </div>
            </div>
            <Link to={item.to} className="v2-btn v2-btn-solid">
              {t(`dashboard.action.${item.kind}.cta`)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

import type { ReactNode } from 'react'
import type { ProjectInviteProject } from '../api/types'
import { SafeLink } from '../components/leads/SafeLink'
import { SpecList } from '../components/leads/SpecList'
import { Card } from '../components/shared'
import type { TFn } from '../data/i18n'
import { formatMoney } from '../data/money'
import { featureLabel } from '../data/projectOptions'
import { getTypeLabel } from '../data/utils'

/** The public view of a shared project. Only filled fields are shown. */
export function InviteProject({ project: p, t }: { project: ProjectInviteProject; t: TFn }) {
  const f = (key: string) => t(`leads.field.${key}`)
  const link = (value?: string | null) => value && <SafeLink value={value} />
  const contact = [p.contactName, p.contactEmailMasked, p.contactPhoneMasked]
    .filter(Boolean)
    .join(' · ')
  const rows: [string, ReactNode][] = [
    [f('type'), getTypeLabel(p.type, t)],
    [f('description'), p.description],
    [f('timeline'), p.timeline && t(`newp_extra.timelines.${p.timeline}.l`)],
    [f('budget'), p.budget != null && formatMoney(p.budget, p.budgetCurrency)],
    [f('currentWebsiteUrl'), link(p.currentWebsiteUrl)],
    [f('styleDescription'), p.styleDescription],
    [f('styleReferenceUrl'), link(p.styleReferenceUrl)],
    [f('expectedUsers'), p.expectedUsers],
    [f('contractType'), p.contractType && t(`newp_extra.contracts.${p.contractType}.l`)],
    [f('nda'), p.nda && t('leads.yes')],
    [f('entityType'), p.entityType && t(`newp_extra.entityTypes.${p.entityType}.l`)],
    [f('entityName'), p.entityName],
    [f('designLink'), link(p.designLink)],
    [f('documentsLink'), link(p.documentsLink)],
    [t('leads.invite.contact'), contact],
  ]
  return (
    <Card pad={20}>
      <h2 className="m-0 mb-3.5 text-[19px] font-bold break-words text-(--app-ink)">{p.name}</h2>
      <dl className="m-0 flex flex-col gap-3">
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[12px] font-semibold text-(--app-ink2)">{label}</dt>
              <dd className="m-0 text-[14px] break-words whitespace-pre-wrap text-(--app-ink)">
                {value}
              </dd>
            </div>
          ))}
      </dl>
      {p.features.length > 0 && (
        <div className="mt-3.5">
          <div className="text-[12px] font-semibold text-(--app-ink2)">{f('features')}</div>
          <ul className="m-0 mt-1 list-disc pl-5 text-[14px] text-(--app-ink)">
            {p.features.map((x) => (
              <li key={x} className="break-words">
                {featureLabel(x, t)}
              </li>
            ))}
          </ul>
        </div>
      )}
      {p.featureSpecs.length > 0 && <SpecList kind="featureSpecs" entries={p.featureSpecs} t={t} />}
      {p.nonFunctional.length > 0 && (
        <SpecList kind="nonFunctional" entries={p.nonFunctional} t={t} />
      )}
    </Card>
  )
}

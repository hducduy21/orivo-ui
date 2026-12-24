import type { ReactNode } from 'react'
import type { ProjectLeadDetail } from '../../api/types'
import type { TFn } from '../../data/i18n'
import { LINK_KEYS } from '../../data/leadForm'
import { formatMoney } from '../../data/money'
import { featureLabel } from '../../data/projectOptions'
import { getTypeLabel } from '../../data/utils'
import { Card } from '../shared'
import { SafeLink } from './SafeLink'
import { SpecList } from './SpecList'

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card pad={20}>
      <section>
        <h3 className="m-0 mb-3.5 text-[15px] font-bold text-(--app-ink)">{title}</h3>
        {children}
      </section>
    </Card>
  )
}

function Rows({ rows, t }: { rows: [string, ReactNode][]; t: TFn }) {
  return (
    <dl className="m-0 grid grid-cols-1 gap-3 sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-[12px] font-semibold text-(--app-ink2)">{label}</dt>
          <dd className="m-0 text-[13.5px] break-words whitespace-pre-wrap text-(--app-ink)">
            {value || <span className="text-(--app-ink3)">{t('leads.none')}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** All stored data of a lead, read only, including internal notes. */
export function LeadData({ lead, t }: { lead: ProjectLeadDetail; t: TFn }) {
  const f = (key: string) => t(`leads.field.${key}`)
  return (
    <>
      <Block title={t('leads.section.contact')}>
        <Rows
          t={t}
          rows={[
            [f('contactName'), lead.contactName],
            [f('contactEmail'), lead.contactEmail],
            [f('contactPhone'), lead.contactPhone],
            [f('internalNotes'), lead.internalNotes],
          ]}
        />
      </Block>
      <Block title={t('leads.section.project')}>
        <Rows
          t={t}
          rows={[
            [f('name'), lead.name],
            [f('type'), getTypeLabel(lead.type, t)],
            [f('description'), lead.description],
            [f('country'), t(`country.${lead.country ?? 'VIETNAM'}`)],
            [f('timeline'), lead.timeline && t(`newp_extra.timelines.${lead.timeline}.l`)],
            [f('budget'), lead.budget != null && formatMoney(lead.budget, lead.budgetCurrency)],
            [
              f('currentWebsiteUrl'),
              lead.currentWebsiteUrl && <SafeLink value={lead.currentWebsiteUrl} />,
            ],
            [f('styleDescription'), lead.styleDescription],
            [
              f('styleReferenceUrl'),
              lead.styleReferenceUrl && <SafeLink value={lead.styleReferenceUrl} />,
            ],
            [f('expectedUsers'), lead.expectedUsers],
          ]}
        />
      </Block>
      <Block title={t('leads.section.features')}>
        {lead.features.length === 0 ? (
          <p className="m-0 text-[13px] text-(--app-ink3)">{t('leads.none')}</p>
        ) : (
          <ul className="m-0 list-disc pl-5 text-[13.5px] text-(--app-ink)">
            {lead.features.map((x) => (
              <li key={x}>{featureLabel(x, t)}</li>
            ))}
          </ul>
        )}
        <SpecList kind="featureSpecs" entries={lead.featureSpecs} t={t} />
        <SpecList kind="nonFunctional" entries={lead.nonFunctional} t={t} />
      </Block>
      <Block title={t('leads.section.entity')}>
        <Rows
          t={t}
          rows={[
            [f('entityType'), lead.entityType && t(`newp_extra.entityTypes.${lead.entityType}.l`)],
            [f('entityName'), lead.entityName],
            [f('entityUserPosition'), lead.entityUserPosition],
            [f('entityPhone'), lead.entityPhone],
            [f('entityEmail'), lead.entityEmail],
            [f('entityAddress'), lead.entityAddress],
            [f('entityTaxId'), lead.entityTaxId],
            [f('entityTimezone'), lead.entityTimezone],
          ]}
        />
      </Block>
      <Block title={t('leads.section.contract')}>
        <Rows
          t={t}
          rows={[
            [
              f('contractType'),
              lead.contractType && t(`newp_extra.contracts.${lead.contractType}.l`),
            ],
            [f('nda'), lead.nda ? t('leads.yes') : t('leads.no')],
          ]}
        />
      </Block>
      <Block title={t('leads.section.links')}>
        <Rows
          t={t}
          rows={LINK_KEYS.map((key) => [
            f(key),
            lead.links?.[key] && <SafeLink value={lead.links[key]} />,
          ])}
        />
      </Block>
    </>
  )
}

import type { ReactNode } from 'react'
import type { ProjectInviteProject } from '../api/types'
import { SafeLink } from '../components/leads/SafeLink'
import { Ico } from '../components/shared'
import type { TFn } from '../data/i18n'
import { formatMoney } from '../data/money'
import { featureLabel } from '../data/projectOptions'
import { SPEC_FIELDS, type SpecKind } from '../data/projectSpecs'
import { getTypeLabel } from '../data/utils'

type Row = [string, ReactNode]

/** The public view of a shared project. Only filled fields and sections are shown. */
export function InviteProject({ project: p, t }: { project: ProjectInviteProject; t: TFn }) {
  const f = (key: string) => t(`leads.field.${key}`)
  const link = (value?: string | null) => value && <SafeLink value={value} />
  const filled = (rows: Row[]) => rows.filter(([, value]) => value)

  const facts = filled([
    [f('type'), getTypeLabel(p.type, t)],
    [f('timeline'), p.timeline && t(`newp_extra.timelines.${p.timeline}.l`)],
    [f('budget'), p.budget != null && formatMoney(p.budget, p.budgetCurrency)],
    [f('expectedUsers'), p.expectedUsers],
    [f('contractType'), p.contractType && t(`newp_extra.contracts.${p.contractType}.l`)],
    [f('nda'), p.nda && t('leads.yes')],
    [f('entityType'), p.entityType && t(`newp_extra.entityTypes.${p.entityType}.l`)],
    [f('entityName'), p.entityName],
  ])
  const links = filled([
    [f('styleDescription'), p.styleDescription],
    [f('currentWebsiteUrl'), link(p.currentWebsiteUrl)],
    [f('styleReferenceUrl'), link(p.styleReferenceUrl)],
    [f('designLink'), link(p.designLink)],
    [f('documentsLink'), link(p.documentsLink)],
  ])
  const contact = [p.contactName, p.contactEmailMasked, p.contactPhoneMasked].filter(Boolean)

  return (
    <>
      <Section title={t('leads.invite.overview')}>
        {p.description && (
          <div className="inv-description">
            <h3>{f('description')}</h3>
            <p>{p.description}</p>
          </div>
        )}
        <Rows rows={facts} className="inv-facts" />
      </Section>
      {(p.features.length > 0 || p.featureSpecs.length > 0) && (
        <Section title={t('leads.invite.featuresTitle')}>
          {p.features.length > 0 && (
            <ul className="inv-features">
              {p.features.map((x) => (
                <li key={x}>
                  <Ico.check />
                  <span>{featureLabel(x, t)}</span>
                </li>
              ))}
            </ul>
          )}
          {p.featureSpecs.length > 0 && (
            <Specs kind="featureSpecs" entries={p.featureSpecs} t={t} />
          )}
        </Section>
      )}
      {p.nonFunctional.length > 0 && (
        <Section title={t('specs.nonFunctional.title')}>
          <Specs kind="nonFunctional" entries={p.nonFunctional} t={t} />
        </Section>
      )}
      {links.length > 0 && (
        <Section title={t('leads.invite.designLinks')}>
          <Rows rows={links} className="inv-links" />
        </Section>
      )}
      {contact.length > 0 && (
        <Section title={t('leads.invite.contact')}>
          <ul className="inv-contact">
            {contact.map((value) => (
              <li key={value}>{value}</li>
            ))}
          </ul>
        </Section>
      )}
    </>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="inv-card">
      <h2>{title}</h2>
      {children}
    </section>
  )
}

function Rows({ rows, className }: { rows: Row[]; className: string }) {
  if (rows.length === 0) return null
  return (
    <dl className={className}>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function Specs({ kind, entries, t }: { kind: SpecKind; entries: readonly object[]; t: TFn }) {
  const [title, ...texts] = SPEC_FIELDS[kind]
  return (
    <ol className="inv-specs">
      {(entries as Record<string, string | null>[]).map((entry, i) => (
        <li key={i}>
          <span className="inv-num" aria-hidden="true">
            {i + 1}
          </span>
          <div>
            <h3>{entry[title]}</h3>
            <Rows
              rows={texts
                .filter((name) => entry[name])
                .map((name) => [t(`specs.fields.${name}`), entry[name]])}
              className="inv-spec-rows"
            />
          </div>
        </li>
      ))}
    </ol>
  )
}

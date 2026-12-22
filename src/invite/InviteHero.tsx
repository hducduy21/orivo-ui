import type { ReactNode } from 'react'
import type { ProjectInviteProject } from '../api/types'
import type { TFn } from '../data/i18n'
import { getTypeLabel } from '../data/utils'
import { TYPE_ICON } from '../landing/home/homeCopy'
import { SvgPath } from '../landing/home/SvgPath'

/** Welcome, project name and type, and the actions passed as children. */
export function InviteHero({
  project,
  validUntil,
  t,
  children,
}: {
  project: ProjectInviteProject
  validUntil: string | null
  t: TFn
  children: ReactNode
}) {
  return (
    <section className="inv-hero">
      <div className="inv-wrap">
        <p className="inv-eyebrow">{t('leads.invite.heading')}</p>
        <h1>{project.name}</h1>
        <p className="inv-type">
          <SvgPath d={TYPE_ICON[project.type] ?? TYPE_ICON.OTHER} size={16} width={2} />
          {getTypeLabel(project.type, t)}
        </p>
        <p className="inv-intro">{t('leads.invite.intro')}</p>
        {children}
        {validUntil && <p className="inv-valid">{validUntil}</p>}
      </div>
    </section>
  )
}

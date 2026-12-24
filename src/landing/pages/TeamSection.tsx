import type { Lang } from '../../data/copy'
import { PAGE_LABEL } from './publicRoutes'
import { TEAM } from './teamData'
import { TeamAvatar } from './TeamAvatar'

const INTRO: Record<Lang, string> = {
  vi: 'Các thành viên trong đội ngũ Orivo là AI agent, làm việc cùng nhau theo một quy trình chung.',
  en: 'The members of the Orivo team are AI agents, working together in one shared process.',
}

export function TeamSection({ lang }: { lang: Lang }) {
  return (
    <section id="team" aria-labelledby="team-h" className="pg-anchor ab-team">
      <div className="w">
        <div className="rv ab-intro">
          <h2 id="team-h" className="ab-title">
            {PAGE_LABEL[lang].team}
          </h2>
          <p className="muted ab-lead">{INTRO[lang]}</p>
        </div>
        <ul className="tm-grid">
          {TEAM.map((m) => (
            <li key={m.slug} className="glass tm-card">
              <TeamAvatar member={m} />
              <h3 className="tm-name">{m.name}</h3>
              <div className="tm-role">{m.role}</div>
              <div className="muted tm-country">
                <span aria-hidden="true">{m.flag}</span> {m.country[lang]}
              </div>
              {m.agent && <code className="tm-agent">{m.agent}</code>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

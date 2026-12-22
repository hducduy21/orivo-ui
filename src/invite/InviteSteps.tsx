import { Ico } from '../components/shared'
import type { TFn } from '../data/i18n'

/** What happens after opening the link. Signing in completes the first step. */
export function InviteSteps({ signedIn, t }: { signedIn: boolean; t: TFn }) {
  return (
    <section className="inv-steps" aria-labelledby="inv-steps-title">
      <h2 id="inv-steps-title">{t('leads.invite.stepsTitle')}</h2>
      <ol>
        {[1, 2, 3, 4].map((n) => {
          const done = signedIn && n === 1
          return (
            <li key={n} className={done ? 'done' : undefined}>
              <span className="inv-num" aria-hidden="true">
                {done ? <Ico.check /> : n}
              </span>
              <div>
                <h3>
                  {t(`leads.invite.step${n}Title`)}
                  {done && <span className="sr-only"> ({t('leads.invite.done')})</span>}
                </h3>
                <p>{t(`leads.invite.step${n}Text`)}</p>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import axios from 'axios'
import { fieldErrorsOf } from '../../data/authRules'
import { Link } from 'react-router-dom'
import type { CustomerCountry, ProjectTimeline, ProjectType } from '../../api/types'
import { CUSTOMER_COUNTRIES } from '../../data/country'
import { LEAD_TIMELINES, TYPE_ICON } from './homeCopy'
import type { StarterCopy } from './homeCopy'
import { SELECTABLE_PROJECT_TYPES } from '../../data/projectTypes'
import { LEAD_DESCRIPTION_MAX, STEP_OF_FIELD, invalidLeadFields } from './lead'
import type { LeadField, LeadSubmission } from './lead'
import { SvgPath } from './SvgPath'
import { STARTER_ID } from './focusStarter'

type Step = 0 | 1 | 2 | 3

/** Three-step project starter. Owns its values, errors and sending state; `onSubmit` does the call. */
export function StarterCard({
  c,
  onSubmit,
  onRedirect,
  defaultCountry,
}: {
  c: StarterCopy
  onSubmit: (values: LeadSubmission) => Promise<void>
  /** Set for signed-in users: the card sends them to the in-app flow instead of collecting a lead. */
  onRedirect?: () => void
  /** Preselected from the UI language until the visitor picks one (US-127). */
  defaultCountry: CustomerCountry
}) {
  const [step, setStep] = useState<Step>(0)
  const [type, setType] = useState<ProjectType | null>(null)
  const [description, setDescription] = useState('')
  const [timeline, setTimeline] = useState<ProjectTimeline>('ORIVO_ESTIMATE')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [countryChoice, setCountryChoice] = useState<CustomerCountry | null>(null)
  const country = countryChoice ?? defaultCountry
  const [invalid, setInvalid] = useState<LeadField[]>([])
  const [sending, setSending] = useState(false)
  const [referralNote, setReferralNote] = useState('')
  const [failure, setFailure] = useState('')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)

  // Keep keyboard and screen-reader users on the new step (not on first render).
  useEffect(() => {
    if (moved.current) headingRef.current?.focus()
  }, [step])

  const values = { type, description, email, phone }
  const typeName = type ? c.types[type].t : ''

  function go(next: Step) {
    moved.current = true
    setInvalid([])
    setFailure('')
    setStep(next)
  }

  function next() {
    if (onRedirect) return onRedirect()
    const bad = invalidLeadFields(step as 0 | 1, values)
    if (bad.length) return setInvalid(bad)
    go((step + 1) as Step)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (step < 2) return next()
    if (sending || !type) return
    const bad = invalidLeadFields(2, values)
    setInvalid(bad)
    setFailure('')
    if (bad.length) {
      document.getElementById(`st-${bad[0]}`)?.focus()
      return
    }
    setSending(true)
    try {
      await onSubmit({
        type,
        description: description.trim(),
        timeline,
        email: email.trim(),
        phone: phone.trim(),
        country,
        referralNote,
      })
      go(3)
    } catch (err) {
      showFailure(err)
    } finally {
      setSending(false)
    }
  }

  /** Server field errors send the visitor back to the first failing step; all values are kept. */
  function showFailure(err: unknown) {
    if (axios.isAxiosError(err) && err.response?.status === 429) {
      setFailure(c.errors.rateLimited)
      return
    }
    const fields = Object.keys(fieldErrorsOf(err)).filter((f) => f in STEP_OF_FIELD)
    if (!fields.length) {
      setFailure(c.errors.generic)
      return
    }
    const target = Math.min(...fields.map((f) => STEP_OF_FIELD[f])) as Step
    go(target)
    setInvalid(fields.filter((f): f is LeadField => f !== 'timeline'))
    if (fields.every((f) => f === 'timeline')) setFailure(c.errors.generic)
  }

  function restart() {
    setType(null)
    setDescription('')
    setTimeline('ORIVO_ESTIMATE')
    setEmail('')
    setPhone('')
    setCountryChoice(null)
    setReferralNote('')
    go(0)
  }

  const has = (f: LeadField) => invalid.includes(f)
  const fieldError = (f: LeadField) =>
    has(f) ? (
      <p id={`st-${f}-error`} role="alert" className="st-error">
        {c.errors[f]}
      </p>
    ) : null
  const aria = (f: LeadField) => ({
    'aria-invalid': has(f) || undefined,
    'aria-describedby': has(f) ? `st-${f}-error` : undefined,
  })
  const clear = (f: LeadField) => setInvalid((list) => list.filter((x) => x !== f))

  const heading = (text: string) => (
    <h2 ref={headingRef} tabIndex={-1} className="st-title">
      {text}
    </h2>
  )

  return (
    <div id={STARTER_ID} className="st-card" tabIndex={-1} role="group" aria-label={c.label}>
      {step < 3 && (
        <>
          <div className="st-top">
            <span className="st-step orivo-mono">{c.step(step + 1, c.stepNames[step])}</span>
            <span className="st-duration">{c.duration}</span>
          </div>
          <div className="st-bars" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i} className={i <= step ? 'on' : ''} />
            ))}
          </div>
        </>
      )}
      <form noValidate onSubmit={submit}>
        {step === 0 && (
          <>
            {heading(c.q1)}
            <p className="st-sub">{c.q1Sub}</p>
            <div
              role="group"
              aria-label={c.typeGroup}
              aria-describedby={has('type') ? 'st-type-error' : undefined}
              className="st-types"
            >
              {SELECTABLE_PROJECT_TYPES.map((key) => (
                <button
                  key={key}
                  type="button"
                  className="st-type"
                  aria-pressed={type === key}
                  onClick={() => {
                    setType(key)
                    clear('type')
                  }}
                >
                  <span className="st-type-icon">
                    <SvgPath d={TYPE_ICON[key]} size={19} />
                  </span>
                  <span className="st-type-text">
                    <span className="st-type-t">{c.types[key].t}</span>
                    <span className="st-type-d">{c.types[key].d}</span>
                  </span>
                </button>
              ))}
            </div>
            {fieldError('type')}
            <div className="st-actions">
              {onRedirect ? (
                <span />
              ) : (
                <span className="st-hint">
                  {c.haveAccount} <Link to="/login">{c.signIn}</Link>
                </span>
              )}
              <button type="submit" className="st-btn primary" aria-disabled={!type && !onRedirect}>
                {c.next}
              </button>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            {heading(c.q2(typeName))}
            <p className="st-sub">{c.q2Sub}</p>
            <label htmlFor="st-description" className="st-label">
              {c.descLabel}
            </label>
            <textarea
              id="st-description"
              className="st-input"
              rows={4}
              maxLength={LEAD_DESCRIPTION_MAX}
              placeholder={c.descPlaceholder}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value)
                clear('description')
              }}
              {...aria('description')}
            />
            {fieldError('description')}
            <div id="st-time-label" className="st-label st-gap">
              {c.timeLabel}
            </div>
            <div role="group" aria-labelledby="st-time-label" className="st-times">
              {LEAD_TIMELINES.map((key) => (
                <button
                  key={key}
                  type="button"
                  className="st-time"
                  aria-pressed={timeline === key}
                  onClick={() => setTimeline(key)}
                >
                  {c.timelines[key]}
                </button>
              ))}
            </div>
            <div className="st-actions">
              <button type="button" className="st-btn" onClick={() => go(0)}>
                {c.back}
              </button>
              <button type="submit" className="st-btn primary">
                {c.next}
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            {heading(c.q3)}
            <p className="st-sub">{c.q3Sub}</p>
            <div className="st-chips">
              <span className="st-chip on">{typeName}</span>
              <span className="st-chip">{c.timelines[timeline]}</span>
            </div>
            <label htmlFor="st-email" className="st-label">
              {c.email}
            </label>
            <input
              id="st-email"
              type="email"
              autoComplete="email"
              className="st-input"
              maxLength={255}
              placeholder={c.emailPlaceholder}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                clear('email')
              }}
              {...aria('email')}
            />
            {fieldError('email')}
            <label htmlFor="st-phone" className="st-label st-gap">
              {c.phone}
            </label>
            <input
              id="st-phone"
              type="tel"
              autoComplete="tel"
              className="st-input"
              maxLength={20}
              placeholder={c.phonePlaceholder}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value)
                clear('phone')
              }}
              {...aria('phone')}
            />
            {fieldError('phone')}
            <div id="st-country-label" className="st-label st-gap">
              {c.country}
            </div>
            <div role="group" aria-labelledby="st-country-label" className="st-times">
              {CUSTOMER_COUNTRIES.map((key) => (
                <button
                  key={key}
                  type="button"
                  className="st-time"
                  aria-pressed={country === key}
                  onClick={() => setCountryChoice(key)}
                >
                  {c.countries[key]}
                </button>
              ))}
            </div>
            {/* Honeypot: off-screen and skipped by keyboard and screen readers. */}
            <input
              className="st-hp"
              type="text"
              name="referralNote"
              aria-hidden="true"
              tabIndex={-1}
              autoComplete="off"
              value={referralNote}
              onChange={(e) => setReferralNote(e.target.value)}
            />
            <div className="st-actions">
              <button type="button" className="st-btn" onClick={() => go(1)} disabled={sending}>
                {c.back}
              </button>
              <button type="submit" className="st-btn primary" disabled={sending}>
                {sending ? c.sending : c.submit}
              </button>
            </div>
            <p className="st-foot">{c.noCommit}</p>
          </>
        )}
        {failure && (
          <p role="alert" className="st-error">
            {failure}
          </p>
        )}
      </form>
      {step === 3 && (
        <div className="st-done">
          <div className="st-done-icon">
            <SvgPath d="M5 12.5l4.5 4.5L19 7.5" size={36} width={2.6} />
          </div>
          {heading(c.successTitle)}
          <p>{c.successText(typeName)}</p>
          <button type="button" className="st-btn" onClick={restart}>
            {c.restart}
          </button>
        </div>
      )}
    </div>
  )
}

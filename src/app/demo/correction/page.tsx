/**
 * Correction console — walkthrough screen 11. The payoff.
 *
 * Advance the clock and the same code returns a different answer: at T+0 the
 * letter recalls, past the print batch cutoff it does not. The clock is a query
 * parameter so the state is shareable and the whole page is server-rendered —
 * there is no client-side clock to drift out of step with the outcome.
 */
import type { Metadata } from 'next'
import Link from 'next/link'
import {
  resolveCorrection,
  type CorrectionOutcome,
  type InFlightContact,
} from '@/lib/correction/orchestrate'
import styles from './correction.module.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Correction console — Relay' }

/** Rukhsana's contacts at the moment the mismatch is detected. */
const T0 = new Date('2026-08-01T09:00:00Z')

const CONTACTS: InFlightContact[] = [
  { id: 'SYN-CT-A', channel: 'voice', state: 'in_session', since: T0, language: 'bn', format: null },
  { id: 'SYN-CT-B', channel: 'sms', state: 'dispatched', since: T0, language: 'bn', format: null },
  { id: 'SYN-CT-C', channel: 'letter', state: 'queued', since: T0, language: 'bn', format: 'easy_read' },
  { id: 'SYN-CT-D', channel: 'braille', state: 'pre_dispatch', since: T0, language: 'bn', format: null },
  { id: 'SYN-CT-E', channel: 'video', state: 'interpreter_booked', since: T0, language: 'bn', format: null },
]

const STEPS = [0, 1, 4, 19, 24] as const

/** Each outcome carries a word. Never colour alone. */
const FAMILY: Record<CorrectionOutcome, 'confirmed' | 'provisional' | 'attention' | 'failed'> = {
  corrected_in_session: 'confirmed',
  recalled: 'confirmed',
  superseded: 'provisional',
  held: 'provisional',
  rebooking_required: 'attention',
  unrecallable: 'failed',
}

const ICON: Record<CorrectionOutcome, string> = {
  corrected_in_session: '●',
  recalled: '●',
  superseded: '◐',
  held: '◷',
  rebooking_required: '▲',
  unrecallable: '■',
}

const duration = (ms: number | null): string => {
  if (ms === null) return '—'
  if (ms <= 0) return 'closed'
  const hours = Math.floor(ms / 3_600_000)
  const minutes = Math.round((ms % 3_600_000) / 60_000)
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`
}

export default async function CorrectionConsole({
  searchParams,
}: {
  searchParams: Promise<{ t?: string }>
}) {
  const { t } = await searchParams
  const offsetHours = Number.isFinite(Number(t)) ? Math.max(0, Number(t)) : 0
  const now = new Date(T0.getTime() + offsetHours * 3_600_000)

  const result = resolveCorrection({
    patientId: 'SYN-P1',
    trigger: 'inbound_language_detected',
    fromLanguage: 'bn',
    toLanguage: 'ur',
    toLanguageClass: 'written_spoken',
    confidence: 0.71,
    now,
    contacts: CONTACTS,
  })

  return (
    <div className={styles.page}>
      <p className={styles.synthetic} role="note">
        <strong>Synthetic data.</strong> A fabricated patient and fabricated contacts.
      </p>

      <h1 className={styles.h1}>Correction console</h1>

      {/* The detected mismatch, with its source and confidence stated. */}
      <section className={styles.detection}>
        <h2 className={styles.h2}>Detected mismatch</h2>
        <dl className={styles.meta}>
          <div>
            <dt>Patient</dt>
            <dd>Rukhsana B. · SYN-P1</dd>
          </div>
          <div>
            <dt>On record</dt>
            <dd>Bengali</dd>
          </div>
          <div>
            <dt>Detected</dt>
            <dd>Urdu</dd>
          </div>
          <div>
            <dt>Confidence</dt>
            <dd>0.71</dd>
          </div>
          <div>
            <dt>Source</dt>
            <dd>Inbound utterance, day-3 call</dd>
          </div>
        </dl>
        <p className={styles.note}>
          A daughter answered the phone. That is the common case, and it is why detection re-renders
          contacts but does not rewrite the record.
        </p>
      </section>

      {/* The clock. A control, not a simulation — it moves the value the
          resolver reads, and every outcome below is recomputed from it. */}
      <section aria-labelledby="clock">
        <h2 className={styles.h2} id="clock">
          Clock
        </h2>
        <p className={styles.lede}>
          Advance it and the same code returns a different answer. Nothing else changes.
        </p>
        <nav className={styles.clock} aria-label="Advance the demo clock">
          {STEPS.map((step) => (
            <Link
              key={step}
              href={step === 0 ? '?' : `?t=${step}`}
              scroll={false}
              className={styles.clockStep}
              data-active={offsetHours === step}
              aria-current={offsetHours === step ? 'true' : undefined}
            >
              T+{step}h
            </Link>
          ))}
        </nav>
        <p className={styles.clockNow}>
          Detection at 09:00 · now{' '}
          <time dateTime={now.toISOString()}>
            {now.toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}
          </time>
        </p>
      </section>

      <h2 className={styles.h2}>In-flight contacts</h2>
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <caption>
            Every contact in flight for this patient, resolved to exactly one terminal state.
            Channel mutability, lock event and marginal cost are read from the blueprint.
          </caption>
          <thead>
            <tr>
              <th scope="col">Channel</th>
              <th scope="col">Outcome</th>
              <th scope="col">Lock event</th>
              <th scope="col">Window left</th>
              <th scope="col">Cost</th>
              <th scope="col">Why</th>
            </tr>
          </thead>
          <tbody>
            {result.contacts.map((contact) => (
              <tr key={contact.contactId} data-outcome={contact.outcome}>
                <th scope="row">{contact.channel}</th>
                <td>
                  <span className={styles.pill} data-family={FAMILY[contact.outcome]}>
                    <span aria-hidden="true">{ICON[contact.outcome]}</span> {contact.word}
                  </span>
                  {contact.approverRequired && (
                    <span className={styles.approver}>Named approver required</span>
                  )}
                </td>
                <td className={styles.mono}>{contact.lockEvent}</td>
                <td className={styles.mono}>{duration(contact.windowRemainingMs)}</td>
                <td>
                  {contact.marginalCost.replace('_', ' ')}
                  {contact.arrivalLagDays && contact.outcome === 'unrecallable' && (
                    <span className={styles.lag}> · arrives in {contact.arrivalLagDays} days</span>
                  )}
                </td>
                <td className={styles.why}>{contact.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Track B, beside the contacts rather than on another screen. The point
          is that the record did NOT move while everything else did. */}
      <section className={styles.record}>
        <h2 className={styles.h2}>The needs record</h2>
        <p className={styles.pillRow}>
          <span className={styles.pill} data-family="provisional">
            <span aria-hidden="true">◷</span> {result.needsRecord.word}
          </span>
        </p>
        <p className={styles.note}>{result.needsRecord.why}</p>
        <dl className={styles.meta}>
          <div>
            <dt>Language field</dt>
            <dd>Bengali — not overwritten</dd>
          </div>
          <div>
            <dt>Written as</dt>
            <dd>{result.needsRecord.action.replace(/_/g, ' ')}</dd>
          </div>
          <div>
            <dt>Requires assertion</dt>
            <dd>{String(result.needsRecord.requiresAssertion)}</dd>
          </div>
          <div>
            <dt>Would confirm</dt>
            <dd>Patient, proxy, staff or interpreter</dd>
          </div>
        </dl>
      </section>

      <h2 className={styles.h2}>Events emitted</h2>
      <ul className={styles.events}>
        {result.events.map((event) => (
          <li key={event} className={styles.mono}>
            {event}
          </li>
        ))}
      </ul>
      <p className={styles.note}>
        Every one lands in the append-only audit log. An unrecallable send is recorded, never
        dropped — that is what makes the failure reportable rather than invisible.
      </p>
    </div>
  )
}

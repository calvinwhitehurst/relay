/**
 * Channel ladder resolver — walkthrough screen 6.
 *
 * Where the logic is legible. Every rung is shown, including the ones ruled
 * out, with the reason. A ladder that silently drops a rung cannot evidence
 * "due regard to digital inclusion"; it can only assert it.
 */
import type { Metadata } from 'next'
import Link from 'next/link'
import { isRecallable, resolveLadder, type NeedsRecord, type PayloadType } from '@/lib/ladder/resolve'
import { readSession } from '@/lib/demo/store'
import styles from './ladder.module.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Channel ladder — Relay' }

const T0 = new Date('2026-08-01T12:00:00Z')

interface Persona {
  id: string
  name: string
  summary: string
  record: NeedsRecord
  payloadType: PayloadType
  quietHours?: { from: number; to: number }
}

const PERSONAS: Persona[] = [
  {
    id: 'rukhsana',
    name: 'Rukhsana B.',
    summary: 'Bengali on record, easy read, phone preferred',
    payloadType: 'inform',
    record: {
      format: 'easy_read',
      language: 'bn',
      languageClass: 'written_spoken',
      channelPreference: ['voice', 'sms'],
      permittedChannels: ['voice', 'sms', 'letter'],
      communicationSupport: ['interpreter', 'extra_time'],
      deafblind: false,
      consent: [{ scope: 'care_communications', granted: true }],
    },
  },
  {
    id: 'rukhsana-quiet',
    name: 'Rukhsana B. — at 3am',
    summary: 'Same record, inside quiet hours',
    payloadType: 'inform',
    quietHours: { from: 21, to: 8 },
    record: {
      format: 'easy_read',
      language: 'bn',
      languageClass: 'written_spoken',
      channelPreference: ['voice', 'sms'],
      permittedChannels: ['voice', 'sms', 'letter'],
      communicationSupport: [],
      deafblind: false,
      consent: [{ scope: 'care_communications', granted: true }],
    },
  },
  {
    id: 'daniel',
    name: 'Daniel O.',
    summary: 'BSL, video with an interpreter',
    payloadType: 'inform',
    record: {
      format: 'digital',
      language: 'sgn-gb',
      languageClass: 'signed',
      channelPreference: ['video', 'sms'],
      permittedChannels: ['video', 'sms', 'email'],
      communicationSupport: ['interpreter'],
      deafblind: false,
      consent: [{ scope: 'care_communications', granted: true }],
    },
  },
  {
    id: 'deafblind',
    name: 'Deafblind patient',
    summary: 'Tactile interpreting, asked a question',
    payloadType: 'ask_structured',
    record: {
      format: 'braille',
      language: 'en-GB',
      languageClass: 'tactile',
      channelPreference: ['video'],
      permittedChannels: ['video', 'letter', 'braille'],
      communicationSupport: ['interpreter'],
      deafblind: true,
      consent: [{ scope: 'care_communications', granted: true }],
    },
  },
]

const STEPS = [0, 4, 5, 19] as const

export default async function LadderPage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string; t?: string }>
}) {
  const { p, t } = await searchParams
  const persona = PERSONAS.find((x) => x.id === p) ?? PERSONAS[0]!
  const offset = Number.isFinite(Number(t)) ? Math.max(0, Number(t)) : 0
  const now = new Date(T0.getTime() + offset * 3_600_000)

  const session = await readSession()

  const { rungs, selected, channelClassChange } = resolveLadder(persona.record, {
    payloadType: persona.payloadType,
    now,
    quietHours: persona.quietHours,
    // The fault changes the input — supply — rather than the outcome. The
    // ladder then does its ordinary job and reaches an honest conclusion.
    interpreterAvailable: !session.faults.includes('interpreter_unavailable'),
  })

  return (
    <div className={styles.page}>
      <p className={styles.synthetic} role="note">
        <strong>Synthetic data.</strong> Fabricated patients and records.
      </p>

      <h1 className={styles.h1}>Channel ladder</h1>
      <p className={styles.lede}>
        Channel is derived from the recorded need, not from a preference for digital. Every rung is
        shown — including the ones ruled out, and why. Voice and post ranking above app is
        deliberate and visible.
      </p>

      <nav className={styles.switcher} aria-label="Patient">
        {PERSONAS.map((option) => (
          <Link
            key={option.id}
            href={`?p=${option.id}${offset ? `&t=${offset}` : ''}`}
            scroll={false}
            className={styles.switch}
            data-active={option.id === persona.id}
            aria-current={option.id === persona.id ? 'true' : undefined}
          >
            <span className={styles.switchName}>{option.name}</span>
            <span className={styles.switchSummary}>{option.summary}</span>
          </Link>
        ))}
      </nav>

      <nav className={styles.clock} aria-label="Advance the demo clock">
        {STEPS.map((step) => (
          <Link
            key={step}
            href={`?p=${persona.id}${step ? `&t=${step}` : ''}`}
            scroll={false}
            className={styles.clockStep}
            data-active={offset === step}
            aria-current={offset === step ? 'true' : undefined}
          >
            T+{step}h
          </Link>
        ))}
      </nav>

      {!selected && (
        <p className={styles.classChange} role="status">
          <strong>Nothing resolves.</strong> No permitted channel can carry this contact for this
          patient. That is the honest answer rather than a fallback to something they cannot use —
          risk Q8 asks whether better routing improves access or merely redistributes a shortage,
          and a silent downgrade would answer it dishonestly.
        </p>
      )}

      {channelClassChange && (
        /* Not a ranking problem. Re-rendering cannot fix this, and the screen
           says so rather than quietly reordering the list. */
        <p className={styles.classChange} role="status">
          <strong>Channel class change → {channelClassChange.to.replace('_', ' ')}</strong> with{' '}
          {channelClassChange.communicationSupport}. {channelClassChange.why}
        </p>
      )}

      <ol className={styles.ladder}>
        {rungs.map((rung) => (
          <li key={rung.channelId}>
            <article className={styles.rung} data-permitted={rung.permitted}>
              <h2 className={styles.rungTitle}>
                {rung.label}
                {selected?.channelId === rung.channelId && (
                  <span className={styles.pill} data-family="confirmed">
                    <span aria-hidden="true">●</span> Selected
                  </span>
                )}
                {!rung.permitted && (
                  <span className={styles.pill} data-family="none">
                    <span aria-hidden="true">✕</span> Filtered
                  </span>
                )}
              </h2>

              {!rung.permitted && <p className={styles.reason}>{rung.reasonWord}</p>}

              <dl className={styles.rungMeta}>
                <div>
                  <dt>Lock event</dt>
                  <dd className={styles.mono}>{rung.lockEvent}</dd>
                </div>
                <div>
                  <dt>Recall window</dt>
                  <dd className={styles.mono}>{rung.recallWindow ?? '—'}</dd>
                </div>
                <div>
                  <dt>Still recallable</dt>
                  <dd>
                    <span
                      className={styles.pill}
                      data-family={isRecallable(rung, now) ? 'confirmed' : 'failed'}
                    >
                      <span aria-hidden="true">{isRecallable(rung, now) ? '●' : '■'}</span>{' '}
                      {isRecallable(rung, now) ? 'Yes' : 'Window closed'}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt>Correction mode</dt>
                  <dd>{rung.correctionMode.replace(/_/g, ' ')}</dd>
                </div>
                <div>
                  <dt>Marginal cost</dt>
                  <dd>{rung.marginalCost.replace('_', ' ')}</dd>
                </div>
              </dl>
            </article>
          </li>
        ))}
      </ol>

      <p className={styles.note}>
        NHS England&rsquo;s planning guidance pushes NHS App-first by default, with due regard to
        digital inclusion. This screen is the mechanism by which &ldquo;due regard&rdquo; becomes
        something a service can evidence rather than assert.
      </p>
    </div>
  )
}

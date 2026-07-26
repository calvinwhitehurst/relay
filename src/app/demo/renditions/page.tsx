/**
 * Rendition viewer and safety gate — walkthrough screens 4 and 5.
 *
 * The credibility beat. Everything here is produced by running the real
 * pipeline at request time: renditions are rendered, gated and either released
 * or blocked. No screen state is faked.
 */
import type { Metadata } from 'next'
import { runRendition, type PipelineOutcome } from '@/lib/rendition/pipeline'
import { APPOINTMENT_LETTER } from '@/lib/fixtures/appointment-letter'
import { demoRewrite } from '@/lib/providers/demo'
import { readSession } from '@/lib/demo/store'
import type { RenditionTarget } from '@/lib/rendition/render'
import { UnverifiedTranslation } from '@/components/UnverifiedTranslation'
import { RenditionStrip } from './strip'
import { GateResults } from './gate-results'
import styles from './renditions.module.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Renditions and the safety gate — Relay' }

interface Job {
  target: RenditionTarget
  language: string
  label: string
  /** The easy read runs through a drifting rewriter, which is the one
   *  genuinely model-based step and the only place entity drift originates. */
  drift?: boolean
}

const JOBS: Job[] = [
  { target: 'plain_language', language: 'en-GB', label: 'Plain English' },
  { target: 'easy_read', language: 'en-GB', label: 'Easy read', drift: true },
  { target: 'large_print', language: 'en-GB', label: 'Large print' },
  { target: 'translation', language: 'ur', label: 'Urdu' },
  { target: 'audio', language: 'en-GB', label: 'Audio' },
  { target: 'braille_preview', language: 'en-GB', label: 'Braille preview' },
  { target: 'plain_language', language: 'sgn-gb', label: 'BSL' },
  { target: 'translation', language: 'syl', label: 'Sylheti' },
]

export default async function RenditionsPage() {
  const session = await readSession()

  /**
   * The gate_block fault drifts the *input* rather than forcing the outcome.
   *
   * A fault that stamped "blocked" on a result would be indistinguishable from
   * the gate working, which would make the demo prove nothing. Instead it sends
   * every rendition through the drifting rewriter, and the gate reaches its own
   * conclusion on genuinely wrong text.
   */
  const forceDrift = session.faults.includes('gate_block')

  const results: { job: Job; outcome: PipelineOutcome }[] = []
  for (const job of JOBS) {
    results.push({
      job,
      outcome: await runRendition(APPOINTMENT_LETTER, {
        target: job.target,
        language: job.language,
        rewriter: job.drift || forceDrift ? demoRewrite.drifting() : undefined,
      }),
    })
  }

  const blocked = results.filter((r) => r.outcome.exception)
  const refused = results.filter((r) => r.outcome.refused)

  return (
    <div className={styles.page}>
      <p className={styles.synthetic} role="note">
        <strong>Synthetic data.</strong> A fabricated letter for a fabricated patient. Every
        rendition below was generated and gated by the running pipeline.
      </p>

      <h1 className={styles.h1}>Renditions and the safety gate</h1>
      <p className={styles.lede}>
        One payload, {JOBS.length} attempted renditions. Generation is model-based; validation never
        is. Hover or focus any highlighted value to see it in every rendition at once — the match is
        by entity id, not by text, because an Urdu rendition and its English source share no digits.
      </p>

      <div style={{ marginBlockEnd: 'var(--space-4)' }}>
        <UnverifiedTranslation languages={['Urdu', 'Polish', 'Somali', 'Punjabi']} />
      </div>

      {/* The strip's cards are h3, so it needs its own h2 — a skipped level is
          a broken outline for anyone navigating by heading. */}
      <h2 className={styles.h2} id="renditions">
        Renditions
      </h2>

      <RenditionStrip payload={APPOINTMENT_LETTER} results={results} />

      <h2 className={styles.h2} id="gate">
        Safety gate
      </h2>
      <p className={styles.lede}>
        {results.length - refused.length} renditions gated · {blocked.length} blocked ·{' '}
        {refused.length} refused before rendering. Passes collapse; failures expand.
      </p>

      <GateResults results={results} />
    </div>
  )
}

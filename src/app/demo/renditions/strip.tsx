'use client'

/**
 * The rendition strip, with cross-rendition entity highlighting.
 *
 * Hovering a value highlights the same entity in every other rendition. The
 * link is the slot id, never the text — "2:30pm" and "۲:۳۰" are the same
 * entity and share not one character, which is the whole reason the gate
 * compares normalised values rather than strings.
 */
import { useState } from 'react'
import type { Payload } from '@/lib/payload/types'
import type { PipelineOutcome } from '@/lib/rendition/pipeline'
import styles from './renditions.module.css'

interface Result {
  job: { label: string; language: string; target: string }
  outcome: PipelineOutcome
}

/** Split a rendition's text into runs, marking the slot spans. */
const segments = (text: string, slots: PipelineOutcome['rendition'] extends null ? never : NonNullable<PipelineOutcome['rendition']>['slots']) => {
  const marks = [...slots].filter((s) => s.start >= 0).sort((a, b) => a.start - b.start)
  const out: { text: string; slotId: string | null }[] = []
  let cursor = 0
  for (const mark of marks) {
    if (mark.start > cursor) out.push({ text: text.slice(cursor, mark.start), slotId: null })
    out.push({ text: text.slice(mark.start, mark.end), slotId: mark.slotId })
    cursor = mark.end
  }
  if (cursor < text.length) out.push({ text: text.slice(cursor), slotId: null })
  return out
}

export const RenditionStrip = ({ payload, results }: { payload: Payload; results: Result[] }) => {
  const [active, setActive] = useState<string | null>(null)

  const label = (slotId: string) => payload.slots.find((s) => s.id === slotId)?.label ?? slotId

  return (
    <>
      <div className={styles.strip}>
        {/* Source, so a reader can compare against what was authored. */}
        <article className={styles.card} data-source="true">
          <h3 className={styles.cardTitle}>Source payload</h3>
          <p className={styles.cardMeta}>Authored once, format-agnostic</p>
          <p className={styles.body}>
            {payload.frame.split(/(\{\{[a-z_]+\}\})/).map((part, i) => {
              const match = part.match(/^\{\{([a-z_]+)\}\}$/)
              if (!match) return <span key={i}>{part.replace(/\[\[([a-z_]+)\]\]/g, (_, id) => payload.glossary.find((g) => g.id === id)?.term ?? id)}</span>
              const slot = payload.slots.find((s) => s.id === match[1])
              return (
                <button
                  key={i}
                  type="button"
                  className={styles.entity}
                  data-active={active === slot?.id}
                  onMouseEnter={() => setActive(slot?.id ?? null)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(slot?.id ?? null)}
                  onBlur={() => setActive(null)}
                  aria-label={`${label(slot!.id)}: ${slot?.value}. Highlights this value in every rendition.`}
                >
                  {slot?.value}
                </button>
              )
            })}
          </p>
        </article>

        {results.map(({ job, outcome }, index) => (
          <article
            key={`${job.target}-${job.language}-${index}`}
            className={styles.card}
            data-state={
              outcome.refused ? 'refused' : outcome.exception ? 'blocked' : outcome.released ? 'released' : 'review'
            }
          >
            <h3 className={styles.cardTitle}>{job.label}</h3>

            {outcome.refused ? (
              <>
                {/* A refusal is correct behaviour, not a failure to render. It
                    is deliberately styled differently from a gate block. */}
                <p className={styles.cardMeta}>Not rendered — channel class change</p>
                <p className={styles.refusal}>{outcome.refused.message}</p>
                <p className={styles.reasonCode}>{outcome.refused.reasonCode}</p>
              </>
            ) : (
              <>
                <p className={styles.cardMeta}>
                  {outcome.rendition!.language} · {outcome.rendition!.numeralSystem} numerals ·{' '}
                  {outcome.rendition!.direction}
                </p>
                <p
                  className={styles.body}
                  dir={outcome.rendition!.direction}
                  lang={outcome.rendition!.language}
                  data-large={job.target === 'large_print'}
                >
                  {segments(outcome.rendition!.text, outcome.rendition!.slots).map((segment, i) =>
                    segment.slotId ? (
                      <button
                        key={i}
                        type="button"
                        className={styles.entity}
                        data-active={active === segment.slotId}
                        onMouseEnter={() => setActive(segment.slotId)}
                        onMouseLeave={() => setActive(null)}
                        onFocus={() => setActive(segment.slotId)}
                        onBlur={() => setActive(null)}
                        aria-label={`${label(segment.slotId)}: ${segment.text}`}
                      >
                        {segment.text}
                      </button>
                    ) : (
                      <span key={i}>{segment.text}</span>
                    ),
                  )}
                </p>

                {outcome.rendition!.humanReview.required && (
                  /* Never present an unapproved easy read as finished. */
                  <p className={styles.review}>
                    <span aria-hidden="true">◷</span> Awaiting human approval — a correction never
                    inherits a prior approval
                  </p>
                )}

                {outcome.rendition!.audio && (
                  <dl className={styles.audioMeta}>
                    <div>
                      <dt>Model</dt>
                      <dd>{outcome.rendition!.audio.modelId}</dd>
                    </div>
                    <div>
                      <dt>Voice</dt>
                      <dd>{outcome.rendition!.audio.voiceId}</dd>
                    </div>
                    <div>
                      <dt>Seed</dt>
                      <dd>{outcome.rendition!.audio.seed ?? '—'}</dd>
                    </div>
                    <div>
                      <dt>Text hash</dt>
                      <dd>{outcome.rendition!.audio.textHash}</dd>
                    </div>
                  </dl>
                )}
              </>
            )}
          </article>
        ))}
      </div>

      {active && (
        <p className={styles.entityNote} role="status">
          Highlighting <strong>{label(active)}</strong> across every rendition. Matched by entity id,
          not by text.
        </p>
      )}
    </>
  )
}

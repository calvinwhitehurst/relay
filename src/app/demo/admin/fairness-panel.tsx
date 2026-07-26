/**
 * The fairness apparatus (ANN-F1-09 to ANN-F1-13).
 *
 * Shows what the service can and cannot see about itself. Not a quality score,
 * and structurally incapable of claiming a measured result — the panel object
 * derives its own status from whether ground truth exists.
 */
import type { FairnessPanel as Panel } from '@/lib/evidence/fairness'
import type { LanguageResponseRow } from '@/lib/evidence/load'
import styles from './admin.module.css'

const CRITERIA = [
  ['Approachability', 'Whether contact reached the patient at all', 'Measured'],
  ['Acceptability', 'Which channels responded — not why any were declined', 'Partly measured'],
  ['Availability', 'Whether an interpreter or format was obtainable when needed', 'Measured'],
  ['Affordability', 'Cost to the patient of responding', 'Not yet measurable'],
  ['Appropriateness', 'Whether the contact met the need it was sent against', 'Measured'],
] as const

export const FairnessPanel = ({
  panel,
  languages,
}: {
  panel: Panel
  languages: readonly LanguageResponseRow[]
}) => (
  <section>
    <h2 className={styles.h2}>Fairness — the apparatus</h2>

    {/* The caveat renders wherever a number from this panel appears. */}
    <p className={styles.synthetic} role="note">
      <strong>{panel.measurementStatus === 'synthetic_instrumentation' ? 'Synthetic.' : 'Measured.'}</strong>{' '}
      {panel.caveat}
    </p>

    <h3 className={styles.h3}>Response rate by spoken language</h3>
    <p className={styles.lede}>
      {/* ANN-F1-11 — language, not channel. Language is the axis on which this
          service most likely fails; channel is the one it is comfortable
          reporting. */}
      Reported per language rather than per channel. Language is the axis on which this service most
      likely fails.
    </p>

    {/* INT-F1-06 / ACC-F1-07 — a real table with CSS bars over it, never a
        chart library: an SVG cannot carry scoped table semantics. */}
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <caption>Response rate by the language the patient actually speaks</caption>
        <thead>
          <tr>
            <th scope="col">Language</th>
            <th scope="col">Eligible</th>
            <th scope="col">Responded</th>
            <th scope="col">Rate</th>
          </tr>
        </thead>
        <tbody>
          {languages.map((row) => (
            <tr key={row.language}>
              <th scope="row">{row.language}</th>
              <td>{row.eligible}</td>
              <td>{row.suppressed ? '—' : row.responded}</td>
              <td>
                {row.unmeasurable ? (
                  /* ANN-F1-12 / ACC-F1-08 — a hatched bar is visually a bar and
                     must never read as a low value. It carries no number in the
                     DOM, because there is no number. */
                  <>
                    <span className={styles.hatched} aria-hidden="true" />
                    <span className={styles.absent}>{row.word}</span>
                  </>
                ) : row.suppressed ? (
                  <span className={styles.suppressed}>{row.word}</span>
                ) : (
                  <>
                    <span
                      className={styles.bar}
                      style={{ inlineSize: `${row.ratePct}%` }}
                      aria-hidden="true"
                    />
                    <span className={styles.barValue}>{row.word}</span>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <h3 className={styles.h3}>What is and is not measured</h3>
    {/* ANN-F1-10 / ACC-F1-06 — each criterion against what is actually
        measured, with the limit of the instrument on the same row as the claim. */}
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <caption>Five access criteria, each against what the instrument can actually see</caption>
        <thead>
          <tr>
            <th scope="col">Criterion</th>
            <th scope="col">What is measured</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {CRITERIA.map(([name, what, status]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{what}</td>
              <td>{status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    {/* ANN-F1-13 — ASR sits in the same report, not on a page a reader can
        decline to open. */}
    <h3 className={styles.h3}>Speech recognition, by accent group</h3>
    <p className={styles.lede}>Metric: {panel.metric}.</p>
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <caption>Recognition confidence by accent group — apparatus, not a result</caption>
        <thead>
          <tr>
            <th scope="col">Cohort</th>
            <th scope="col">Recordings</th>
            <th scope="col">Mean confidence</th>
          </tr>
        </thead>
        <tbody>
          {panel.rows.map((row) => (
            <tr key={row.cohort}>
              <th scope="row">{row.cohort}</th>
              <td>{row.n}</td>
              <td>
                {row.suppressed ? (
                  <span className={styles.suppressed}>{row.word}</span>
                ) : (
                  row.meanAsrConfidence
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <dl className={styles.meta}>
      <div>
        <dt>Disparity threshold</dt>
        <dd>{panel.thresholdPp} percentage points</dd>
      </div>
      <div>
        <dt>Observed gap</dt>
        <dd>{panel.observedGapPp === null ? 'Not computable' : `${panel.observedGapPp} pp`}</dd>
      </div>
      <div>
        <dt>Alert</dt>
        <dd>{panel.alertRaised ? 'Raised' : 'Not raised'}</dd>
      </div>
      <div>
        {/* Never queued without an owner. */}
        <dt>Alert owner</dt>
        <dd>{panel.alertOwner}</dd>
      </div>
    </dl>

    <h3 className={styles.h3}>Known limits</h3>
    <ul className={styles.limits}>
      {panel.knownLimits.map((limit) => (
        <li key={limit}>{limit}</li>
      ))}
    </ul>
  </section>
)

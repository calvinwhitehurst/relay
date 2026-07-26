/**
 * The reach chain and cohort breakdown (ANN-F1-02 to ANN-F1-08).
 */
import type { ReachChainStep, ReachReport } from '@/lib/evidence/reach'
import styles from './admin.module.css'

const n = (value: number) => value.toLocaleString('en-GB')

export const ReachPanel = ({
  chain,
  report,
}: {
  chain: readonly ReachChainStep[]
  report: ReachReport
}) => {
  const noRecord = chain[1]?.loss?.count ?? 0

  return (
    <section>
      <h2 className={styles.h2}>Reach</h2>
      <p className={styles.lede}>
        Four counts, shown as the join that produces them. A single compliance percentage would
        conceal where the population is lost; this names it.
      </p>

      {/* ANN-F1-02, ACC-F1-02 — an ordered list, each count a button. */}
      <ol className={styles.chain}>
        {chain.map((step) => (
          <li key={step.step} className={styles.chainStep}>
            <button type="button" className={styles.chainButton} aria-label={step.accessibleName}>
              <span className={styles.chainCount}>{n(step.count)}</span>
              <span className={styles.chainLabel}>{step.label}</span>
            </button>
            {step.loss && step.loss.count > 0 && (
              /* ANN-F1-03 — the denominator failure stated, not hidden by
                 reporting against the smaller number. */
              <p className={styles.chainLoss}>{step.loss.reason}</p>
            )}
          </li>
        ))}
      </ol>

      {noRecord > 0 && (
        /* ANN-F1-04 / INT-F1-02 — the finding and its remedy in one place.
           Claire's failure mode is reading a number she cannot act on. */
        <p>
          <a className={styles.cta} href={`/demo/capture?cohort=SC-04&filter=no-need-record`}>
            Start capturing for these {n(noRecord)} patients
          </a>
        </p>
      )}

      <h3 className={styles.h3}>By cohort</h3>
      {/* ACC-F1-04 — a real table with caption and scoped headers. */}
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <caption>
            Reach by recorded need. The aggregate is the least useful number here; the argument is
            which cohorts it hides.
          </caption>
          <thead>
            <tr>
              <th scope="col">Cohort</th>
              <th scope="col">Patients</th>
              <th scope="col">Sends</th>
              <th scope="col">Matched</th>
              <th scope="col">Confirmed</th>
              <th scope="col">Reached in format</th>
            </tr>
          </thead>
          <tbody>
            {report.rows
              .filter((row) => row.dimension !== 'format')
              .map((row) => (
                <tr key={row.cohort} data-render={row.renderAs}>
                  <th scope="row">{row.cohort}</th>
                  <td>{n(row.patients)}</td>
                  <td>{n(row.counts.sends)}</td>
                  {/* ANN-F1-08 / CR-12 — a zero is a measured value and renders
                      as zero; an absent value renders as absent, never as 0. */}
                  <td>{row.counts.formatMatched === null ? '—' : n(row.counts.formatMatched)}</td>
                  <td>{row.counts.reachedInFormat === null ? '—' : n(row.counts.reachedInFormat)}</td>
                  <td>
                    {row.renderAs === 'absent' || row.reachedInFormatPct === null ? (
                      <span className={styles.absent}>{row.word}</span>
                    ) : row.renderAs === 'suppressed' ? (
                      <span className={styles.suppressed}>{row.word}</span>
                    ) : (
                      <>
                        <span
                          className={styles.bar}
                          style={{ inlineSize: `${row.reachedInFormatPct}%` }}
                          aria-hidden="true"
                        />
                        <span className={styles.barValue}>{row.reachedInFormatPct}%</span>
                      </>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {/* ANN-F1-17 — the label is read from the blueprint flag, not remembered. */}
      {report.baselineIsIllustrative && (
        <p className={styles.illustrative}>
          <strong>Illustrative baseline.</strong> The {report.baseline} format-match baseline is a
          PRD estimate, not a measurement. It must not be presented as measured to a commissioner,
          an auditor or a funder, and this label survives export.
        </p>
      )}

      <p className={styles.note}>{report.caveat}</p>
    </section>
  )
}

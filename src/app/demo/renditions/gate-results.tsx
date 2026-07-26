/**
 * Gate results and the exception queue — walkthrough screen 5.
 *
 * Passes collapse. A failure expands with the source value beside the rendered
 * one, the reason code, the rule version and the named owner it routed to.
 *
 * Nothing here auto-clears a block, and there is no dismiss action. The stuck
 * state is the feature.
 */
import type { PipelineOutcome } from '@/lib/rendition/pipeline'
import styles from './renditions.module.css'

interface Result {
  job: { label: string; language: string }
  outcome: PipelineOutcome
}

export const GateResults = ({ results }: { results: Result[] }) => {
  const gated = results.filter((r) => !r.outcome.refused)

  return (
    <div className={styles.gate}>
      {gated.map(({ job, outcome }, index) => {
        const blocked = outcome.exception !== null
        return (
          <details
            key={`${job.label}-${index}`}
            className={styles.gateItem}
            /* A failure opens itself. A reader should never have to go looking
               for the thing that went wrong. */
            open={blocked}
            data-blocked={blocked}
          >
            <summary className={styles.gateSummary}>
              <span className={styles.pill} data-family={blocked ? 'attention' : 'confirmed'}>
                <span aria-hidden="true">{blocked ? '▲' : '●'}</span>{' '}
                {blocked ? 'Blocked — needs review' : 'Passed'}
              </span>
              <span className={styles.gateLabel}>{job.label}</span>
              <span className={styles.gatePasses}>
                {outcome.gateResults.map((g) => g.pass.replace('_', ' ')).join(' · ')}
              </span>
            </summary>

            {outcome.gateResults.map((result) => (
              <section key={result.pass} className={styles.pass}>
                <h4 className={styles.passTitle}>
                  {result.pass === 'pre_synthesis' ? 'Pass 1 — before synthesis' : 'Pass 2 — round trip'}
                </h4>

                <div className={styles.tableScroll}>
                  <table className={styles.table}>
                    <caption>
                      Normalised entity comparison. Deterministic, versioned, and no model in the
                      decision path.
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Entity</th>
                        <th scope="col">Source</th>
                        <th scope="col">Rendition</th>
                        <th scope="col">Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.comparisons.map((c) => (
                        <tr key={c.slotId} data-matched={c.matched}>
                          <th scope="row">{c.slotId}</th>
                          <td className={styles.mono}>{c.sourceNormalised}</td>
                          <td className={styles.mono}>
                            {c.renditionNormalised ?? <span className={styles.absent}>absent</span>}
                          </td>
                          <td>
                            {/* Icon, text and colour together — colour alone
                                cannot carry this. */}
                            <span
                              className={styles.pill}
                              data-family={c.matched ? 'confirmed' : 'attention'}
                            >
                              <span aria-hidden="true">{c.matched ? '●' : '▲'}</span>{' '}
                              {c.matched ? 'Match' : 'Differs'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <dl className={styles.gateMeta}>
                  <div>
                    <dt>Outcome</dt>
                    <dd>{result.outcome}</dd>
                  </div>
                  <div>
                    <dt>Ruleset</dt>
                    <dd className={styles.mono}>{result.rulesetVersion}</dd>
                  </div>
                  {result.ruleId && (
                    <div>
                      <dt>Rule</dt>
                      <dd className={styles.mono}>{result.ruleId}</dd>
                    </div>
                  )}
                  {result.reasonCode && (
                    <div>
                      <dt>Reason</dt>
                      <dd className={styles.mono}>{result.reasonCode}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Model used</dt>
                    <dd>{String(result.modelUsed)}</dd>
                  </div>
                </dl>
              </section>
            ))}

            {outcome.exception && (
              <div className={styles.exception}>
                <h4 className={styles.passTitle}>Exception queue</h4>
                <dl className={styles.gateMeta}>
                  <div>
                    <dt>Routed to</dt>
                    <dd>{outcome.exception.owner}</dd>
                  </div>
                  <div>
                    <dt>State</dt>
                    <dd>{outcome.exception.state}</dd>
                  </div>
                  <div>
                    <dt>Auto-retried</dt>
                    <dd>{String(outcome.exception.autoRetried)}</dd>
                  </div>
                </dl>
                {/* There is no dismiss control here, deliberately. */}
                <p className={styles.note}>
                  Nothing auto-clears a block and there is no dismiss action in this queue. A
                  blocked send is the product working.
                </p>
              </div>
            )}
          </details>
        )
      })}
    </div>
  )
}

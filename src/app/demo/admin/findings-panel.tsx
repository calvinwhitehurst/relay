/**
 * Findings (ANN-F1-14 to ANN-F1-16).
 *
 * Causes with named owners. Never a score — `assertNoScore` runs over every
 * statement before it renders.
 */
import { assertReportHasNoScores, type FindingsReport } from '@/lib/evidence/findings'
import styles from './admin.module.css'

export const FindingsPanel = ({ report }: { report: FindingsReport }) => {
  // A score reaching this screen would collapse the argument into the
  // incumbent category, so it throws rather than renders.
  assertReportHasNoScores(report)

  return (
    <section>
      <h2 className={styles.h2}>Findings</h2>
      <p className={styles.lede}>{report.caveat}</p>

      {report.unowned > 0 && (
        /* ANN-F1-15 / ACC-F1-10 — an ownerless finding is itself reported as a
           governance failure, on the same screen, not hidden until claimed.
           role=status and polite: a standing condition, not an interruption. */
        <p className={styles.warning} role="status">
          <strong>
            {report.unowned} finding{report.unowned === 1 ? '' : 's'} with no owner assigned.
          </strong>{' '}
          A finding owned by nobody is a governance failure. The absence of an owner is the finding.
        </p>
      )}

      <ul className={styles.findings}>
        {report.findings.map((finding) => (
          /* ANN-F1-14 — every finding shows a named individual before it
             becomes visible. A finding owned by a team is owned by nobody. */
          <li key={finding.id}>
            <article className={styles.finding} data-unowned={finding.ownerId === null}>
              <h3 className={styles.findingTitle}>
                <button type="button" className={styles.findingId}>
                  {finding.id}
                </button>{' '}
                {finding.label}
              </h3>

              <p className={styles.findingStatement}>{finding.statement}</p>

              {/* ANN-F1-16 — icon, text and colour together on every pill.
                  Colour alone cannot carry this for the 8% of male staff with
                  a colour vision deficiency. */}
              <p className={styles.pills}>
                <span
                  className={styles.pill}
                  data-family={
                    finding.escalatedImmediately
                      ? 'attention'
                      : finding.ownerId
                        ? 'confirmed'
                        : 'provisional'
                  }
                >
                  <span aria-hidden="true">{finding.ownerId ? '●' : '○'}</span>{' '}
                  {finding.ownerId ? 'Open' : 'Unassigned'}
                </span>
                {finding.suppressed && (
                  <span className={styles.pill} data-family="none">
                    <span aria-hidden="true">▪</span> Suppressed
                  </span>
                )}
                {finding.escalatedImmediately && (
                  <span className={styles.pill} data-family="attention">
                    <span aria-hidden="true">▲</span> Escalated immediately — urgent safety
                  </span>
                )}
              </p>

              <dl className={styles.findingMeta}>
                <div>
                  <dt>Owner</dt>
                  <dd>
                    {finding.ownerId ?? (
                      <button type="button" className={styles.assign}>
                        Assign owner
                      </button>
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Due</dt>
                  <dd>
                    {finding.dueAt ? (
                      <time dateTime={finding.dueAt.toISOString()}>
                        {finding.dueAt.toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'long',
                        })}
                      </time>
                    ) : (
                      '—'
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Pathways</dt>
                  <dd>{finding.pathways.join(', ')}</dd>
                </div>
                <div>
                  <dt>Taxonomy</dt>
                  <dd>
                    {finding.taxonomyStatus === 'mapped'
                      ? 'Mapped'
                      : finding.taxonomyStatus === 'novel'
                        ? 'Novel — no existing domain'
                        : 'Candidate, ambiguous'}
                  </dd>
                </div>
              </dl>

              <p className={styles.trail}>{finding.evidenceTrail}</p>
            </article>
          </li>
        ))}
      </ul>
    </section>
  )
}

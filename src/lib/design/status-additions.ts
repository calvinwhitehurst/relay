/**
 * Status strings not yet in the designer's export.
 *
 * The generated status map is regenerated from her HTML on every re-export, so
 * it cannot be edited. Anything the build needs before it reaches her export
 * lands here, and gets folded back on the next one. Same role as
 * docs/tokens.requested.md — this is her inbox, not a fork.
 *
 * Every entry here must be logged in docs/tokens.requested.md so she can adopt
 * or overrule it. Nothing stays in this file permanently.
 */
import type { StatusEntry } from './status-map'

export const STATUS_ADDITIONS: readonly StatusEntry[] = [
  /**
   * Descent has two causes that read identically in the export's single
   * string, and only one of them is a failure.
   *
   * "Sent by SMS instead — format not available" is right when the easy read
   * was not ready. It is wrong when the patient asked not to be called: that is
   * the service respecting them, and phrasing it as a shortfall teaches staff
   * to treat a consent boundary as a defect to be cleared.
   */
  {
    group: 'Delivery',
    value: 'descended-format',
    token: '--state-provisional',
    word: 'Sent by SMS instead — easy read was not ready',
    family: 'provisional',
  },
  {
    group: 'Delivery',
    value: 'descended-consent',
    token: '--state-confirmed',
    word: 'Sent by SMS — you asked us not to call',
    family: 'confirmed',
  },
]

/**
 * `held` deliberately gets no addition. It appears as both a delivery state and
 * a correction outcome, and "Held — blocked before dispatch" is accurate in
 * both. A second phrase for the same underlying fact is how a product ends up
 * with six words for one thing.
 */

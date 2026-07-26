/**
 * Status strings the designer's export does not carry.
 *
 * The generated status map comes from her HTML and cannot be edited, so
 * anything beyond it lands here. Her work is finished, so these are settled
 * rather than pending — the reasoning is below and in docs/palette.md.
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

  /**
   * A bounce is a third cause of descent, distinct from the two above.
   *
   * Format-unavailable is the service failing to produce something. Consent is
   * the service doing as it was asked. A bounce is neither — the contact was
   * right and the channel did not carry it, which is the only one of the three
   * where trying again on the same channel would be reasonable.
   */
  {
    group: 'Delivery',
    value: 'descended-bounce',
    token: '--state-provisional',
    word: 'Sent by post instead — your text message did not arrive',
    family: 'provisional',
  },
]

/**
 * `held` deliberately gets no addition. It appears as both a delivery state and
 * a correction outcome, and "Held — blocked before dispatch" is accurate in
 * both. A second phrase for the same underlying fact is how a product ends up
 * with six words for one thing.
 */

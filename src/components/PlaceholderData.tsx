/**
 * Marks a screen whose content is the designer's placeholder rather than live
 * data.
 *
 * DM-03: every stubbed capability is labelled on the screen where it appears.
 * A demo that looks uniformly real teaches a visitor to trust the parts that
 * are not, and the first person to notice is the one whose opinion matters.
 */
export const PlaceholderData = ({ what }: { what: string }) => (
  <p
    role="note"
    style={{
      margin: 0,
      padding: 'var(--space-3) var(--space-8)',
      background: 'var(--color-amber-light)',
      color: 'var(--color-grey-900)',
      borderBottom: 'var(--border-width-sm) solid var(--color-amber)',
      fontFamily: 'var(--font-family-base)',
      fontSize: 'var(--font-size-sm)',
    }}
  >
    <strong>Placeholder content.</strong> {what} Every other screen in this sandbox computes its
    figures from the database or by running the pipeline; this one does not yet.
  </p>
)

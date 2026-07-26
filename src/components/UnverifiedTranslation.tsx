/**
 * Marks a machine-drafted translation on the screen where it appears.
 *
 * Decision D15: translations ship unverified. That is defensible only while the
 * cohort is synthetic, no real patient receives any of it, and the label is
 * present. This component is the third condition.
 *
 * Showing a plausible-looking Urdu string without saying it is unchecked would
 * be the exact thing this product criticises — treating a rendition that looks
 * served as a need that was met.
 */
export const UnverifiedTranslation = ({ languages }: { languages: readonly string[] }) => (
  <p
    role="note"
    style={{
      margin: 0,
      padding: 'var(--space-2) var(--space-3)',
      background: 'var(--color-grey-100)',
      color: 'var(--color-grey-700)',
      border: 'var(--border-width-sm) solid var(--border-color-default)',
      borderRadius: 'var(--radius-md)',
      fontFamily: 'var(--font-family-base)',
      fontSize: 'var(--font-size-xs)',
    }}
  >
    <strong>Machine-drafted translation.</strong> The {languages.join(', ')} strings on this screen
    have not been checked by a native speaker. They demonstrate the mechanism, not the wording, and
    must not be quoted as evidence that Relay speaks these languages.
  </p>
)

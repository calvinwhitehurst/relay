/**
 * Content comparison — the designer's screen, fed by the rendition pipeline.
 *
 * The versions are not transcribed. Each one is rendered from the same payload
 * at request time, which is the claim the screen exists to make: one authored
 * message, many renditions, no human reformatting step.
 */
import type { Metadata } from 'next'
import ContentComparison from './ContentComparison'
import { UnverifiedTranslation } from '@/components/UnverifiedTranslation'
import { runRendition } from '@/lib/rendition/pipeline'
import { APPOINTMENT_LETTER } from '@/lib/fixtures/appointment-letter'
import type { RenditionTarget } from '@/lib/rendition/render'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Content comparison — Relay' }

const VERSIONS: { key: string; label: string; lang: string; target: RenditionTarget }[] = [
  { key: 'plain', label: 'Plain language', lang: 'en', target: 'plain_language' },
  { key: 'easy-read', label: 'Easy read', lang: 'en', target: 'easy_read' },
  { key: 'large-print', label: 'Large print', lang: 'en', target: 'large_print' },
  { key: 'urdu', label: 'Urdu', lang: 'ur', target: 'translation' },
  { key: 'audio', label: 'Audio script', lang: 'en', target: 'audio' },
  { key: 'braille', label: 'Braille preview', lang: 'en', target: 'braille_preview' },
]

export default async function ComparisonPage() {
  const versions = []
  for (const version of VERSIONS) {
    const outcome = await runRendition(APPOINTMENT_LETTER, {
      target: version.target,
      language: version.lang === 'ur' ? 'ur' : 'en-GB',
    })

    versions.push({
      key: version.key,
      label: version.label,
      lang: version.lang,
      content: outcome.refused
        ? // A refusal is not an empty version. It says why, on the screen, in
          // the place the rendition would have been.
          `NOT RENDERED\n\n${outcome.refused.message}\n\nReason code: ${outcome.refused.reasonCode}`
        : outcome.rendition!.text,
    })
  }

  return (
    <>
      <div style={{ padding: 'var(--space-4) var(--space-8) 0' }}>
        <UnverifiedTranslation languages={['Urdu']} />
      </div>
      <ContentComparison MESSAGE_VERSIONS={versions} />
    </>
  )
}

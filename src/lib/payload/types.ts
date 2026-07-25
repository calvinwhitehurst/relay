/**
 * The frame-and-slot payload model.
 *
 * A payload is a template. The *frame* is prose and may be translated. The
 * *slots* are typed entity values — dates, times, doses, phone numbers — and
 * are never sent to a translation provider. They are substituted after
 * translation, rendered into the target locale's numeral system.
 *
 * This is what lets the safety gate pass by construction rather than by luck.
 * A translation provider that never sees "2:30pm" cannot drift it to "2:00pm".
 * The gate then verifies that the *rendering* preserved the value, which is a
 * much narrower claim than verifying a translation did.
 *
 * Glossary terms are protected spans handled the same way: lifted out before
 * translation, substituted after, from an approved term list.
 */
import type { EntityKind } from '../entities/normalise'

export interface Slot {
  /** Stable across every rendition of this payload. The gate compares by id,
   *  and the UI highlights by id — neither can match on text, because an Urdu
   *  rendition shares no characters with the source. */
  id: string
  kind: EntityKind
  /** Canonical source form, in English with Latin numerals. Every rendition
   *  derives from this; nothing derives from another rendition. */
  value: string
  /** Optional label for the entity highlight tooltip. */
  label?: string
}

export interface GlossaryTerm {
  id: string
  /** The source term. */
  term: string
  /** Approved translations, keyed by BCP-47 tag. A term with no approved
   *  translation for the target language is not free-translated — the
   *  rendition blocks and routes to a human. */
  approved: Record<string, string>
}

export interface Payload {
  id: string
  type: 'inform' | 'ask_structured' | 'ask_open' | 'instrument'
  safetyClass: 'routine' | 'clinical'
  /** Prose with {{slot_id}} and [[glossary_id]] placeholders. */
  frame: string
  slots: readonly Slot[]
  glossary: readonly GlossaryTerm[]
  instrumentId?: string
}

const SLOT_PATTERN = /\{\{([a-z0-9_]+)\}\}/gi
const GLOSSARY_PATTERN = /\[\[([a-z0-9_]+)\]\]/gi

/** Every slot id referenced by the frame, in order of appearance. */
export const referencedSlots = (frame: string): string[] =>
  [...frame.matchAll(SLOT_PATTERN)].map((m) => m[1]!)

export const referencedGlossary = (frame: string): string[] =>
  [...frame.matchAll(GLOSSARY_PATTERN)].map((m) => m[1]!)

export class PayloadDefect extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PayloadDefect'
  }
}

/**
 * Structural validation. A payload whose frame references a slot that does not
 * exist would render a literal `{{appt_time}}` into a patient letter, which is
 * both a defect and — because the gate would find no time to compare — a
 * silent one.
 */
export const validatePayload = (payload: Payload): void => {
  const slotIds = new Set(payload.slots.map((s) => s.id))
  const missing = referencedSlots(payload.frame).filter((id) => !slotIds.has(id))
  if (missing.length) {
    throw new PayloadDefect(
      `payload ${payload.id}: frame references undefined slots ${missing.join(', ')}`,
    )
  }

  const unused = payload.slots
    .map((s) => s.id)
    .filter((id) => !referencedSlots(payload.frame).includes(id))
  if (unused.length) {
    throw new PayloadDefect(
      `payload ${payload.id}: slots ${unused.join(', ')} are defined but never rendered. ` +
        'An entity the gate checks but the patient never sees is a false assurance.',
    )
  }

  const glossaryIds = new Set(payload.glossary.map((g) => g.id))
  const missingTerms = referencedGlossary(payload.frame).filter((id) => !glossaryIds.has(id))
  if (missingTerms.length) {
    throw new PayloadDefect(
      `payload ${payload.id}: frame references undefined glossary terms ${missingTerms.join(', ')}`,
    )
  }
}

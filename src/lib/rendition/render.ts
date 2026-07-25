/**
 * The rendition service.
 *
 * One payload in, many renditions out: plain language, easy read, large print,
 * translation, audio and braille preview. Every rendition records the slot ids
 * it rendered and where each one landed, so the gate and the entity-highlight
 * interaction both key off ids rather than text.
 */
import { toNumeralSystem, type NumeralSystem } from '../entities/digits'
import { normalise, type EntityKind, type Normalised } from '../entities/normalise'
import {
  referencedGlossary,
  referencedSlots,
  validatePayload,
  type Payload,
  type Slot,
} from '../payload/types'

export type RenditionTarget =
  | 'plain_language'
  | 'easy_read'
  | 'large_print'
  | 'translation'
  | 'audio'
  | 'braille_preview'

export interface RenderedSlot {
  slotId: string
  /** Carried so that a rewrite which changes the text can re-locate this slot
   *  by entity kind and ordinal position rather than by matching its shape. */
  kind: EntityKind
  /** As it appears in this rendition — Eastern Arabic digits for Urdu. */
  rendered: string
  /** Character offsets into the rendition text, for the highlight interaction. */
  start: number
  end: number
  /** The source value's normalised form, carried so the gate does not re-parse
   *  the source for every rendition. */
  sourceNormalised: Normalised
}

export interface Rendition {
  id: string
  payloadId: string
  target: RenditionTarget
  language: string
  languageClass: 'written_spoken' | 'signed' | 'tactile'
  numeralSystem: NumeralSystem
  direction: 'ltr' | 'rtl'
  text: string
  slots: readonly RenderedSlot[]
  /** Set only for audio renditions, and only after synthesis. */
  audio?: {
    modelId: string
    voiceId: string
    seed: number | null
    voiceSettings: Record<string, unknown>
    outputFormat: string
    textHash: string
  }
  /** Easy read cannot release without human approval, and a corrected easy
   *  read never inherits a prior one. */
  humanReview: {
    required: boolean
    status: 'not_required' | 'awaiting_approval' | 'approved' | 'returned_to_author'
  }
}

export class RenditionRefused extends Error {
  constructor(
    readonly reasonCode: string,
    message: string,
  ) {
    super(message)
    this.name = 'RenditionRefused'
  }
}

/** Locale rendering rules. Numeral system is a rendition parameter, recorded
 *  so a re-gate reproduces the same bytes. */
const LOCALES: Record<string, { numerals: NumeralSystem; direction: 'ltr' | 'rtl' }> = {
  'en-GB': { numerals: 'latn', direction: 'ltr' },
  pl: { numerals: 'latn', direction: 'ltr' },
  so: { numerals: 'latn', direction: 'ltr' },
  // Eastern Arabic numerals, per docs/decisions.md D7.
  ur: { numerals: 'arab', direction: 'rtl' },
  // Punjabi in Gurmukhi. Shahmukhi would be arab/rtl — one language, two
  // scripts, which is why script is a rendition parameter and not derived
  // from the language tag alone.
  pa: { numerals: 'guru', direction: 'ltr' },
  bn: { numerals: 'beng', direction: 'ltr' },
}

/** Languages with no practical written form. A written rendition is never
 *  valid for these; they resolve to voice or an interpreter. */
const NO_WRITTEN_FORM = new Set(['syl'])

const SIGNED = new Set(['sgn-gb', 'bsl'])

export interface RenderOptions {
  target: RenditionTarget
  language: string
  /** Supplied by the translation adapter. Frame only — slots and glossary
   *  terms never reach the provider. */
  translatedFrame?: string
  idSuffix?: string
}

/**
 * Produce one rendition.
 *
 * Refuses rather than degrades. A signed language does not get a text
 * rendition, and Sylheti does not get a written one — those are channel class
 * changes, and returning a best-effort rendition would hide that.
 */
export const render = (payload: Payload, options: RenderOptions): Rendition => {
  validatePayload(payload)
  const { target, language } = options

  if (SIGNED.has(language)) {
    throw new RenditionRefused(
      'SIGNED_LANGUAGE_IS_CHANNEL_CLASS_CHANGE',
      `${language} is a signed language. It resolves to video plus an interpreter, ` +
        'never to a rendition. Re-rendering cannot fix this.',
    )
  }

  if (NO_WRITTEN_FORM.has(language) && target !== 'audio') {
    throw new RenditionRefused(
      'NO_PRACTICAL_WRITTEN_FORM',
      `${language} has no script in practical use, so a written rendition is never valid. ` +
        'Resolve to voice or an interpreter.',
    )
  }

  const locale = LOCALES[language] ?? { numerals: 'latn' as NumeralSystem, direction: 'ltr' as const }

  // The frame may have been translated. The slots have not been, and are not.
  let text = options.translatedFrame ?? payload.frame

  // Glossary terms are protected spans: substituted from the approved list,
  // never free-translated. A missing approved translation blocks.
  for (const id of referencedGlossary(text)) {
    const term = payload.glossary.find((g) => g.id === id)
    if (!term) {
      throw new RenditionRefused('GLOSSARY_TERM_UNDEFINED', `glossary term ${id} is not defined`)
    }
    const approved = language === 'en-GB' ? term.term : term.approved[language]
    if (!approved) {
      throw new RenditionRefused(
        'GLOSSARY_TERM_NO_APPROVED_TRANSLATION',
        `glossary term "${term.term}" has no approved ${language} translation. ` +
          'It is not free-translated; this routes to a human.',
      )
    }
    text = text.replaceAll(`[[${id}]]`, approved)
  }

  if (target === 'easy_read') {
    text = toEasyRead(text)
  }

  // Slot substitution, tracking offsets as we go so the highlight interaction
  // has real positions rather than a text search.
  const slots: RenderedSlot[] = []
  for (const id of referencedSlots(text)) {
    const slot = payload.slots.find((s) => s.id === id)
    if (!slot) {
      throw new RenditionRefused('SLOT_UNDEFINED', `slot ${id} is not defined on payload ${payload.id}`)
    }
    const rendered = renderSlot(slot, locale.numerals, target)
    const placeholder = `{{${id}}}`
    const start = text.indexOf(placeholder)
    text = text.replace(placeholder, rendered)
    slots.push({
      slotId: id,
      kind: slot.kind,
      rendered,
      start,
      end: start + rendered.length,
      sourceNormalised: normalise(slot.kind, slot.value),
    })
  }

  const requiresReview = target === 'easy_read'

  return {
    id: `RN-${payload.id}-${target}-${language}${options.idSuffix ?? ''}`,
    payloadId: payload.id,
    target,
    language,
    languageClass: 'written_spoken',
    numeralSystem: locale.numerals,
    direction: locale.direction,
    text,
    slots,
    humanReview: {
      required: requiresReview,
      status: requiresReview ? 'awaiting_approval' : 'not_required',
    },
  }
}

/**
 * Render one slot into the target script.
 *
 * Audio is the exception: a text-to-speech engine reads Latin digits reliably
 * and Eastern Arabic digits unpredictably, so the audio rendition keeps Latin
 * numerals. The spoken output is identical either way, and the round-trip gate
 * compares normalised values rather than script.
 */
const renderSlot = (slot: Slot, numerals: NumeralSystem, target: RenditionTarget): string => {
  if (target === 'audio') return slot.value
  return toNumeralSystem(slot.value, numerals)
}

/**
 * Easy read structural transform: one idea per line, short sentences.
 *
 * This is deliberately mechanical and deliberately not finished — every easy
 * read rendition goes to human approval, and this produces a draft for a person
 * to work on rather than something to send. Presenting an unapproved easy read
 * as finished is the failure this is shaped to avoid.
 */
const toEasyRead = (text: string): string =>
  text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean)
    .join('\n')

/**
 * The safety gate. Two passes, both deterministic, neither using a model.
 *
 *   Pass 1, pre-synthesis — compares normalised entity values between the
 *   source payload and the text about to be rendered or sent.
 *
 *   Pass 2, round-trip — transcribes the generated audio and compares
 *   normalised entities in the transcript against the source. This catches what
 *   pass 1 cannot: a synthesiser that reads 2:30 as 2:13, or a number spoken in
 *   a way that does not survive.
 *
 * Generation is model-based. Validation never is. No model output determines
 * pass or fail anywhere in this file, and there is nowhere for one to be
 * injected — the only inputs are two strings and a slot table.
 */
import { hasMixedNumerals } from '../entities/digits'
import { normaliseSpokenText } from '../entities/spoken'
import {
  describe,
  equal,
  normalise,
  UnparseableEntity,
  type Normalised,
} from '../entities/normalise'
import type { Rendition } from '../rendition/render'
import type { Payload } from '../payload/types'
import {
  RULESET_VERSION,
  ruleForKind,
  structuralRule,
  type ReasonCode,
} from './rules'

export type GatePass = 'pre_synthesis' | 'round_trip'

export interface EntityComparison {
  slotId: string
  kind: string
  sourceRaw: string
  sourceNormalised: string
  renditionRaw: string | null
  renditionNormalised: string | null
  matched: boolean
  ruleId: string
}

export interface GateResult {
  renditionId: string
  pass: GatePass
  outcome: 'passed' | 'blocked'
  rulesetVersion: string
  /** Set only when blocked. The first rule that fired. */
  ruleId: string | null
  reasonCode: ReasonCode | null
  /** Every comparison, kept whole so a block can be explained rather than
   *  asserted. The exception queue renders this side by side. */
  comparisons: readonly EntityComparison[]
  /** Blocks route to a named human. Nothing auto-clears. */
  owner: string | null
  modelUsed: false
}

const OWNER = 'SYN-S5'

/**
 * Pass 1. Compares the rendition's rendered slots against the source values.
 *
 * Because renditions carry slot ids and offsets, this does not search the text
 * for entities — it checks the substitutions that actually happened. An Urdu
 * rendition and its English source share no characters, so any approach that
 * matched on text would be guessing.
 */
export const gatePreSynthesis = (payload: Payload, rendition: Rendition): GateResult => {
  const comparisons: EntityComparison[] = []
  let firstFailure: { ruleId: string; reasonCode: ReasonCode } | null = null

  const fail = (ruleId: string, reasonCode: ReasonCode) => {
    if (!firstFailure) firstFailure = { ruleId, reasonCode }
  }

  // Structural: a rendition that mixes numeral systems is unreadable even if
  // every value is technically correct.
  if (hasMixedNumerals(rendition.text)) {
    const rule = structuralRule('MIXED_NUMERAL_SYSTEMS')
    fail(rule.id, rule.reasonCode)
  }

  for (const slot of payload.slots) {
    const rule = ruleForKind(slot.kind)
    const sourceValue = normalise(slot.kind, slot.value)
    const rendered = rendition.slots.find((s) => s.slotId === slot.id)

    if (!rendered) {
      const missing = structuralRule('ENTITY_MISSING_FROM_RENDITION')
      comparisons.push({
        slotId: slot.id,
        kind: slot.kind,
        sourceRaw: slot.value,
        sourceNormalised: describe(sourceValue),
        renditionRaw: null,
        renditionNormalised: null,
        matched: false,
        ruleId: missing.id,
      })
      fail(missing.id, missing.reasonCode)
      continue
    }

    let renditionValue: Normalised | null = null
    let parseFailed = false
    try {
      renditionValue = normalise(slot.kind, rendered.rendered)
    } catch (error) {
      if (!(error instanceof UnparseableEntity)) throw error
      parseFailed = true
    }

    if (parseFailed || !renditionValue) {
      const parse = structuralRule('ENTITY_UNPARSEABLE')
      comparisons.push({
        slotId: slot.id,
        kind: slot.kind,
        sourceRaw: slot.value,
        sourceNormalised: describe(sourceValue),
        renditionRaw: rendered.rendered,
        renditionNormalised: null,
        matched: false,
        ruleId: parse.id,
      })
      fail(parse.id, parse.reasonCode)
      continue
    }

    const matched = equal(sourceValue, renditionValue)
    comparisons.push({
      slotId: slot.id,
      kind: slot.kind,
      sourceRaw: slot.value,
      sourceNormalised: describe(sourceValue),
      renditionRaw: rendered.rendered,
      renditionNormalised: describe(renditionValue),
      matched,
      ruleId: rule.id,
    })
    if (!matched) fail(rule.id, rule.reasonCode)
  }

  return result(rendition.id, 'pre_synthesis', comparisons, firstFailure)
}

/**
 * Pass 2. Compares entities recovered from a transcript of the generated audio
 * against the source.
 *
 * The transcript is free text rather than slotted, so this pass searches it —
 * but it searches for *parseable values of the expected kind*, never for the
 * source string. A transcript that says "half past two" and one that says
 * "2:30" both normalise to the same value; a transcript that says "two
 * o'clock" does not, and blocks.
 */
export const gateRoundTrip = (
  payload: Payload,
  rendition: Rendition,
  rawTranscript: string,
): GateResult => {
  // A recogniser transcribes what was said, and nobody says "colon". Real
  // Scribe output for "12 August 2026 at 2:30pm" is "twelfth August twenty
  // twenty-six at two thirty PM" — so spoken numerals are recovered to digits
  // before any entity pattern is applied. Without this every entity reads as
  // missing and every audio rendition blocks.
  const transcript = normaliseSpokenText(rawTranscript)
  const comparisons: EntityComparison[] = []
  let firstFailure: { ruleId: string; reasonCode: ReasonCode } | null = null
  const fail = (ruleId: string, reasonCode: ReasonCode) => {
    if (!firstFailure) firstFailure = { ruleId, reasonCode }
  }

  for (const slot of payload.slots) {
    const rule = ruleForKind(slot.kind)
    const sourceValue = normalise(slot.kind, slot.value)
    const found = findInTranscript(slot.kind, transcript, sourceValue)

    if (!found) {
      const missing = structuralRule('ENTITY_MISSING_FROM_RENDITION')
      comparisons.push({
        slotId: slot.id,
        kind: slot.kind,
        sourceRaw: slot.value,
        sourceNormalised: describe(sourceValue),
        renditionRaw: null,
        renditionNormalised: null,
        matched: false,
        ruleId: missing.id,
      })
      fail(missing.id, missing.reasonCode)
      continue
    }

    const matched = equal(sourceValue, found.value)
    comparisons.push({
      slotId: slot.id,
      kind: slot.kind,
      sourceRaw: slot.value,
      sourceNormalised: describe(sourceValue),
      renditionRaw: found.raw,
      renditionNormalised: describe(found.value),
      matched,
      ruleId: rule.id,
    })
    if (!matched) fail(rule.id, rule.reasonCode)
  }

  return result(rendition.id, 'round_trip', comparisons, firstFailure)
}

/**
 * Candidate extraction from free text.
 *
 * Returns the *closest* parseable candidate of the right kind, so that a
 * transcript containing several numbers does not match on whichever appears
 * first. Where nothing of the right kind parses, returns null and the caller
 * blocks — an entity the round-trip cannot find is an entity the patient did
 * not hear.
 */
const CANDIDATE_PATTERNS: Record<string, RegExp> = {
  time: /\b\d{1,2}\s*[:.]\s*\d{2}\s*(?:am|pm|a\.m\.|p\.m\.)?/gi,
  // A spoken date arrives with its ordinal suffix intact — Scribe writes
  // "12th August 2026", not "12 August 2026".
  date: /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}(?:st|nd|rd|th)?\s+[a-z]+\.?,?\s+\d{2,4}|\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4})/gi,
  // Dose and quantity units are kept DISJOINT. Sharing them let the dose
  // candidate search match "14 tablets" and report a confident mismatch
  // against a 75mg source — the gate comparing the right rule to the wrong
  // value, which is worse than finding nothing.
  //
  // Spoken units are spelled out: a recogniser writes "75 milligrams".
  dose: /\b\d+(?:\.\d+)?\s*(?:mg|mcg|µg|g|ml|milligrams?|micrograms?|grams?|millilitres?|milliliters?|units?)\b/gi,
  quantity: /\b\d+(?:\.\d+)?\s*(?:tablets?|capsules?|puffs?|drops?)\b/gi,
  phone: /(?:\+?\d[\d\s().-]{8,}\d)/g,
}

const findInTranscript = (
  kind: string,
  transcript: string,
  target: Normalised,
): { raw: string; value: Normalised } | null => {
  const pattern = CANDIDATE_PATTERNS[kind]
  if (!pattern) {
    // Names and locations have no numeric shape to match, so they are found by
    // asking whether the transcript *contains* the target's normalised form.
    // Normalising the whole transcript and comparing it to the target would
    // never match anything, since the transcript is a whole letter.
    try {
      const haystack = normalise(kind as never, transcript)
      if (!('text' in haystack) || !('text' in target)) return null
      return haystack.text.includes(target.text)
        ? { raw: target.text, value: { ...target } }
        : { raw: haystack.text, value: haystack }
    } catch {
      return null
    }
  }

  const candidates: { raw: string; value: Normalised }[] = []
  for (const match of transcript.matchAll(new RegExp(pattern.source, pattern.flags))) {
    try {
      candidates.push({ raw: match[0], value: normalise(kind as never, match[0]) })
    } catch {
      // Not parseable as this kind. Skip it rather than blocking — a phone
      // number is not a failed date.
    }
  }
  if (!candidates.length) return null

  // Prefer an exact match if one exists anywhere in the transcript; otherwise
  // report the first candidate, which is what the block will be explained
  // against.
  return candidates.find((c) => equal(c.value, target)) ?? candidates[0]!
}

const result = (
  renditionId: string,
  pass: GatePass,
  comparisons: EntityComparison[],
  failure: { ruleId: string; reasonCode: ReasonCode } | null,
): GateResult => ({
  renditionId,
  pass,
  outcome: failure ? 'blocked' : 'passed',
  rulesetVersion: RULESET_VERSION,
  ruleId: failure?.ruleId ?? null,
  reasonCode: failure?.reasonCode ?? null,
  comparisons,
  owner: failure ? OWNER : null,
  modelUsed: false,
})

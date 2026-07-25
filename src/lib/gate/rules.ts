/**
 * The safety gate ruleset.
 *
 * Versioned, enumerated and clinically ownable. Every gate result carries a
 * rule id and this version, so a block can be traced to the rule that fired and
 * the ruleset that was current when it did.
 *
 * Changing any rule means bumping RULESET_VERSION. A gate result whose ruleset
 * version no longer exists cannot be re-explained, which defeats the point of
 * recording it.
 */
import type { EntityKind } from '../entities/normalise'

export const RULESET_VERSION = 'gate-entity-rules-v1.0.0'

export type ReasonCode =
  | 'ENTITY_DATE_DRIFT'
  | 'ENTITY_TIME_DRIFT'
  | 'ENTITY_DOSE_MISMATCH'
  | 'ENTITY_QUANTITY_MISMATCH'
  | 'ENTITY_PHONE_MISMATCH'
  | 'ENTITY_CONTACT_MISMATCH'
  | 'ENTITY_LOCATION_MISMATCH'
  | 'ENTITY_MISSING_FROM_RENDITION'
  | 'ENTITY_UNPARSEABLE'
  | 'MIXED_NUMERAL_SYSTEMS'

export interface Rule {
  id: string
  kind: EntityKind | 'structural'
  reasonCode: ReasonCode
  /** What a human in the exception queue is told. Written for the person who
   *  has to decide, not for a log. */
  description: string
}

const RULES: readonly Rule[] = [
  {
    id: 'GATE-DATE-01',
    kind: 'date',
    reasonCode: 'ENTITY_DATE_DRIFT',
    description: 'The date in this rendition is not the date in the source.',
  },
  {
    id: 'GATE-TIME-01',
    kind: 'time',
    reasonCode: 'ENTITY_TIME_DRIFT',
    description: 'The time in this rendition is not the time in the source.',
  },
  {
    id: 'GATE-DOSE-01',
    kind: 'dose',
    reasonCode: 'ENTITY_DOSE_MISMATCH',
    description: 'The dose in this rendition is not the dose in the source.',
  },
  {
    id: 'GATE-QTY-01',
    kind: 'quantity',
    reasonCode: 'ENTITY_QUANTITY_MISMATCH',
    description: 'The quantity in this rendition is not the quantity in the source.',
  },
  {
    id: 'GATE-PHONE-01',
    kind: 'phone',
    reasonCode: 'ENTITY_PHONE_MISMATCH',
    description: 'The phone number in this rendition is not the one in the source.',
  },
  {
    id: 'GATE-CONTACT-01',
    kind: 'named_contact',
    reasonCode: 'ENTITY_CONTACT_MISMATCH',
    description: 'The named contact in this rendition is not the one in the source.',
  },
  {
    id: 'GATE-LOC-01',
    kind: 'location',
    reasonCode: 'ENTITY_LOCATION_MISMATCH',
    description: 'The location in this rendition is not the one in the source.',
  },
  {
    id: 'GATE-MISSING-01',
    kind: 'structural',
    reasonCode: 'ENTITY_MISSING_FROM_RENDITION',
    description:
      'An entity present in the source is absent from this rendition. A dropped appointment time is not a shorter letter, it is an unusable one.',
  },
  {
    id: 'GATE-PARSE-01',
    kind: 'structural',
    reasonCode: 'ENTITY_UNPARSEABLE',
    description:
      'An entity in this rendition could not be parsed, so it cannot be compared. Unparseable blocks — a gate that cannot read a value must never assume it is correct.',
  },
  {
    id: 'GATE-NUMERAL-01',
    kind: 'structural',
    reasonCode: 'MIXED_NUMERAL_SYSTEMS',
    description:
      'This rendition mixes numeral systems. Half a time in Latin digits and half in Eastern Arabic is unreadable to the person it was rendered for.',
  },
]

const BY_KIND = new Map<string, Rule>(RULES.map((r) => [r.kind, r]))
const BY_ID = new Map<string, Rule>(RULES.map((r) => [r.id, r]))

export const ruleForKind = (kind: EntityKind): Rule => {
  const rule = BY_KIND.get(kind)
  if (!rule) throw new Error(`gate: no rule covers entity kind "${kind}"`)
  return rule
}

export const ruleById = (id: string): Rule => {
  const rule = BY_ID.get(id)
  if (!rule) throw new Error(`gate: no rule with id "${id}" in ${RULESET_VERSION}`)
  return rule
}

export const structuralRule = (reasonCode: ReasonCode): Rule => {
  const rule = RULES.find((r) => r.kind === 'structural' && r.reasonCode === reasonCode)
  if (!rule) throw new Error(`gate: no structural rule for ${reasonCode}`)
  return rule
}

export const allRules = (): readonly Rule[] => RULES

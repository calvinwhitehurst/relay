/**
 * Entity normalisation — the core of the safety gate.
 *
 * Every entity class the gate checks is parsed to a canonical semantic value.
 * Comparison happens on that value and never on text. This is deterministic:
 * no model is involved at any point, and the same input always produces the
 * same output.
 *
 * The gate's credibility rests on this file being boring and correct.
 */
import { toAsciiDigits } from './digits'

export type EntityKind =
  | 'date'
  | 'time'
  | 'dose'
  | 'quantity'
  | 'phone'
  | 'named_contact'
  | 'location'

export type Normalised =
  | { kind: 'date'; iso: string }
  | { kind: 'time'; minutes: number }
  | { kind: 'dose'; value: number; unit: string }
  | { kind: 'quantity'; value: number; unit: string }
  | { kind: 'phone'; digits: string }
  | { kind: 'named_contact'; text: string }
  | { kind: 'location'; text: string }

export class UnparseableEntity extends Error {
  constructor(
    readonly kind: EntityKind,
    readonly raw: string,
  ) {
    super(`cannot parse ${kind} from ${JSON.stringify(raw)}`)
    this.name = 'UnparseableEntity'
  }
}

// ---------------------------------------------------------------- time

/**
 * Meridiem markers across the demo languages. A time rendered in Urdu carries
 * صبح or شام rather than am/pm, and a 24-hour rendition carries neither.
 *
 * Anything absent from this table parses as 24-hour, which is the safe
 * direction: an unrecognised marker produces a value that will not match, and
 * the gate blocks. A gate that guesses is a gate that lets things through.
 */
const MERIDIEM: Record<string, 'am' | 'pm'> = {
  am: 'am', 'a.m.': 'am', 'a.m': 'am',
  pm: 'pm', 'p.m.': 'pm', 'p.m': 'pm',
  morning: 'am', afternoon: 'pm', evening: 'pm',
  // Urdu
  'صبح': 'am', 'دوپہر': 'pm', 'شام': 'pm',
  // Polish
  rano: 'am', 'po południu': 'pm', wieczorem: 'pm',
  // Somali
  subaxnimo: 'am', galabnimo: 'pm',
}

const parseTime = (raw: string): Normalised => {
  const text = toAsciiDigits(raw).toLowerCase().trim()
  const match = text.match(/(\d{1,2})\s*[:.]\s*(\d{2})/)
  if (!match) throw new UnparseableEntity('time', raw)

  let hours = Number(match[1])
  const minutes = Number(match[2])
  if (minutes > 59 || hours > 23) throw new UnparseableEntity('time', raw)

  const rest = text.slice(0, match.index) + text.slice(match.index! + match[0].length)
  let meridiem: 'am' | 'pm' | undefined
  for (const [marker, value] of Object.entries(MERIDIEM)) {
    if (rest.includes(marker)) {
      meridiem = value
      break
    }
  }

  if (meridiem === 'pm' && hours < 12) hours += 12
  if (meridiem === 'am' && hours === 12) hours = 0
  // With no marker the value is taken as given. A 12-hour rendition that drops
  // its meridiem is genuinely ambiguous, and the gate should block rather than
  // assume the reading that happens to match.

  return { kind: 'time', minutes: hours * 60 + minutes }
}

// ---------------------------------------------------------------- date

const MONTHS: Record<string, number> = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9,
  oct: 10, nov: 11, dec: 12,
}

const parseDate = (raw: string): Normalised => {
  const text = toAsciiDigits(raw).toLowerCase().trim()

  // ISO first — unambiguous, so it never reaches the day/month guesswork below.
  const iso = text.match(/(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return { kind: 'date', iso: `${iso[1]}-${iso[2]}-${iso[3]}` }

  // "12 August 2026" / "August 12 2026" / "12 aug 26"
  const named = text.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)\.?,?\s+(\d{2,4})/)
  if (named && MONTHS[named[2]!] !== undefined) {
    return {
      kind: 'date',
      iso: buildIso(Number(named[1]), MONTHS[named[2]!]!, Number(named[3])),
    }
  }
  const namedFirst = text.match(/([a-z]+)\.?\s+(\d{1,2})\D+(\d{2,4})/)
  if (namedFirst && MONTHS[namedFirst[1]!] !== undefined) {
    return {
      kind: 'date',
      iso: buildIso(Number(namedFirst[2]), MONTHS[namedFirst[1]!]!, Number(namedFirst[3])),
    }
  }

  // Numeric. Day-first only: this is a UK health service and 12/08 is
  // 12 August. Interpreting it as December 8th would be a silent, plausible,
  // four-month error — exactly the class of failure this gate exists to catch.
  const numeric = text.match(/(\d{1,2})\s*[/\-.]\s*(\d{1,2})\s*[/\-.]\s*(\d{2,4})/)
  if (numeric) {
    const day = Number(numeric[1])
    const month = Number(numeric[2])
    if (month > 12) throw new UnparseableEntity('date', raw)
    return { kind: 'date', iso: buildIso(day, month, Number(numeric[3])) }
  }

  throw new UnparseableEntity('date', raw)
}

const buildIso = (day: number, month: number, year: number): string => {
  const fullYear = year < 100 ? 2000 + year : year
  if (day < 1 || day > 31 || month < 1 || month > 12) {
    throw new UnparseableEntity('date', `${day}/${month}/${year}`)
  }
  return `${fullYear}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

// ---------------------------------------------------------------- dose

/** Unit aliases fold to a canonical form. Milligram spelled out, abbreviated
 *  or transliterated is the same dose. */
const UNITS: Record<string, string> = {
  mg: 'mg', milligram: 'mg', milligrams: 'mg', mgs: 'mg',
  g: 'g', gram: 'g', grams: 'g',
  mcg: 'mcg', microgram: 'mcg', micrograms: 'mcg', µg: 'mcg',
  ml: 'ml', millilitre: 'ml', millilitres: 'ml', milliliter: 'ml',
  unit: 'unit', units: 'unit',
  tablet: 'tablet', tablets: 'tablet', tab: 'tablet', tabs: 'tablet',
  capsule: 'capsule', capsules: 'capsule',
  puff: 'puff', puffs: 'puff',
  drop: 'drop', drops: 'drop',
}

const parseMeasure = (kind: 'dose' | 'quantity', raw: string): Normalised => {
  const text = toAsciiDigits(raw).toLowerCase().trim()
  const match = text.match(/(\d+(?:\.\d+)?)\s*([a-zµ]+)?/)
  if (!match) throw new UnparseableEntity(kind, raw)

  const value = Number(match[1])
  const rawUnit = match[2]
  const unit = rawUnit ? (UNITS[rawUnit] ?? rawUnit) : ''

  return kind === 'dose'
    ? { kind: 'dose', value, unit }
    : { kind: 'quantity', value, unit }
}

// ---------------------------------------------------------------- phone

const parsePhone = (raw: string): Normalised => {
  let digits = toAsciiDigits(raw).replace(/[^\d+]/g, '')
  // UK international form folds to the national one, so +44 20 7946 0000 and
  // 020 7946 0000 compare equal.
  if (digits.startsWith('+44')) digits = `0${digits.slice(3)}`
  else if (digits.startsWith('0044')) digits = `0${digits.slice(4)}`
  digits = digits.replace(/\+/g, '')
  if (digits.length < 7) throw new UnparseableEntity('phone', raw)
  return { kind: 'phone', digits }
}

// ---------------------------------------------------------------- text

/**
 * Names and locations are never translated — they are typed slots, substituted
 * after translation. So the comparison is a fold of case, whitespace and
 * accents rather than anything semantic.
 */
const normaliseText = (kind: 'named_contact' | 'location', raw: string): Normalised => {
  const text = raw
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) throw new UnparseableEntity(kind, raw)
  return kind === 'named_contact' ? { kind, text } : { kind, text }
}

// ---------------------------------------------------------------- api

export const normalise = (kind: EntityKind, raw: string): Normalised => {
  switch (kind) {
    case 'time': return parseTime(raw)
    case 'date': return parseDate(raw)
    case 'dose': return parseMeasure('dose', raw)
    case 'quantity': return parseMeasure('quantity', raw)
    case 'phone': return parsePhone(raw)
    case 'named_contact': return normaliseText('named_contact', raw)
    case 'location': return normaliseText('location', raw)
  }
}

/** Structural equality on normalised values. Deterministic, and total: two
 *  values of different kinds are never equal. */
export const equal = (a: Normalised, b: Normalised): boolean => {
  if (a.kind !== b.kind) return false
  switch (a.kind) {
    case 'date': return a.iso === (b as typeof a).iso
    case 'time': return a.minutes === (b as typeof a).minutes
    case 'dose':
    case 'quantity': {
      const other = b as typeof a
      return a.value === other.value && a.unit === other.unit
    }
    case 'phone': return a.digits === (b as typeof a).digits
    case 'named_contact':
    case 'location': return a.text === (b as typeof a).text
  }
}

/** Human-readable form for a gate result, so a block can be explained to the
 *  person who has to act on it rather than shown as a hash. */
export const describe = (value: Normalised): string => {
  switch (value.kind) {
    case 'date': return value.iso
    case 'time': {
      const h = Math.floor(value.minutes / 60)
      const m = value.minutes % 60
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
    }
    case 'dose':
    case 'quantity': return `${value.value}${value.unit ? ` ${value.unit}` : ''}`
    case 'phone': return value.digits
    case 'named_contact':
    case 'location': return value.text
  }
}

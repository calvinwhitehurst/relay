/**
 * The reach report — the join between the needs flag and the send log.
 *
 * This is the unclaimed position. A director of patient experience evidencing
 * AIS compliance today exports flags from the EPR, exports sends from the
 * outbound vendor, joins them by hand in a spreadsheet, and discovers the join
 * is impossible because the send log records *format produced*, not *format
 * matched to a recorded need*. They report a proxy and know it is a proxy.
 *
 * So this module computes the join rather than reading a precomputed number,
 * and it carries the counts that produced every rate. A number a commissioner
 * cannot walk back to the contacts underneath it is a number they cannot use.
 *
 * Three rules that are not style choices:
 *
 *   A cohort with no recorded need reports `null`, never `false` and never `0`.
 *   Zero reads as a low score. Absent is the honest picture, and it is the
 *   thing the product exists to fix.
 *
 *   Counts below the suppression threshold render as suppressed, never as a
 *   number and never as blank.
 *
 *   Rates are always accompanied by the counts. The reach number is four
 *   counts, not one percentage.
 */
import { baselineIsIllustrative, getKpi } from '../blueprint/loader'

export interface DeliveryRow {
  id: string
  patientId: string
  channel: string
  needFormat: string | null
  needLanguage: string | null
  sentFormat: string | null
  sentLanguage: string | null
  /** Null where no need was recorded — undefined is not the same as unmatched. */
  formatMatched: boolean | null
  reachedInFormat: boolean | null
  delivered: boolean
}

export interface PatientRow {
  id: string
  hasNeedsRecord: boolean
  needLanguage: string | null
  needFormat: string | null
  /** What the patient actually speaks, which is not always what was recorded. */
  spokenLanguage: string | null
}

export type Suppressed = 'suppressed'
export type Countable = number | Suppressed

export interface ReachCounts {
  /** 1. Contacts sent to this cohort. */
  sends: number
  /** 2. Of those, how many were delivered at all. */
  delivered: number
  /** 3. Of those, how many matched the recorded need. Null where none exists. */
  formatMatched: number | null
  /** 4. Of those, how many were confirmed received in that format. */
  reachedInFormat: number | null
}

/**
 * The reach chain — four counts, presented as a visible join (ANN-F1-02).
 *
 * It starts from the **whole population**, not from the people with a record.
 * That ordering is the argument: reporting against the smaller denominator
 * would flatter the service by excluding exactly the people the standard exists
 * to protect. The drop between step 1 and step 2 is the finding.
 *
 * Never collapsed into a single compliance percentage. A percentage conceals
 * where the population is lost; the join names it.
 */
export interface ReachChainStep {
  step: 1 | 2 | 3 | 4
  label: string
  count: number
  /** The full sentence a screen reader gets, not the digit alone. */
  accessibleName: string
  /** Set where this step loses people, naming how many and why. */
  loss: { count: number; reason: string } | null
}

export const reachChain = (
  patients: readonly PatientRow[],
  deliveries: readonly DeliveryRow[],
): readonly ReachChainStep[] => {
  const total = patients.length
  const withRecord = patients.filter((p) => p.hasNeedsRecord).length

  const byPatient = new Map<string, DeliveryRow[]>()
  for (const d of deliveries) {
    byPatient.set(d.patientId, [...(byPatient.get(d.patientId) ?? []), d])
  }

  /**
   * Steps 3 and 4 count a patient only where **every** contact met their need.
   *
   * "At least once" is the wrong bar and produces a flattering chain. A patient
   * who received four usable letters and one they could not read was failed
   * that fifth time, and the fifth might have been the one about fasting before
   * surgery. The standard is per contact; this chain is per patient, so the
   * honest join is the one that counts a patient as reached only when the
   * service did not miss them at all.
   */
  const everyContactMatched = (p: PatientRow) => {
    const sends = byPatient.get(p.id) ?? []
    return (
      sends.length > 0 &&
      sends.every((d) => matchFlag(d.formatMatched, 'formatMatched', d.id) === true)
    )
  }

  const everyContactConfirmed = (p: PatientRow) => {
    const sends = byPatient.get(p.id) ?? []
    return (
      sends.length > 0 &&
      sends.every((d) => matchFlag(d.reachedInFormat, 'reachedInFormat', d.id) === true)
    )
  }

  const sentInFormat = patients.filter((p) => p.hasNeedsRecord && everyContactMatched(p)).length
  const confirmed = patients.filter((p) => p.hasNeedsRecord && everyContactConfirmed(p)).length

  const sentence = (n: number, what: string) => `${n.toLocaleString('en-GB')} patients ${what}`

  return [
    {
      step: 1,
      label: 'In the cohort',
      count: total,
      accessibleName: `Step 1 of 4. ${sentence(total, 'in the cohort.')}`,
      loss: null,
    },
    {
      step: 2,
      label: 'Have a communication need recorded',
      count: withRecord,
      accessibleName: `Step 2 of 4. ${sentence(withRecord, 'have a communication need recorded.')}`,
      loss: {
        count: total - withRecord,
        reason: `${(total - withRecord).toLocaleString('en-GB')} patients have no communication need recorded`,
      },
    },
    {
      step: 3,
      label: 'Sent in their recorded format',
      count: sentInFormat,
      accessibleName: `Step 3 of 4. ${sentence(sentInFormat, 'were sent something in their recorded format.')}`,
      loss: {
        count: withRecord - sentInFormat,
        reason: `${(withRecord - sentInFormat).toLocaleString('en-GB')} were sent something that did not match their record`,
      },
    },
    {
      step: 4,
      label: 'Confirmed received in that format',
      count: confirmed,
      accessibleName: `Step 4 of 4. ${sentence(confirmed, 'confirmed receipt in that format.')}`,
      loss: {
        count: sentInFormat - confirmed,
        // Sent is an act by the service. Confirmed is a fact about the patient.
        // Collapsing the two overstates reach.
        reason: `${(sentInFormat - confirmed).toLocaleString('en-GB')} sent but not confirmed received`,
      },
    },
  ]
}

export interface CohortRow {
  cohort: string
  dimension: 'language' | 'format' | 'no_need_recorded'
  counts: ReachCounts
  /** Rates are derived and always shown beside their counts. Null where the
   *  denominator is undefined rather than zero. */
  formatMatchRatePct: number | null
  reachedInFormatPct: number | null
  /**
   * How a consumer must render this row. `absent` means the cohort genuinely
   * has no recorded need, so a rate is undefined — not zero.
   */
  renderAs: 'value' | 'absent' | 'suppressed'
  /** Shown on screen. Never a bare code. */
  word: string
  patients: number
}

export interface ReachReport {
  rows: readonly CohortRow[]
  totals: ReachCounts
  suppressionThreshold: number
  /** Read from the blueprint, never remembered by a person. */
  baselineIsIllustrative: boolean
  baseline: string | null
  measuredAgainst: 'needs_record.language' | 'cohort.spoken_language'
  caveat: string
}

const SUPPRESSION_THRESHOLD = 5

const pct = (numerator: number, denominator: number): number | null =>
  denominator === 0 ? null : Math.round((1000 * numerator) / denominator) / 10

/**
 * Strict tri-state read of a match flag.
 *
 * Never truthy-tests. An upstream generator once emitted `[]` where `false`
 * belonged, and an empty array is truthy in JavaScript — so 28 unmatched sends
 * counted as matched and every cohort reported a 100% format-match rate. Two
 * defects compounding into precisely the flattering number this report exists
 * to replace.
 *
 * Anything that is not a boolean or null is a data defect, and it throws rather
 * than being coerced. A reach report that quietly absorbs bad input is worse
 * than one that will not build.
 */
const matchFlag = (value: unknown, field: string, id: string): boolean | null => {
  if (value === null || value === undefined) return null
  if (typeof value === 'boolean') return value
  throw new Error(
    `delivery ${id}: ${field} is ${JSON.stringify(value)}, which is neither a boolean nor null. ` +
      'A match flag must be true, false, or null where no need was recorded — ' +
      'never a value that merely evaluates as one.',
  )
}

/**
 * Build the report.
 *
 * `measuredAgainst` defaults to spoken language, and that default is the whole
 * argument. Measure response against the *record* and the failure disappears,
 * because the record is wrong or empty for exactly the people who did not
 * answer. A consumer that quietly switches produces a flattering number and
 * does not know why — so the choice is recorded on the report itself.
 */
export const buildReachReport = (
  patients: readonly PatientRow[],
  deliveries: readonly DeliveryRow[],
  options: { measuredAgainst?: 'needs_record.language' | 'cohort.spoken_language' } = {},
): ReachReport => {
  const measuredAgainst = options.measuredAgainst ?? 'cohort.spoken_language'
  const byId = new Map(patients.map((p) => [p.id, p]))

  interface Bucket extends ReachCounts {
    patients: Set<string>
    hasNeed: boolean
  }
  const buckets = new Map<string, Bucket>()

  const bucket = (key: string, hasNeed: boolean): Bucket => {
    let found = buckets.get(key)
    if (!found) {
      found = {
        sends: 0,
        delivered: 0,
        formatMatched: hasNeed ? 0 : null,
        reachedInFormat: hasNeed ? 0 : null,
        patients: new Set(),
        hasNeed,
      }
      buckets.set(key, found)
    }
    return found
  }

  for (const delivery of deliveries) {
    const patient = byId.get(delivery.patientId)
    if (!patient) continue

    const language =
      measuredAgainst === 'cohort.spoken_language'
        ? patient.spokenLanguage
        : patient.needLanguage

    const keys = patient.hasNeedsRecord
      ? [`language:${language ?? 'unknown'}`, `format:${patient.needFormat ?? 'unknown'}`]
      : ['no_need_recorded']

    for (const key of keys) {
      const b = bucket(key, patient.hasNeedsRecord)
      b.sends += 1
      b.patients.add(patient.id)
      if (delivery.delivered) b.delivered += 1
      // Null propagates. A patient with no recorded need contributes to sends
      // and to delivered, and to neither match count — because there is nothing
      // to match against, not because the match failed.
      if (b.formatMatched !== null && matchFlag(delivery.formatMatched, 'formatMatched', delivery.id) === true) {
        b.formatMatched += 1
      }
      if (
        b.reachedInFormat !== null &&
        matchFlag(delivery.reachedInFormat, 'reachedInFormat', delivery.id) === true
      ) {
        b.reachedInFormat += 1
      }
    }
  }

  const rows: CohortRow[] = [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, b]) => {
      const [dimensionRaw, ...rest] = key.split(':')
      const dimension =
        key === 'no_need_recorded' ? 'no_need_recorded' : (dimensionRaw as 'language' | 'format')
      const cohort = key === 'no_need_recorded' ? 'No communication need recorded' : rest.join(':')

      const suppressed = b.patients.size > 0 && b.patients.size < SUPPRESSION_THRESHOLD

      return {
        cohort,
        dimension,
        counts: {
          sends: b.sends,
          delivered: b.delivered,
          formatMatched: b.formatMatched,
          reachedInFormat: b.reachedInFormat,
        },
        formatMatchRatePct: b.formatMatched === null ? null : pct(b.formatMatched, b.sends),
        reachedInFormatPct: b.reachedInFormat === null ? null : pct(b.reachedInFormat, b.sends),
        renderAs: !b.hasNeed ? 'absent' : suppressed ? 'suppressed' : 'value',
        word: !b.hasNeed
          ? 'No communication need recorded'
          : suppressed
            ? `Suppressed — fewer than ${SUPPRESSION_THRESHOLD} patients`
            : 'Reached in the recorded format',
        patients: b.patients.size,
      }
    })

  const totals = deliveries.reduce<ReachCounts>(
    (acc, d) => ({
      sends: acc.sends + 1,
      delivered: acc.delivered + (d.delivered ? 1 : 0),
      formatMatched:
        (acc.formatMatched ?? 0) + (matchFlag(d.formatMatched, 'formatMatched', d.id) === true ? 1 : 0),
      reachedInFormat:
        (acc.reachedInFormat ?? 0) +
        (matchFlag(d.reachedInFormat, 'reachedInFormat', d.id) === true ? 1 : 0),
    }),
    { sends: 0, delivered: 0, formatMatched: 0, reachedInFormat: 0 },
  )

  const kpi = getKpi('format_match_rate')

  return {
    rows,
    totals,
    suppressionThreshold: SUPPRESSION_THRESHOLD,
    baselineIsIllustrative: baselineIsIllustrative('format_match_rate'),
    baseline: kpi.baseline ?? null,
    measuredAgainst,
    caveat:
      measuredAgainst === 'cohort.spoken_language'
        ? 'Measured against the language the patient actually speaks. Measuring against the ' +
          'record hides the failure, because the record is wrong or empty for exactly the ' +
          'people who did not answer.'
        : 'Measured against the language on the record. This flatters the result — the record ' +
          'is wrong or empty for exactly the people who did not answer.',
  }
}

/**
 * Walk a cohort back to the contacts underneath it. The evidence trail is the
 * product: a number a commissioner cannot open is a number they cannot defend.
 */
export const contactsBehind = (
  report: ReachReport,
  patients: readonly PatientRow[],
  deliveries: readonly DeliveryRow[],
  cohort: string,
): readonly DeliveryRow[] => {
  const row = report.rows.find((r) => r.cohort === cohort)
  if (!row) throw new Error(`no cohort "${cohort}" in this report`)

  const byId = new Map(patients.map((p) => [p.id, p]))
  return deliveries.filter((d) => {
    const patient = byId.get(d.patientId)
    if (!patient) return false
    if (row.dimension === 'no_need_recorded') return !patient.hasNeedsRecord
    if (row.dimension === 'format') return patient.needFormat === cohort
    return (
      (report.measuredAgainst === 'cohort.spoken_language'
        ? patient.spokenLanguage
        : patient.needLanguage) === cohort
    )
  })
}

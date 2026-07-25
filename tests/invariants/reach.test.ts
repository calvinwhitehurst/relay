/**
 * The reach report. Phase 5.
 *
 * These run against the generated fixture pack rather than hand-made rows,
 * because the properties that matter — a cold-start cohort rendering absent,
 * suppression holding — only appear at population scale.
 */
import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  buildReachReport,
  contactsBehind,
  type DeliveryRow,
  type PatientRow,
} from '@/lib/evidence/reach'

const OUT = join(process.cwd(), 'out')
const hasPack = existsSync(join(OUT, '05-deliveries.json'))
const load = (name: string) => JSON.parse(readFileSync(join(OUT, name), 'utf8'))

const packPatients = (): PatientRow[] =>
  load('02-patients.json').map((p: Record<string, any>) => ({
    id: p.id,
    hasNeedsRecord: Boolean(p.needs_record),
    needLanguage: p.needs_record?.language ?? null,
    needFormat: p.needs_record?.format ?? null,
    spokenLanguage: p.cohort?.spoken_language ?? null,
  }))

const packDeliveries = (): DeliveryRow[] =>
  load('05-deliveries.json').map((d: Record<string, any>) => ({
    id: d.id,
    patientId: d.patient_id,
    channel: d.channel,
    needFormat: d.need_format,
    needLanguage: d.need_language,
    sentFormat: d.sent_format,
    sentLanguage: d.sent_language,
    formatMatched: d.format_matched,
    reachedInFormat: d.reached_in_format,
    delivered: d.delivered,
  }))

// ---------------------------------------------------------------- unit cases

const patients: PatientRow[] = [
  { id: 'P1', hasNeedsRecord: true, needLanguage: 'bn', needFormat: 'easy_read', spokenLanguage: 'ur' },
  { id: 'P2', hasNeedsRecord: true, needLanguage: 'bn', needFormat: 'easy_read', spokenLanguage: 'bn' },
  { id: 'P5', hasNeedsRecord: false, needLanguage: null, needFormat: null, spokenLanguage: 'so' },
]

const delivery = (over: Partial<DeliveryRow> & Pick<DeliveryRow, 'id' | 'patientId'>): DeliveryRow => ({
  channel: 'sms',
  needFormat: null,
  needLanguage: null,
  sentFormat: null,
  sentLanguage: null,
  formatMatched: null,
  reachedInFormat: null,
  delivered: true,
  ...over,
})

describe('the cold-start cohort', () => {
  const report = buildReachReport(patients, [
    delivery({ id: 'D1', patientId: 'P1', formatMatched: true, reachedInFormat: true }),
    delivery({ id: 'D2', patientId: 'P5' }),
  ])

  const coldStart = () => report.rows.find((r) => r.dimension === 'no_need_recorded')!

  it('renders as absent, never as zero', () => {
    // A zero is a lie that reads as a low score. Absent is the honest picture.
    expect(coldStart().renderAs).toBe('absent')
    expect(coldStart().counts.formatMatched).toBeNull()
    expect(coldStart().formatMatchRatePct).toBeNull()
  })

  it('is never hidden', () => {
    expect(coldStart()).toBeDefined()
    expect(coldStart().counts.sends).toBe(1)
  })

  it('carries a word rather than an empty cell', () => {
    expect(coldStart().word).toBe('No communication need recorded')
  })

  it('still counts the send and the delivery', () => {
    // She was contacted. What is undefined is whether it matched a need, not
    // whether anything happened.
    expect(coldStart().counts.sends).toBe(1)
    expect(coldStart().counts.delivered).toBe(1)
  })
})

describe('counts, not one percentage', () => {
  it('carries four counts on every row', () => {
    const report = buildReachReport(patients, [
      delivery({ id: 'D1', patientId: 'P1', formatMatched: true, reachedInFormat: true }),
      delivery({ id: 'D2', patientId: 'P1', formatMatched: true, reachedInFormat: false }),
    ])
    const row = report.rows.find((r) => r.dimension === 'language')!
    expect(row.counts).toMatchObject({ sends: 2, delivered: 2, formatMatched: 2, reachedInFormat: 1 })
    expect(row.reachedInFormatPct).toBe(50)
  })
})

describe('measured against', () => {
  const deliveries = [delivery({ id: 'D1', patientId: 'P1', formatMatched: true })]

  it('defaults to the language the patient actually speaks', () => {
    const report = buildReachReport(patients, deliveries)
    expect(report.measuredAgainst).toBe('cohort.spoken_language')
    expect(report.rows.some((r) => r.cohort === 'ur')).toBe(true)
  })

  it('records the choice on the report, and says what it costs', () => {
    const flattering = buildReachReport(patients, deliveries, {
      measuredAgainst: 'needs_record.language',
    })
    expect(flattering.rows.some((r) => r.cohort === 'bn')).toBe(true)
    expect(flattering.caveat).toMatch(/flatters/)
  })
})

describe('illustrative baselines', () => {
  it('reads the flag from the blueprint rather than remembering it', () => {
    const report = buildReachReport(patients, [delivery({ id: 'D1', patientId: 'P1' })])
    expect(report.baselineIsIllustrative).toBe(true)
    expect(report.baseline).toBe('74%')
  })
})

// ---------------------------------------------------------------- pack scale

describe.runIf(hasPack)('against the generated pack', () => {
  it('renders the cold-start cohort absent at population scale', () => {
    const report = buildReachReport(packPatients(), packDeliveries())
    const coldStart = report.rows.find((r) => r.dimension === 'no_need_recorded')!
    expect(coldStart.renderAs).toBe('absent')
    expect(coldStart.counts.formatMatched).toBeNull()
    expect(coldStart.patients).toBeGreaterThan(100)
  })

  it('suppresses small cohorts rather than publishing or blanking them', () => {
    const report = buildReachReport(packPatients(), packDeliveries())
    const suppressed = report.rows.filter((r) => r.renderAs === 'suppressed')
    for (const row of suppressed) {
      expect(row.patients).toBeLessThan(report.suppressionThreshold)
      expect(row.word).toMatch(/^Suppressed/)
    }
  })

  it('produces a materially different picture measured against record vs spoken', () => {
    // The whole argument. If these agreed, the record would not be the problem.
    const patients = packPatients()
    const deliveries = packDeliveries()
    const bySpoken = buildReachReport(patients, deliveries)
    const byRecord = buildReachReport(patients, deliveries, {
      measuredAgainst: 'needs_record.language',
    })
    const cohorts = (r: typeof bySpoken) =>
      new Set(r.rows.filter((x) => x.dimension === 'language').map((x) => x.cohort))
    expect(cohorts(bySpoken)).not.toEqual(cohorts(byRecord))
  })

  it('walks a cohort back to the contacts underneath it', () => {
    const patients = packPatients()
    const deliveries = packDeliveries()
    const report = buildReachReport(patients, deliveries)
    const behind = contactsBehind(report, patients, deliveries, 'No communication need recorded')
    expect(behind.length).toBeGreaterThan(0)
    for (const d of behind) {
      expect(patients.find((p) => p.id === d.patientId)!.hasNeedsRecord).toBe(false)
    }
  })
})

describe('a match flag is never truthy-tested', () => {
  it('rejects a non-boolean rather than coercing it', () => {
    // The bug this replaces: an upstream generator emitted [] where false
    // belonged, [] is truthy in JavaScript, and every cohort reported a 100%
    // format-match rate. Two defects compounding into a flattering number.
    expect(() =>
      buildReachReport(patients, [
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        delivery({ id: 'D1', patientId: 'P1', formatMatched: [] as any }),
      ]),
    ).toThrow(/neither a boolean nor null/)
  })

  it('counts false as unmatched, not as absent', () => {
    const report = buildReachReport(patients, [
      delivery({ id: 'D1', patientId: 'P1', formatMatched: true }),
      delivery({ id: 'D2', patientId: 'P1', formatMatched: false }),
    ])
    const row = report.rows.find((r) => r.dimension === 'language')!
    expect(row.counts.sends).toBe(2)
    expect(row.counts.formatMatched).toBe(1)
    expect(row.formatMatchRatePct).toBe(50)
  })
})

/**
 * Phase 5 checkpoint: the reach join, at population scale.
 *
 * Run: npm run demo:reach   (requires npm run fixtures first)
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildReachReport, type DeliveryRow, type PatientRow } from '../src/lib/evidence/reach'

const OUT = join(process.cwd(), 'out')
const load = (n: string) => JSON.parse(readFileSync(join(OUT, n), 'utf8'))

const dim = (s: string) => `\x1b[2m${s}\x1b[0m`
const bold = (s: string) => `\x1b[1m${s}\x1b[0m`
const red = (s: string) => `\x1b[31m${s}\x1b[0m`
const rule = (l: string) => console.log(`\n${bold(l)}\n${'─'.repeat(84)}`)

const patients: PatientRow[] = load('02-patients.json').map((p: any) => ({
  id: p.id,
  hasNeedsRecord: Boolean(p.needs_record),
  needLanguage: p.needs_record?.language ?? null,
  needFormat: p.needs_record?.format ?? null,
  spokenLanguage: p.cohort?.spoken_language ?? null,
}))

const deliveries: DeliveryRow[] = load('05-deliveries.json').map((d: any) => ({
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

const report = buildReachReport(patients, deliveries)

rule('Reach, by spoken language — the join, not a proxy')
console.log(
  dim('  cohort         patients   sends  delivered  matched  reached   match%  reach%'),
)
for (const row of report.rows.filter((r) => r.dimension === 'language')) {
  const n = (v: number | null | 'suppressed') => (v === null ? '—' : String(v))
  console.log(
    `  ${row.cohort.padEnd(14)} ${String(row.patients).padStart(8)} ${String(row.counts.sends).padStart(7)} ` +
      `${String(row.counts.delivered).padStart(10)} ${n(row.counts.formatMatched).padStart(8)} ` +
      `${n(row.counts.reachedInFormat).padStart(8)} ${n(row.formatMatchRatePct).padStart(8)} ` +
      `${n(row.reachedInFormatPct).padStart(7)}` +
      (row.renderAs === 'suppressed' ? red('  suppressed') : ''),
  )
}

rule('The row everyone will want to delete')
const cold = report.rows.find((r) => r.dimension === 'no_need_recorded')!
console.log(`  ${bold(cold.word)}`)
console.log(`  patients: ${cold.patients}   sends: ${cold.counts.sends}   delivered: ${cold.counts.delivered}`)
console.log(`  format matched: ${cold.counts.formatMatched === null ? red('— undefined, not zero') : cold.counts.formatMatched}`)
console.log(`  render as:      ${cold.renderAs}`)
console.log(
  dim(
    '\n  A zero here reads as a low score. It is not a low score — there is nothing\n' +
      '  to score against. This is the honest picture of every trust today, and it is\n' +
      '  the thing the product exists to fix.',
  ),
)

rule('Measured against the record instead — the flattering number')
const flattering = buildReachReport(patients, deliveries, { measuredAgainst: 'needs_record.language' })
const langRows = (r: typeof report) => r.rows.filter((x) => x.dimension === 'language')
console.log(`  cohorts visible by spoken language: ${langRows(report).length}`)
console.log(`  cohorts visible by recorded language: ${langRows(flattering).length}`)
console.log(dim(`\n  ${report.caveat}`))

rule('Illustrative baseline')
console.log(`  format_match_rate baseline: ${report.baseline}`)
console.log(`  illustrative:               ${report.baselineIsIllustrative}`)
console.log(
  dim(
    '\n  Read from the blueprint flag, not from anyone remembering. Never presented\n' +
      '  as measured to a commissioner, an auditor or a funder.\n',
  ),
)

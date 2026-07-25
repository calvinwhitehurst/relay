/**
 * Phase 4 checkpoint: the correction fan-out, and the clock changing the answer.
 *
 * Run: npm run demo:correction
 */
import {
  resolveCorrection,
  type CorrectionInput,
  type InFlightContact,
} from '../src/lib/correction/orchestrate'

const rule = (label: string) => console.log(`\n\x1b[1m${label}\x1b[0m\n${'─'.repeat(78)}`)
const dim = (s: string) => `\x1b[2m${s}\x1b[0m`
const green = (s: string) => `\x1b[32m${s}\x1b[0m`
const amber = (s: string) => `\x1b[33m${s}\x1b[0m`
const red = (s: string) => `\x1b[31m${s}\x1b[0m`

const COLOUR: Record<string, (s: string) => string> = {
  corrected_in_session: green,
  recalled: green,
  superseded: amber,
  held: amber,
  rebooking_required: amber,
  unrecallable: red,
}

const T0 = new Date('2026-08-01T09:00:00Z')
const at = (h: number) => new Date(T0.getTime() + h * 3_600_000)

const contacts: InFlightContact[] = [
  { id: 'CT-A', channel: 'voice', state: 'in_session', since: T0, language: 'bn', format: null },
  { id: 'CT-B', channel: 'sms', state: 'dispatched', since: T0, language: 'bn', format: null },
  { id: 'CT-C', channel: 'letter', state: 'queued', since: T0, language: 'bn', format: 'easy_read' },
  { id: 'CT-D', channel: 'braille', state: 'pre_dispatch', since: T0, language: 'bn', format: null },
  { id: 'CT-E', channel: 'video', state: 'interpreter_booked', since: T0, language: 'bn', format: null },
]

const base: CorrectionInput = {
  patientId: 'SYN-P1',
  trigger: 'inbound_language_detected',
  fromLanguage: 'bn',
  toLanguage: 'ur',
  toLanguageClass: 'written_spoken',
  confidence: 0.71,
  now: T0,
  contacts,
}

const show = (now: Date) => {
  const result = resolveCorrection({ ...base, now })
  for (const c of result.contacts) {
    const paint = COLOUR[c.outcome] ?? ((s: string) => s)
    const approver = c.approverRequired ? red('  approver required') : ''
    const lag = c.arrivalLagDays && c.outcome === 'unrecallable' ? red(`  +${c.arrivalLagDays}d arrival lag`) : ''
    console.log(`  ${c.channel.padEnd(9)} ${paint(c.word.padEnd(44))} ${c.marginalCost.padEnd(10)}${approver}${lag}`)
  }
  return result
}

rule('Rukhsana answers the day-3 call in Urdu. Her record says Bengali.')
console.log(dim('  Four contacts are in flight. Detection confidence 0.71.\n'))
console.log(dim('  channel   outcome                                      cost'))
const t0 = show(T0)

rule('Every row explains itself')
for (const c of t0.contacts) {
  console.log(`  ${c.channel}`)
  console.log(dim(`    ${c.reason}\n`))
}

rule('Advance the clock four hours. Same code.')
console.log(dim('  channel   outcome                                      cost'))
show(at(4))
console.log(dim('\n  Nothing changed yet — the print batch closes at 18 hours.'))

rule('Advance to T+19h. The batch has closed.')
console.log(dim('  channel   outcome                                      cost'))
const late = show(at(19))
console.log(
  dim('\n  The letter is now unrecallable, costed, and flagged for a named approver.'),
)
console.log(dim('  It is reported, not hidden. Every vendor demo hides its failures.'))

rule('The needs record — track B')
console.log(`  action:  ${t0.needsRecord.action}`)
console.log(`  shown:   ${amber(t0.needsRecord.word)}`)
console.log(dim(`\n  ${t0.needsRecord.why}`))

rule('Events emitted')
console.log(`  T+0h   ${t0.events.join(', ')}`)
console.log(`  T+19h  ${late.events.join(', ')}`)

rule('An asserted source confirms; a guess never does')
for (const trigger of ['inbound_language_detected', 'patient_explicit', 'comprehension_failure'] as const) {
  const r = resolveCorrection({ ...base, trigger })
  console.log(`  ${trigger.padEnd(28)} → ${r.needsRecord.action.padEnd(20)} ${dim(r.needsRecord.word)}`)
}
console.log()

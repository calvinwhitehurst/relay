/**
 * Phase 1 checkpoint: show a passing round-trip and a genuine block.
 *
 * Run: npm run demo:gate
 */
import { runRendition } from '../src/lib/rendition/pipeline'
import { demoRewrite } from '../src/lib/providers/demo'
import { APPOINTMENT_LETTER } from '../src/lib/fixtures/appointment-letter'
import type { Payload } from '../src/lib/payload/types'

const rule = (label: string) => console.log(`\n\x1b[1m${label}\x1b[0m\n${'─'.repeat(74)}`)
const ok = (s: string) => `\x1b[32m${s}\x1b[0m`
const bad = (s: string) => `\x1b[31m${s}\x1b[0m`

const showComparisons = (comparisons: readonly { slotId: string; sourceNormalised: string; renditionNormalised: string | null; matched: boolean }[]) => {
  for (const c of comparisons) {
    const mark = c.matched ? ok('match  ') : bad('DIFFERS')
    console.log(
      `  ${mark} ${c.slotId.padEnd(14)} source ${String(c.sourceNormalised).padEnd(22)} rendition ${c.renditionNormalised ?? bad('(absent)')}`,
    )
  }
}

const main = async () => {
  // ---------------------------------------------------------------- 1
  rule('1. Round-trip passes — audio, English')
  const audio = await runRendition(APPOINTMENT_LETTER, { target: 'audio', language: 'en-GB' })
  const roundTrip = audio.gateResults.find((r) => r.pass === 'round_trip')!
  console.log(`  passes run: ${audio.gateResults.map((r) => r.pass).join(', ')}`)
  console.log(`  outcome:    ${roundTrip.outcome === 'passed' ? ok('PASSED') : bad('BLOCKED')}  (${roundTrip.rulesetVersion})`)
  console.log(`  model used: ${roundTrip.modelUsed}`)
  console.log('\n  The transcript came back on a 24-hour clock, so the strings differ')
  console.log('  and only the normalised values agree:')
  showComparisons(roundTrip.comparisons.filter((c) => c.slotId === 'appt_time' || c.slotId === 'fast_from'))
  console.log(`\n  reproducible from: model=${audio.rendition!.audio!.modelId} voice=${audio.rendition!.audio!.voiceId} seed=${audio.rendition!.audio!.seed}`)

  // ---------------------------------------------------------------- 2
  rule('2. A genuine block — easy read, drifted by the rewriter')
  const drifted = await runRendition(APPOINTMENT_LETTER, {
    target: 'easy_read',
    language: 'en-GB',
    rewriter: demoRewrite.drifting(),
  })
  const blocked = drifted.gateResults[0]!
  console.log(`  outcome:     ${bad(blocked.outcome.toUpperCase())}`)
  console.log(`  rule:        ${blocked.ruleId}   reason: ${blocked.reasonCode}`)
  console.log(`  ruleset:     ${blocked.rulesetVersion}`)
  console.log(`  routed to:   ${blocked.owner}   state: ${drifted.exception!.state}   auto-retried: ${drifted.exception!.autoRetried}`)
  console.log()
  showComparisons(blocked.comparisons)
  console.log(`\n  synthesis skipped: ${drifted.rendition!.audio === undefined}  (no provider call spent on a known-bad rendition)`)

  // ---------------------------------------------------------------- 3
  rule('3. The block is genuine, not hardcoded — change the source time')
  for (const time of ['2:30pm', '9:15am', '12:20am', '4:45pm']) {
    const payload: Payload = {
      ...APPOINTMENT_LETTER,
      slots: APPOINTMENT_LETTER.slots.map((s) => (s.id === 'appt_time' ? { ...s, value: time } : s)),
    }
    const run = await runRendition(payload, {
      target: 'easy_read',
      language: 'en-GB',
      rewriter: demoRewrite.drifting(),
    })
    const c = run.gateResults[0]!.comparisons.find((x) => x.slotId === 'appt_time')!
    console.log(
      `  source ${time.padEnd(9)} → gate saw ${String(c.renditionNormalised).padEnd(7)} against ${String(c.sourceNormalised).padEnd(7)} ${bad(run.exception!.reasonCode)}`,
    )
  }

  // ---------------------------------------------------------------- 4
  rule('4. Urdu passes with digits in another script')
  const urdu = await runRendition(APPOINTMENT_LETTER, { target: 'translation', language: 'ur' })
  console.log(`  outcome:   ${ok(urdu.gateResults[0]!.outcome.toUpperCase())}`)
  console.log(`  direction: ${urdu.rendition!.direction}   numerals: ${urdu.rendition!.numeralSystem}`)
  console.log(`  text:      ${urdu.rendition!.text.split('\n')[0]}`)
  showComparisons(urdu.gateResults[0]!.comparisons.filter((c) => c.slotId === 'appt_time'))

  // ---------------------------------------------------------------- 5
  rule('5. Refusals are not blocks')
  for (const [language, target] of [['sgn-gb', 'plain_language'], ['syl', 'translation'], ['pa', 'translation']] as const) {
    const run = await runRendition(APPOINTMENT_LETTER, { target, language })
    console.log(`  ${language.padEnd(8)} ${target.padEnd(15)} refused: ${run.refused!.reasonCode}`)
    console.log(`  ${' '.repeat(25)}${run.refused!.message}`)
  }
  console.log('\n  A refusal is correct behaviour, not an exception for a human to clear.')
  console.log()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

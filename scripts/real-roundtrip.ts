/**
 * Runs the safety gate's round-trip against real ElevenLabs audio.
 *
 * Real synthesis, real Scribe transcription, real entity comparison. This is
 * the check the demo adapters cannot make: whether the gate survives contact
 * with a recogniser that writes what was said rather than what was sent.
 *
 * Run: npm run demo:roundtrip   (spends ElevenLabs credits)
 */
import { runRendition } from '../src/lib/rendition/pipeline'
import { APPOINTMENT_LETTER } from '../src/lib/fixtures/appointment-letter'
import { readFileSync } from 'node:fs'

for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) process.env[m[1]!] = m[2]!.trim()
}

const green = (s: string) => `\x1b[32m${s}\x1b[0m`
const red = (s: string) => `\x1b[31m${s}\x1b[0m`
const dim = (s: string) => `\x1b[2m${s}\x1b[0m`

const main = async () => {
  console.log(`\n\x1b[1mReal round-trip — ElevenLabs eleven_v3 → Scribe v2\x1b[0m\n${'─'.repeat(76)}`)

  const outcome = await runRendition(APPOINTMENT_LETTER, {
    target: 'audio',
    language: 'en-GB',
    useRealProviders: true,
  })

  const pre = outcome.gateResults.find((r) => r.pass === 'pre_synthesis')!
  const round = outcome.gateResults.find((r) => r.pass === 'round_trip')!

  console.log(`  pass 1 (pre-synthesis): ${pre.outcome === 'passed' ? green('PASSED') : red('BLOCKED')}`)
  console.log(`  pass 2 (round-trip):    ${round.outcome === 'passed' ? green('PASSED') : red('BLOCKED')}`)
  console.log(`  model:  ${outcome.rendition!.audio!.modelId}`)
  console.log(`  voice:  ${outcome.rendition!.audio!.voiceId}`)
  console.log(`  hash:   ${outcome.rendition!.audio!.textHash}`)

  console.log(`\n  ${dim('entity comparisons, recovered from real speech')}`)
  for (const c of round.comparisons) {
    const mark = c.matched ? green('match  ') : red('DIFFERS')
    console.log(
      `  ${mark} ${c.slotId.padEnd(14)} source ${String(c.sourceNormalised).padEnd(20)} heard ${c.renditionRaw ?? red('(absent)')}`,
    )
  }
  if (round.outcome === 'blocked') {
    console.log(`\n  ${red(round.reasonCode!)}  rule ${round.ruleId}  owner ${round.owner}`)
  }
  console.log()
}

main().catch((e) => { console.error(e); process.exit(1) })

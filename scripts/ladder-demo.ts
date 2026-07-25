/**
 * Phase 2 checkpoint: the channel ladder, and the clock closing recall windows.
 *
 * Run: npm run demo:ladder
 */
import { isRecallable, resolveLadder, type NeedsRecord } from '../src/lib/ladder/resolve'

const rule = (label: string) => console.log(`\n\x1b[1m${label}\x1b[0m\n${'─'.repeat(78)}`)
const ok = (s: string) => `\x1b[32m${s}\x1b[0m`
const no = (s: string) => `\x1b[31m${s}\x1b[0m`
const dim = (s: string) => `\x1b[2m${s}\x1b[0m`

const NOW = new Date('2026-08-01T12:00:00Z')

const show = (record: NeedsRecord, now = NOW, quietHours?: { from: number; to: number }) => {
  const { rungs, selected, channelClassChange } = resolveLadder(record, {
    payloadType: 'inform',
    now,
    quietHours,
  })
  for (const rung of rungs) {
    const mark = rung.permitted ? ok('✓') : no('✗')
    const chosen = selected?.channelId === rung.channelId ? ok(' ← selected') : ''
    console.log(
      `  ${mark} ${rung.label.padEnd(11)} ${dim(rung.lockEvent.padEnd(26))} ` +
        `${String(rung.recallWindow ?? '—').padEnd(20)} ${rung.marginalCost.padEnd(10)}${chosen}`,
    )
    if (!rung.permitted) console.log(`      ${dim(rung.reasonWord ?? '')}`)
  }
  if (channelClassChange) {
    console.log(
      `\n  ${ok('channel class change')} → ${channelClassChange.to}` +
        ` with ${channelClassChange.communicationSupport}`,
    )
    console.log(`  ${dim(channelClassChange.why)}`)
  }
}

const rukhsana: NeedsRecord = {
  format: 'easy_read',
  language: 'bn',
  languageClass: 'written_spoken',
  channelPreference: ['voice', 'sms'],
  permittedChannels: ['voice', 'sms', 'letter'],
  communicationSupport: ['interpreter', 'extra_time'],
  deafblind: false,
  consent: [{ scope: 'care_communications', granted: true }],
}

rule('1. Rukhsana — voice preferred, everything permitted')
console.log(dim('    channel      lock event                 recall window        cost'))
show(rukhsana)

rule('2. Same record at 3am — quiet hours filter what interrupts')
show({ ...rukhsana }, new Date('2026-08-01T03:00:00'), { from: 21, to: 8 })
console.log(dim('\n  A letter arriving at 3am wakes nobody, so it is not filtered.'))

rule('3. Consent withdrawn for calls')
show({
  ...rukhsana,
  consent: [
    { scope: 'care_communications', granted: true },
    { scope: 'phone_calls', granted: false },
  ],
})

rule('4. Daniel — BSL. Not a ranking problem.')
show({
  ...rukhsana,
  language: 'sgn-gb',
  languageClass: 'signed',
  channelPreference: ['video', 'sms'],
  permittedChannels: ['video', 'sms', 'email'],
})
console.log(dim('\n  The text rungs stay on screen, greyed and labelled. Hiding them'))
console.log(dim('  would lose the argument — the point is that re-rendering cannot fix it.'))

rule('5. Deafblind — video is blocked, not merely outranked')
show({
  ...rukhsana,
  languageClass: 'tactile',
  deafblind: true,
  channelPreference: ['video'],
  permittedChannels: ['video', 'letter', 'braille'],
})

rule('6. Advance the clock. Same code, different answer.')
const { rungs } = resolveLadder(
  { ...rukhsana, permittedChannels: ['letter', 'braille', 'voice'], channelPreference: ['letter'] },
  { payloadType: 'inform', now: NOW },
)
const hours = [0, 4, 5, 18, 19]
process.stdout.write('  channel      ')
for (const h of hours) process.stdout.write(`T+${String(h).padStart(2)}h  `)
console.log()
for (const rung of rungs) {
  process.stdout.write(`  ${rung.label.padEnd(13)}`)
  for (const h of hours) {
    const still = isRecallable(rung, new Date(NOW.getTime() + h * 3600_000))
    process.stdout.write(still ? ok(' yes ') + '  ' : no(' no  ') + '  ')
  }
  console.log(dim(`  ${rung.recallWindow ?? '—'}`))
}
console.log(dim('\n  Braille closes at 4 hours, the letter at 18. A live call stays'))
console.log(dim('  correctable for as long as it is running. All three come from'))
console.log(dim('  the blueprint, not from a constant in this file.\n'))

/**
 * The channel ladder. Phase 2.
 *
 * The cases that matter are the ones where the ladder refuses to rank at all:
 * a signed language is a channel class change, and a deafblind record blocks
 * video no matter what the language class resolves to.
 */
import { describe, expect, it } from 'vitest'
import { isRecallable, resolveLadder, type NeedsRecord } from '@/lib/ladder/resolve'

const base: NeedsRecord = {
  format: 'easy_read',
  language: 'bn',
  languageClass: 'written_spoken',
  channelPreference: ['voice', 'sms'],
  permittedChannels: ['voice', 'sms', 'letter'],
  communicationSupport: ['interpreter'],
  deafblind: false,
  consent: [{ scope: 'care_communications', granted: true }],
}

const NOON = new Date('2026-08-01T12:00:00Z')
const record = (over: Partial<NeedsRecord> = {}): NeedsRecord => ({ ...base, ...over })

describe('ranking', () => {
  it('ranks the record preference above everything else', () => {
    const { selected, rungs } = resolveLadder(record(), { payloadType: 'inform', now: NOON })
    expect(selected!.channelId).toBe('voice')
    expect(rungs.map((r) => r.channelId)).toEqual(['voice', 'sms', 'letter'])
  })

  it('reads lock event, window and cost from the blueprint', () => {
    const { rungs } = resolveLadder(record(), { payloadType: 'inform', now: NOON })
    const letter = rungs.find((r) => r.channelId === 'letter')!
    expect(letter.lockEvent).toBe('PRINT_BATCH_CUTOFF')
    expect(letter.recallWindow).toBe('PT18H')
    expect(letter.marginalCost).toBe('high')
    expect(letter.correctionMode).toBe('recall_then_reissue')
  })

  it('returns excluded rungs rather than dropping them', () => {
    // A ladder that silently drops a rung is a ladder nobody can audit.
    const { rungs, excluded } = resolveLadder(
      record({ permittedChannels: ['sms', 'letter'] }),
      { payloadType: 'inform', now: NOON },
    )
    expect(rungs.map((r) => r.channelId)).toContain('voice')
    expect(excluded.map((r) => r.channelId)).toEqual(['voice'])
    expect(excluded[0]!.reason).toBe('not_permitted')
    expect(excluded[0]!.reasonWord).toBeTruthy()
  })
})

describe('consent and quiet hours', () => {
  it('filters a channel whose consent was withdrawn', () => {
    const { selected, excluded } = resolveLadder(
      record({ consent: [
        { scope: 'care_communications', granted: true },
        { scope: 'phone_calls', granted: false },
      ] }),
      { payloadType: 'inform', now: NOON },
    )
    expect(selected!.channelId).toBe('sms')
    expect(excluded.find((r) => r.channelId === 'voice')!.reason).toBe('consent_withdrawn')
  })

  it('filters on expired consent', () => {
    const { excluded } = resolveLadder(
      record({ consent: [
        { scope: 'care_communications', granted: true },
        { scope: 'phone_calls', granted: true, expiresAt: new Date('2026-01-01T00:00:00Z') },
      ] }),
      { payloadType: 'inform', now: NOON },
    )
    expect(excluded.find((r) => r.channelId === 'voice')!.reason).toBe('consent_expired')
  })

  it('applies quiet hours only to channels that interrupt', () => {
    const threeAm = new Date('2026-08-01T03:00:00')
    const { excluded, selected } = resolveLadder(record(), {
      payloadType: 'inform',
      now: threeAm,
      quietHours: { from: 21, to: 8 },
    })
    // Voice and SMS wake someone. A letter arriving at 3am does not.
    expect(excluded.map((r) => r.channelId).sort()).toEqual(['sms', 'voice'])
    expect(selected!.channelId).toBe('letter')
  })
})

describe('capability', () => {
  it('excludes a letter from an open question', () => {
    // A letter supports reply-by-code, not free text.
    const { excluded } = resolveLadder(
      record({ channelPreference: ['letter', 'sms'] }),
      { payloadType: 'ask_open', now: NOON },
    )
    expect(excluded.find((r) => r.channelId === 'letter')!.reason).toBe('capability_missing')
  })

  it('treats a qualified capability as support', () => {
    // A letter carries ask_structured as reply_by_code_or_qr — narrow, but real.
    const { excluded } = resolveLadder(
      record({ channelPreference: ['letter'] }),
      { payloadType: 'ask_structured', now: NOON },
    )
    expect(excluded.find((r) => r.channelId === 'letter')).toBeUndefined()
  })
})

describe('invariant 1 — signed languages are a channel class change', () => {
  const bsl = record({
    languageClass: 'signed',
    language: 'sgn-gb',
    permittedChannels: ['video', 'sms', 'email'],
    channelPreference: ['video', 'sms'],
  })

  it('resolves BSL to video plus an interpreter', () => {
    const { selected, channelClassChange } = resolveLadder(bsl, { payloadType: 'inform', now: NOON })
    expect(selected!.channelId).toBe('video')
    expect(channelClassChange).toMatchObject({ to: 'video', communicationSupport: 'interpreter' })
  })

  it('keeps the text rungs visible, greyed and labelled', () => {
    // Hiding them loses the argument. The point is that re-rendering cannot fix
    // this, and you cannot see that if the text path is not on screen.
    const { rungs } = resolveLadder(bsl, { payloadType: 'inform', now: NOON })
    const sms = rungs.find((r) => r.channelId === 'sms')!
    expect(sms.permitted).toBe(false)
    expect(sms.reRenderingCannotFix).toBe(true)
    expect(sms.reasonWord).toBe('Re-rendering cannot fix this')
  })
})

describe('invariant 1 — deafblind blocks video', () => {
  const deafblind = record({
    languageClass: 'tactile',
    permittedChannels: ['video', 'letter', 'braille'],
    channelPreference: ['video'],
    deafblind: true,
  })

  it('resolves a conversation to in person, never to video', () => {
    const { selected, channelClassChange } = resolveLadder(deafblind, {
      payloadType: 'ask_structured',
      now: NOON,
    })
    expect(selected!.channelId).toBe('in_person')
    expect(channelClassChange!.to).toBe('in_person')
  })

  it('resolves a one-way letter to braille, not to an interpreter', () => {
    // Booking an in-person interpreter to hand over a letter would waste the
    // scarcest resource in the system. The patient reads the braille copy.
    const { selected, channelClassChange } = resolveLadder(deafblind, {
      payloadType: 'inform',
      now: NOON,
    })
    expect(selected!.channelId).toBe('braille')
    // The class change is still reported — it is what governs a conversation.
    expect(channelClassChange!.to).toBe('in_person')
  })

  it('blocks print as well as speech for a deafblind reader', () => {
    // A printed letter is no more usable than a phone call. Braille is the one
    // written channel that survives.
    const { rungs } = resolveLadder(deafblind, { payloadType: 'inform', now: NOON })
    expect(rungs.find((r) => r.channelId === 'letter')!.permitted).toBe(false)
    expect(rungs.find((r) => r.channelId === 'braille')!.permitted).toBe(true)
  })

  it('marks video blocked rather than merely unranked', () => {
    const { rungs } = resolveLadder(deafblind, { payloadType: 'inform', now: NOON })
    const video = rungs.find((r) => r.channelId === 'video')!
    expect(video.permitted).toBe(false)
    expect(video.reason).toBe('blocked_by_language_class')
  })

  it('never resolves a deafblind record to video even if preferred', () => {
    // The guard is deafblind_video_block in the correction policy. A correction
    // may never resolve a deafblind patient to video either.
    for (const preference of [['video'], ['video', 'letter'], []]) {
      const { selected } = resolveLadder(
        { ...deafblind, channelPreference: preference },
        { payloadType: 'inform', now: NOON },
      )
      expect(selected!.channelId).not.toBe('video')
    }
  })
})

describe('the clock closes recall windows', () => {
  it('makes a letter unrecallable once the batch cutoff passes', () => {
    // The single most convincing interaction in the sandbox, and it is just
    // arithmetic on the blueprint's own recall window.
    const { rungs } = resolveLadder(record(), { payloadType: 'inform', now: NOON })
    const letter = rungs.find((r) => r.channelId === 'letter')!

    expect(isRecallable(letter, NOON)).toBe(true)
    expect(isRecallable(letter, new Date(NOON.getTime() + 4 * 3600_000))).toBe(true)
    // PT18H
    expect(isRecallable(letter, new Date(NOON.getTime() + 19 * 3600_000))).toBe(false)
  })

  it('closes braille four hours ahead of the letter', () => {
    const { rungs } = resolveLadder(
      record({ permittedChannels: ['braille', 'letter'], channelPreference: ['braille'] }),
      { payloadType: 'inform', now: NOON },
    )
    const braille = rungs.find((r) => r.channelId === 'braille')!
    expect(braille.recallWindow).toBe('PT4H')
    expect(isRecallable(braille, new Date(NOON.getTime() + 5 * 3600_000))).toBe(false)
  })

  it('keeps a live session recallable for its duration', () => {
    const { rungs } = resolveLadder(record(), { payloadType: 'inform', now: NOON })
    const voice = rungs.find((r) => r.channelId === 'voice')!
    expect(voice.recallWindow).toBe('in_session')
    expect(isRecallable(voice, new Date(NOON.getTime() + 99 * 3600_000))).toBe(true)
  })
})

describe('interpreter supply is a constraint, not a preference', () => {
  const bsl = record({
    languageClass: 'signed',
    language: 'sgn-gb',
    permittedChannels: ['video', 'sms', 'email'],
    channelPreference: ['video', 'sms'],
  })

  it('filters the interpreter channels when supply is exhausted', () => {
    // A demo where an interpreter is always instantly available misrepresents
    // the constraint that actually governs this market.
    const { rungs } = resolveLadder(bsl, {
      payloadType: 'inform',
      now: NOON,
      interpreterAvailable: false,
    })
    const video = rungs.find((r) => r.channelId === 'video')!
    expect(video.permitted).toBe(false)
    expect(video.reason).toBe('interpreter_unavailable')
    expect(video.reasonWord).toMatch(/supply, not preference/)
  })

  it('resolves to nothing rather than to a channel the patient cannot use', () => {
    // Risk Q8 asks whether better routing improves access or merely
    // redistributes a shortage. Falling back to SMS for a BSL user would answer
    // it dishonestly.
    const { selected } = resolveLadder(bsl, {
      payloadType: 'inform',
      now: NOON,
      interpreterAvailable: false,
    })
    expect(selected).toBeNull()
  })

  it('still resolves normally when supply exists', () => {
    const { selected } = resolveLadder(bsl, {
      payloadType: 'inform',
      now: NOON,
      interpreterAvailable: true,
    })
    expect(selected!.channelId).toBe('video')
  })
})

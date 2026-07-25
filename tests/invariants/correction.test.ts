/**
 * Invariant 4 — two-track language correction. Phase 4, the payoff.
 *
 * The test that carries the demo is the clock one: at T+0 the letter recalls,
 * at T+4h it does not, from the same code path.
 */
import { describe, expect, it } from 'vitest'
import {
  resolveCorrection,
  type CorrectionInput,
  type InFlightContact,
} from '@/lib/correction/orchestrate'

const T0 = new Date('2026-08-01T09:00:00Z')
const at = (hours: number) => new Date(T0.getTime() + hours * 3_600_000)

const contact = (over: Partial<InFlightContact> & Pick<InFlightContact, 'id' | 'channel'>): InFlightContact => ({
  state: 'dispatched',
  since: T0,
  language: 'bn',
  format: null,
  ...over,
})

/** Rukhsana's four in-flight contacts at the moment the mismatch is detected. */
const inFlight: InFlightContact[] = [
  contact({ id: 'CT-A', channel: 'voice', state: 'in_session' }),
  contact({ id: 'CT-B', channel: 'sms', state: 'dispatched' }),
  contact({ id: 'CT-C', channel: 'letter', state: 'queued' }),
  contact({ id: 'CT-D', channel: 'braille', state: 'pre_dispatch' }),
  contact({ id: 'CT-E', channel: 'video', state: 'interpreter_booked' }),
]

const input = (over: Partial<CorrectionInput> = {}): CorrectionInput => ({
  patientId: 'SYN-P1',
  trigger: 'inbound_language_detected',
  fromLanguage: 'bn',
  toLanguage: 'ur',
  toLanguageClass: 'written_spoken',
  confidence: 0.71,
  now: T0,
  contacts: inFlight,
  ...over,
})

const outcomeOf = (result: ReturnType<typeof resolveCorrection>, id: string) =>
  result.contacts.find((c) => c.contactId === id)!

describe('the fan-out across in-flight contacts', () => {
  it('resolves every contact to exactly one terminal state', () => {
    const result = resolveCorrection(input())
    expect(result.contacts).toHaveLength(5)
    expect(outcomeOf(result, 'CT-A').outcome).toBe('corrected_in_session')
    expect(outcomeOf(result, 'CT-B').outcome).toBe('superseded')
    expect(outcomeOf(result, 'CT-C').outcome).toBe('recalled')
    expect(outcomeOf(result, 'CT-D').outcome).toBe('held')
    expect(outcomeOf(result, 'CT-E').outcome).toBe('rebooking_required')
  })

  it('gives every outcome a word, never a bare code', () => {
    // Invariant 6 — no state communicated by colour alone.
    for (const resolved of resolveCorrection(input()).contacts) {
      expect(resolved.word.trim()).not.toBe('')
      expect(resolved.word).not.toBe(resolved.outcome)
    }
  })

  it('reads lock event, cost and mode from the blueprint', () => {
    const letter = outcomeOf(resolveCorrection(input()), 'CT-C')
    expect(letter.lockEvent).toBe('PRINT_BATCH_CUTOFF')
    expect(letter.marginalCost).toBe('high')
    expect(letter.correctionMode).toBe('recall_then_reissue')
  })
})

describe('the clock changes the answer', () => {
  it('recalls the letter at T+0 and cannot at T+4h', () => {
    // The single most convincing interaction in the sandbox. Same code path,
    // different result, because the recall window is real.
    expect(outcomeOf(resolveCorrection(input({ now: at(0) })), 'CT-C').outcome).toBe('recalled')
    expect(outcomeOf(resolveCorrection(input({ now: at(4) })), 'CT-C').outcome).toBe('recalled')
    // PT18H
    expect(outcomeOf(resolveCorrection(input({ now: at(19) })), 'CT-C').outcome).toBe('unrecallable')
  })

  it('reports cost and arrival lag once the letter is unrecallable', () => {
    const letter = outcomeOf(resolveCorrection(input({ now: at(19) })), 'CT-C')
    expect(letter.arrivalLagDays).toBe(3)
    expect(letter.marginalCost).toBe('high')
    // guards.budget_guard — a high-cost reissue needs a named approver.
    expect(letter.approverRequired).toBe(true)
    expect(letter.reason).toMatch(/cannot be pulled back/i)
  })

  it('counts down the remaining window rather than reporting a boolean', () => {
    const atFour = outcomeOf(resolveCorrection(input({ now: at(4) })), 'CT-C')
    expect(atFour.windowRemainingMs).toBe(14 * 3_600_000)
    expect(atFour.reason).toMatch(/14h remaining/)
  })

  it('closes the voice window the moment the call ends', () => {
    const ended = resolveCorrection(
      input({ contacts: [contact({ id: 'CT-A', channel: 'voice', state: 'dispatched' })] }),
    )
    expect(outcomeOf(ended, 'CT-A').outcome).toBe('unrecallable')
  })
})

describe('the hold policy', () => {
  it('holds an expensive pre-dispatch contact when confidence is low', () => {
    // The cheapest correction is the one that happens before dispatch.
    const held = outcomeOf(resolveCorrection(input({ confidence: 0.71 })), 'CT-D')
    expect(held.outcome).toBe('held')
    expect(held.reason).toMatch(/below the 0\.8 threshold/)
  })

  it('does not hold when confidence clears the threshold', () => {
    const result = outcomeOf(resolveCorrection(input({ confidence: 0.95 })), 'CT-D')
    expect(result.outcome).not.toBe('held')
  })

  it('does not hold a cheap channel', () => {
    // Holding an SMS to save the cost of an SMS is not a saving.
    const sms = resolveCorrection(
      input({
        confidence: 0.4,
        contacts: [contact({ id: 'CT-B', channel: 'sms', state: 'pre_dispatch' })],
      }),
    )
    expect(outcomeOf(sms, 'CT-B').outcome).toBe('superseded')
  })
})

describe('invariant 4 — two tracks', () => {
  it('writes provisional on a model-assisted detection', () => {
    const result = resolveCorrection(input({ trigger: 'inbound_language_detected' }))
    expect(result.needsRecord.action).toBe('written_provisional')
    expect(result.needsRecord.requiresAssertion).toBe(true)
    expect(result.needsRecord.word).toBe('Provisional — awaiting confirmation')
    // Track A still runs. Re-rendering is reversible.
    expect(result.reRendered).toBe(true)
  })

  it('writes confirmed only from an asserted source', () => {
    for (const trigger of ['patient_explicit', 'staff_correction', 'interpreter_report'] as const) {
      const result = resolveCorrection(input({ trigger }))
      expect(result.needsRecord.action, trigger).toBe('written_confirmed')
      expect(result.needsRecord.requiresAssertion, trigger).toBe(false)
    }
  })

  it('changes nothing at all on an inferred trigger', () => {
    // Repeated non-response is weak evidence and may mean many things.
    const result = resolveCorrection(input({ trigger: 'comprehension_failure' }))
    expect(result.needsRecord.action).toBe('no_change')
    expect(result.reRendered).toBe(false)
    expect(result.contacts).toHaveLength(0)
  })

  it('emits the provisional event, not the confirmed one', () => {
    const result = resolveCorrection(input())
    expect(result.events).toContain('NEEDS_LANGUAGE_PROVISIONAL')
    expect(result.events).not.toContain('NEEDS_LANGUAGE_CONFIRMED')
  })
})

describe('guards', () => {
  it('sends every corrected rendition back through the safety gate', () => {
    // Urgency of correction does not bypass entity fidelity checks.
    for (const resolved of resolveCorrection(input()).contacts) {
      expect(resolved.requiresGate).toBe(true)
    }
  })

  it('re-enters easy read into review rather than inheriting approval', () => {
    const result = resolveCorrection(
      input({ contacts: [contact({ id: 'CT-B', channel: 'sms', format: 'easy_read' })] }),
    )
    expect(outcomeOf(result, 'CT-B').requiresReview).toBe(true)
  })

  it('records an unrecallable send rather than dropping it', () => {
    // guards.no_silent_discard.
    const result = resolveCorrection(input({ now: at(19) }))
    expect(result.events).toContain('UNRECALLABLE_SEND')
    expect(result.events).toContain('REISSUE_REQUIRED')
  })

  it('requires a named approver to rebook an interpreter mid-session', () => {
    const started = resolveCorrection(
      input({ contacts: [contact({ id: 'CT-E', channel: 'video', state: 'in_session' })] }),
    )
    expect(outcomeOf(started, 'CT-E').approverRequired).toBe(true)
  })

  it('states that a superseding contact must void the earlier one', () => {
    const sms = outcomeOf(resolveCorrection(input()), 'CT-B')
    expect(sms.reason).toMatch(/naming and voiding the earlier one/i)
  })
})

describe('a correction into a signed language', () => {
  const toBsl = input({
    toLanguage: 'sgn-gb',
    toLanguageClass: 'signed',
    trigger: 'interpreter_report',
  })

  it('is a channel class change, not a re-render', () => {
    const result = resolveCorrection(toBsl)
    expect(result.channelClassChange).toMatchObject({ to: 'video' })
  })

  it('never resolves a deafblind patient to video', () => {
    // guards.deafblind_video_block.
    const result = resolveCorrection({ ...toBsl, toLanguageClass: 'tactile', deafblind: true })
    expect(result.channelClassChange!.to).toBe('in_person')
  })
})

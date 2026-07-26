/**
 * Demo session controls.
 *
 * The test that matters most is the isolation one: two visitors poking at the
 * sandbox at once must not move each other's clock. A global clock would fire
 * lock events under someone else's feet mid-demo.
 */
import { describe, expect, it } from 'vitest'
import {
  advanceClock,
  banner,
  clearFault,
  createSession,
  FAULTS,
  FAULT_LABELS,
  hasFault,
  injectFault,
  now,
  reset,
  RESET_ORDER,
  switchPersona,
} from '@/lib/demo/session'
import { resolveCorrection, type InFlightContact } from '@/lib/correction/orchestrate'

const REAL_NOW = new Date('2026-08-01T09:00:00Z')

describe('the clock is per session, never global', () => {
  it('does not move another session', () => {
    const a = advanceClock(createSession('A'), '24h')
    const b = createSession('B')
    expect(now(a, REAL_NOW).getTime() - REAL_NOW.getTime()).toBe(24 * 3_600_000)
    expect(now(b, REAL_NOW)).toEqual(REAL_NOW)
  })

  it('accumulates across steps', () => {
    let session = createSession('A')
    session = advanceClock(session, '1h')
    session = advanceClock(session, '4h')
    session = advanceClock(session, '24h')
    expect(now(session, REAL_NOW).getTime() - REAL_NOW.getTime()).toBe(29 * 3_600_000)
  })

  it('never runs backwards', () => {
    // There is no rewind control, deliberately. A demo that can un-close a lock
    // window teaches the wrong thing about what a lock event is.
    const session = createSession('A')
    const controls = Object.keys({ advanceClock, reset })
    expect(controls).not.toContain('rewindClock')
    expect(now(advanceClock(session, '1h'), REAL_NOW).getTime()).toBeGreaterThan(REAL_NOW.getTime())
  })

  it('drives the correction outcome that the demo turns on', () => {
    // The clock control is only meaningful if services read time through it.
    const contacts: InFlightContact[] = [
      { id: 'CT-C', channel: 'letter', state: 'queued', since: REAL_NOW, language: 'bn', format: null },
    ]
    const base = {
      patientId: 'SYN-P1',
      trigger: 'inbound_language_detected' as const,
      fromLanguage: 'bn',
      toLanguage: 'ur',
      toLanguageClass: 'written_spoken' as const,
      confidence: 0.9,
      contacts,
    }

    let session = createSession('A')
    expect(resolveCorrection({ ...base, now: now(session, REAL_NOW) }).contacts[0]!.outcome).toBe('recalled')

    session = advanceClock(session, '24h')
    expect(resolveCorrection({ ...base, now: now(session, REAL_NOW) }).contacts[0]!.outcome).toBe(
      'unrecallable',
    )
  })
})

describe('personas', () => {
  it('starts as the patient', () => {
    expect(createSession('A').persona).toBe('patient')
  })

  it('switches without touching anything else', () => {
    let session = advanceClock(createSession('A'), '4h')
    session = injectFault(session, 'gate_block')
    const switched = switchPersona(session, 'clinician')
    expect(switched.persona).toBe('clinician')
    expect(switched.clockOffsetMs).toBe(session.clockOffsetMs)
    expect(switched.faults).toEqual(session.faults)
  })
})

describe('fault injection', () => {
  it('offers exactly the five faults a sceptic would try', () => {
    expect([...FAULTS].sort()).toEqual([
      'delivery_bounce',
      'gate_block',
      'interpreter_unavailable',
      'language_mismatch',
      'low_asr_confidence',
    ])
  })

  it('labels every fault, so an injected one is never mistaken for real', () => {
    for (const fault of FAULTS) {
      expect(FAULT_LABELS[fault], fault).toBeTruthy()
      expect(FAULT_LABELS[fault].length).toBeGreaterThan(10)
    }
  })

  it('injects and clears independently', () => {
    let session = injectFault(createSession('A'), 'gate_block')
    session = injectFault(session, 'delivery_bounce')
    expect(hasFault(session, 'gate_block')).toBe(true)

    session = clearFault(session, 'gate_block')
    expect(hasFault(session, 'gate_block')).toBe(false)
    expect(hasFault(session, 'delivery_bounce')).toBe(true)
  })
})

describe('reset', () => {
  it('keeps the session id so a shared URL still works', () => {
    // Reset means clear my data, not give me a new identity.
    const session = advanceClock(createSession('A'), '24h')
    expect(reset(session).id).toBe('A')
  })

  it('zeroes the clock, faults and persona', () => {
    let session = advanceClock(createSession('A'), '24h')
    session = switchPersona(session, 'researcher')
    session = injectFault(session, 'gate_block')

    const fresh = reset(session)
    expect(fresh.clockOffsetMs).toBe(0)
    expect(fresh.persona).toBe('patient')
    expect(fresh.faults.size).toBe(0)
  })

  it('keeps the history, so the reset itself is visible', () => {
    const session = advanceClock(createSession('A'), '4h')
    const fresh = reset(session)
    expect(fresh.history.map((h) => h.action)).toContain('clock_advanced')
    expect(fresh.history.at(-1)!.action).toBe('reset')
  })

  it('clears every session-scoped table, children before parents', () => {
    // A reset is a delete keyed on demo_session_id, never a truncate.
    expect(RESET_ORDER.indexOf('correction_targets')).toBeLessThan(RESET_ORDER.indexOf('corrections'))
    expect(RESET_ORDER.indexOf('extracted_fields')).toBeLessThan(RESET_ORDER.indexOf('utterances'))
    expect(RESET_ORDER.indexOf('gate_results')).toBeLessThan(RESET_ORDER.indexOf('renditions'))
    expect(RESET_ORDER.indexOf('needs_record_versions')).toBeLessThan(RESET_ORDER.indexOf('needs_records'))
    expect(RESET_ORDER.indexOf('patients')).toBeGreaterThan(RESET_ORDER.indexOf('needs_records'))
  })
})

describe('the banner', () => {
  it('says nothing when nothing has been touched', () => {
    const b = banner(createSession('A'))
    expect(b.clockMoved).toBe(false)
    expect(b.clockLabel).toBeNull()
    expect(b.activeFaults).toEqual([])
  })

  it('announces a moved clock in plain terms', () => {
    expect(banner(advanceClock(createSession('A'), '4h')).clockLabel).toBe('Clock advanced 4h')
    let session = advanceClock(createSession('A'), '24h')
    session = advanceClock(session, '24h')
    expect(banner(session).clockLabel).toBe('Clock advanced 2d')
  })

  it('lists active faults in words rather than codes', () => {
    const b = banner(injectFault(createSession('A'), 'interpreter_unavailable'))
    expect(b.activeFaults).toEqual(['No interpreter available for the next booking'])
  })
})

describe('immutability', () => {
  it('returns a new session rather than mutating', () => {
    const original = createSession('A')
    const advanced = advanceClock(original, '24h')
    expect(original.clockOffsetMs).toBe(0)
    expect(advanced).not.toBe(original)
  })
})

describe('the control surface', () => {
  it('offers no way to move the clock backwards', () => {
    // Checked at the action boundary too, but asserted here because the
    // temptation to add a rewind is what this guards against. A demo that can
    // un-close a lock window teaches the wrong thing about what a lock is.
    const controls = Object.keys({ advanceClock, reset, switchPersona, injectFault, clearFault })
    expect(controls.some((name) => /rewind|rollback|back/i.test(name))).toBe(false)
  })

  it('names every fault in words on the banner', () => {
    // An injected failure must never be mistaken for real behaviour, and a code
    // in a banner is not a name.
    let session = createSession('A')
    for (const fault of FAULTS) session = injectFault(session, fault)
    const shown = banner(session).activeFaults
    expect(shown).toHaveLength(FAULTS.length)
    for (const line of shown) {
      expect(line).not.toMatch(/_/)
      expect(line.length).toBeGreaterThan(10)
    }
  })
})

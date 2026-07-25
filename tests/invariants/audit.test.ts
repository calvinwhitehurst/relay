/**
 * The append-only audit log.
 *
 * Emit blueprint events by name; every event lands here. The tests that matter
 * are the ones proving the log cannot be lied to — a mistyped event, a
 * misattributed service, or a flow that quietly stops emitting.
 */
import { describe, expect, it } from 'vitest'
import { AuditLog, assertFlowEmitted, MemoryAuditSink, UnknownEvent } from '@/lib/audit/log'
import { resolveCorrection, type InFlightContact } from '@/lib/correction/orchestrate'
import { eventNames } from '@/lib/blueprint/loader'

const T0 = new Date('2026-08-01T09:00:00Z')

describe('emitting', () => {
  it('writes an entry for a known event', async () => {
    const sink = new MemoryAuditSink()
    const log = new AuditLog(sink)
    await log.emit('RENDITION_BLOCKED', {
      subjectType: 'rendition',
      subjectId: 'RN-1',
      occurredAt: T0,
      payload: { reasonCode: 'ENTITY_TIME_DRIFT' },
    })
    expect(sink.count()).toBe(1)
    expect(sink.all()[0]).toMatchObject({
      eventName: 'RENDITION_BLOCKED',
      subjectId: 'RN-1',
      occurredAt: T0,
    })
  })

  it('reads emitted_by from the blueprint rather than the caller', async () => {
    // A caller cannot attribute an event to the wrong service.
    const sink = new MemoryAuditSink()
    await new AuditLog(sink).emit('RENDITION_BLOCKED', {
      // @ts-expect-error — deliberately probing for an override
      emittedBy: 'not-the-safety-gate',
    })
    expect(sink.all()[0]!.emittedBy).toBe('safety-gate')
  })

  it('throws on a mistyped event rather than writing it', async () => {
    // A record nothing will ever query is worse than a failure, because the
    // gap only shows up when a report comes back empty.
    const log = new AuditLog(new MemoryAuditSink())
    await expect(log.emit('RENDITON_BLOCKED')).rejects.toThrow(UnknownEvent)
    await expect(log.emit('RENDITON_BLOCKED')).rejects.toThrow(/not a blueprint event/)
  })

  it('lists the known events in the error, so the fix is obvious', async () => {
    const log = new AuditLog(new MemoryAuditSink())
    await expect(log.emit('MADE_UP')).rejects.toThrow(/RENDITION_BLOCKED/)
  })

  it('accepts every event the blueprint declares', async () => {
    const sink = new MemoryAuditSink()
    const log = new AuditLog(sink)
    for (const name of eventNames()) {
      await expect(log.emit(name)).resolves.toBeDefined()
    }
    expect(sink.count()).toBe(eventNames().length)
  })
})

describe('append-only', () => {
  it('exposes no way to remove or amend an entry', () => {
    const sink = new MemoryAuditSink()
    // If the application can rewrite its own audit trail it is a log file, not
    // governance infrastructure. In Postgres this is a revoked grant.
    expect('delete' in sink).toBe(false)
    expect('update' in sink).toBe(false)
    expect('clear' in sink).toBe(false)
  })

  it('freezes entries against mutation', async () => {
    const sink = new MemoryAuditSink()
    const entry = await new AuditLog(sink).emit('RENDITION_BLOCKED', {
      payload: { reasonCode: 'ENTITY_TIME_DRIFT' },
    })
    expect(Object.isFrozen(entry)).toBe(true)
    expect(Object.isFrozen(entry.payload)).toBe(true)
  })

  it('does not leak its internal array', async () => {
    const sink = new MemoryAuditSink()
    await new AuditLog(sink).emit('NEED_RECORDED')
    const snapshot = sink.all() as AuditEntryArray
    snapshot.length = 0
    expect(sink.count()).toBe(1)
  })
})

type AuditEntryArray = { length: number }

describe('the trail behind a subject', () => {
  it('returns entries oldest first', async () => {
    const sink = new MemoryAuditSink()
    const log = new AuditLog(sink)
    await log.emit('REACHED_IN_FORMAT', { subjectId: 'P1', occurredAt: new Date(T0.getTime() + 1000) })
    await log.emit('NEED_RECORDED', { subjectId: 'P1', occurredAt: T0 })
    await log.emit('NEED_RECORDED', { subjectId: 'P2', occurredAt: T0 })

    const trail = sink.bySubject('P1')
    expect(trail).toHaveLength(2)
    expect(trail[0]!.eventName).toBe('NEED_RECORDED')
  })
})

describe('the correction flow emits what the blueprint declares', () => {
  const contacts: InFlightContact[] = [
    { id: 'CT-A', channel: 'voice', state: 'in_session', since: T0, language: 'bn', format: null },
    { id: 'CT-C', channel: 'letter', state: 'queued', since: T0, language: 'bn', format: null },
  ]

  it('emits every event the flow step list names', async () => {
    // The blueprint's flow says which events each step emits. This checks the
    // code actually emitted them — the difference between a documented event
    // and an audited one.
    const result = resolveCorrection({
      patientId: 'SYN-P1',
      trigger: 'inbound_language_detected',
      fromLanguage: 'bn',
      toLanguage: 'ur',
      toLanguageClass: 'written_spoken',
      confidence: 0.9,
      now: new Date(T0.getTime() + 19 * 3_600_000),
      contacts,
    })

    const sink = new MemoryAuditSink()
    await new AuditLog(sink).emitAll(result.events, { subjectId: 'SYN-P1' })

    const { missing } = assertFlowEmitted('language_correction', result.events)
    // NEEDS_LANGUAGE_CONFIRMED is declared by the flow but correctly absent
    // here: this trigger is model-assisted, so track B stays provisional.
    expect(missing).toEqual(['NEEDS_LANGUAGE_CONFIRMED'])
    expect(sink.count()).toBe(result.events.length)
  })

  it('emits the confirmed event when the source is asserted', async () => {
    const result = resolveCorrection({
      patientId: 'SYN-P1',
      trigger: 'patient_explicit',
      fromLanguage: 'bn',
      toLanguage: 'ur',
      toLanguageClass: 'written_spoken',
      confidence: 0.9,
      now: T0,
      contacts,
    })
    // At T0 the letter is inside its recall window, so the reissue events
    // correctly do not fire. What matters is which track-B event did.
    const { missing } = assertFlowEmitted('language_correction', result.events)
    expect(missing).toContain('NEEDS_LANGUAGE_PROVISIONAL')
    expect(result.events).toContain('NEEDS_LANGUAGE_CONFIRMED')
    expect(result.events).not.toContain('NEEDS_LANGUAGE_PROVISIONAL')
  })

  it('emits no event outside the flow definition', async () => {
    const result = resolveCorrection({
      patientId: 'SYN-P1',
      trigger: 'inbound_language_detected',
      fromLanguage: 'bn',
      toLanguage: 'ur',
      toLanguageClass: 'written_spoken',
      confidence: 0.9,
      now: T0,
      contacts,
    })
    const { unexpected } = assertFlowEmitted('language_correction', result.events)
    // LANGUAGE_MISMATCH_DETECTED is the flow's trigger rather than a step emit,
    // so it is expected to sit outside the step list.
    expect(unexpected).toEqual(['LANGUAGE_MISMATCH_DETECTED'])
  })
})

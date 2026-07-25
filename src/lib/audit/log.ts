/**
 * The append-only audit log.
 *
 * Every blueprint event is emitted by name and lands here. The evidence trail
 * is the product: a finding a commissioner cannot walk back to the contacts and
 * then to the source utterances is a finding they cannot defend.
 *
 * Three properties, each enforced rather than documented:
 *
 *   An event name is validated against the blueprint. `emit('RENDITON_BLOCKED')`
 *   throws on the typo instead of writing a record nothing will ever query.
 *
 *   `emitted_by` is read from the blueprint, not passed in. A caller cannot
 *   attribute an event to the wrong service, deliberately or otherwise.
 *
 *   The in-memory log exposes no delete or update. In Postgres the same
 *   property is a revoked grant — if the application can rewrite its own audit
 *   trail it is a log file, not governance infrastructure.
 */
import { eventNames, getEvent, getFlow } from '../blueprint/loader'

export interface AuditEntry {
  readonly eventName: string
  readonly emittedBy: string
  readonly occurredAt: Date
  readonly demoSessionId: string | null
  readonly subjectType: string | null
  readonly subjectId: string | null
  readonly payload: Readonly<Record<string, unknown>>
}

export interface EmitOptions {
  demoSessionId?: string | null
  subjectType?: string | null
  subjectId?: string | null
  /** Session-relative time. Passed rather than read so the demo clock governs
   *  the audit trail as it governs everything else. */
  occurredAt?: Date
  payload?: Record<string, unknown>
}

export interface AuditSink {
  write(entry: AuditEntry): void | Promise<void>
}

/**
 * In-memory sink. Returns defensive copies, and has no removal method by
 * design — appending is the only operation.
 */
export class MemoryAuditSink implements AuditSink {
  #entries: AuditEntry[] = []

  write(entry: AuditEntry): void {
    this.#entries.push(entry)
  }

  all(): readonly AuditEntry[] {
    return [...this.#entries]
  }

  byEvent(eventName: string): readonly AuditEntry[] {
    return this.#entries.filter((e) => e.eventName === eventName)
  }

  /** The thread trail behind one subject, oldest first. */
  bySubject(subjectId: string): readonly AuditEntry[] {
    return this.#entries
      .filter((e) => e.subjectId === subjectId)
      .sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime())
  }

  count(): number {
    return this.#entries.length
  }
}

export class UnknownEvent extends Error {
  constructor(name: string, known: readonly string[]) {
    super(
      `"${name}" is not a blueprint event. Known: ${known.join(', ')}. ` +
        'Events are emitted by name from the blueprint — adding one means adding it there, ' +
        'not here.',
    )
    this.name = 'UnknownEvent'
  }
}

export class AuditLog {
  constructor(private readonly sink: AuditSink) {}

  /**
   * Emit a blueprint event.
   *
   * Throws on an unknown name rather than writing it. An audit trail that
   * accepts anything is an audit trail nobody can query by event, and the
   * failure would only surface when a report came back empty.
   */
  async emit(eventName: string, options: EmitOptions = {}): Promise<AuditEntry> {
    let definition
    try {
      definition = getEvent(eventName)
    } catch {
      throw new UnknownEvent(eventName, eventNames())
    }

    const entry: AuditEntry = Object.freeze({
      eventName: definition.name,
      // Read from the blueprint. A caller cannot misattribute an event.
      emittedBy: definition.emitted_by,
      occurredAt: options.occurredAt ?? new Date(),
      demoSessionId: options.demoSessionId ?? null,
      subjectType: options.subjectType ?? null,
      subjectId: options.subjectId ?? null,
      payload: Object.freeze({ ...(options.payload ?? {}) }),
    })

    await this.sink.write(entry)
    return entry
  }

  /** Emit several events for one subject at one instant. */
  async emitAll(
    eventNames: readonly string[],
    options: EmitOptions = {},
  ): Promise<readonly AuditEntry[]> {
    const entries: AuditEntry[] = []
    for (const name of eventNames) {
      entries.push(await this.emit(name, options))
    }
    return entries
  }
}

/**
 * Assert that a set of emitted events covers everything a flow declares.
 *
 * The blueprint's flows name the events each step emits. This checks the code
 * actually emitted them, which is the difference between a documented event and
 * an audited one.
 */
export const assertFlowEmitted = (
  flowId: string,
  emitted: readonly string[],
): { missing: readonly string[]; unexpected: readonly string[] } => {
  const flow = getFlow(flowId)
  const declared = new Set(flow.steps.flatMap((s) => s.emits ?? []))
  const seen = new Set(emitted)

  return {
    missing: [...declared].filter((name) => !seen.has(name)),
    unexpected: [...seen].filter((name) => !declared.has(name)),
  }
}

/**
 * Demo session state: the four controls that make the sandbox playable rather
 * than watchable.
 *
 * Demo mode is a mode of the real build, not a separate app. Every screen,
 * service and event is the same code in both modes; what swaps is the adapter
 * layer at the edges. So these controls manipulate *session state*, never
 * behaviour — there is no branch anywhere that reads "if demo, do something
 * different".
 *
 * The clock is a per-session offset and never a global. Two people can poke at
 * the sandbox at once, and advancing time for one must not fire lock events
 * under the other's feet. That is also why `now()` takes a session: no service
 * in this codebase calls the real clock directly.
 */

export type Persona =
  | 'patient'
  | 'admin'
  | 'clinician'
  | 'manager'
  | 'researcher'
  | 'interpreter'
  | 'safety_owner'

/**
 * The five faults a sceptic can force. Each one exists because a demo where
 * nothing goes wrong is a demo nobody believes.
 */
export type Fault =
  | 'gate_block'
  | 'delivery_bounce'
  | 'low_asr_confidence'
  | 'interpreter_unavailable'
  | 'language_mismatch'

export const FAULTS: readonly Fault[] = [
  'gate_block',
  'delivery_bounce',
  'low_asr_confidence',
  'interpreter_unavailable',
  'language_mismatch',
]

/** What each fault does, shown on the stub overlay so an injected fault is
 *  never mistaken for real behaviour. */
export const FAULT_LABELS: Record<Fault, string> = {
  gate_block: 'Safety gate blocks the next rendition',
  delivery_bounce: 'Next delivery attempt bounces',
  low_asr_confidence: 'Next extraction falls below threshold and re-asks',
  interpreter_unavailable: 'No interpreter available for the next booking',
  language_mismatch: 'Next inbound reply arrives in an unexpected language',
}

export type ClockStep = '1h' | '4h' | '24h'

const STEP_MS: Record<ClockStep, number> = {
  '1h': 3_600_000,
  '4h': 4 * 3_600_000,
  '24h': 24 * 3_600_000,
}

export interface DemoSession {
  readonly id: string
  /** Milliseconds added to real time. Per session, never global. */
  readonly clockOffsetMs: number
  readonly persona: Persona
  readonly faults: ReadonlySet<Fault>
  readonly createdAt: Date
  /** Every control action, so the demo can show what was done to it. */
  readonly history: readonly SessionAction[]
}

export interface SessionAction {
  readonly action: 'created' | 'clock_advanced' | 'persona_switched' | 'fault_injected' | 'fault_cleared' | 'reset'
  readonly detail: string
  readonly at: Date
}

const act = (
  session: DemoSession,
  action: SessionAction['action'],
  detail: string,
  at: Date,
): readonly SessionAction[] => [...session.history, { action, detail, at }]

export const createSession = (id: string, createdAt = new Date()): DemoSession => ({
  id,
  clockOffsetMs: 0,
  persona: 'patient',
  faults: new Set(),
  createdAt,
  history: [{ action: 'created', detail: `session ${id}`, at: createdAt }],
})

/**
 * Session-relative now.
 *
 * Every service reads time through this. A service that calls `new Date()`
 * directly is a service the clock control cannot move, and the correction
 * console's whole argument is that advancing the clock changes the answer.
 */
export const now = (session: DemoSession, realNow = new Date()): Date =>
  new Date(realNow.getTime() + session.clockOffsetMs)

export const advanceClock = (
  session: DemoSession,
  step: ClockStep,
  at = new Date(),
): DemoSession => ({
  ...session,
  clockOffsetMs: session.clockOffsetMs + STEP_MS[step],
  history: act(session, 'clock_advanced', `+${step}`, at),
})

export const switchPersona = (session: DemoSession, persona: Persona, at = new Date()): DemoSession => ({
  ...session,
  persona,
  history: act(session, 'persona_switched', persona, at),
})

export const injectFault = (session: DemoSession, fault: Fault, at = new Date()): DemoSession => ({
  ...session,
  faults: new Set([...session.faults, fault]),
  history: act(session, 'fault_injected', fault, at),
})

export const clearFault = (session: DemoSession, fault: Fault, at = new Date()): DemoSession => {
  const faults = new Set(session.faults)
  faults.delete(fault)
  return { ...session, faults, history: act(session, 'fault_cleared', fault, at) }
}

export const hasFault = (session: DemoSession, fault: Fault): boolean => session.faults.has(fault)

/**
 * Reset.
 *
 * Returns a fresh session with the same id, so the scoped delete that clears
 * the session's rows in Postgres has something to key on. The id surviving is
 * the point — reset means "clear my data", not "give me a new identity", and a
 * shared session URL must keep working after someone presses it.
 *
 * The history is kept, because what a visitor did to the sandbox is itself
 * interesting and clearing it makes the reset invisible.
 */
export const reset = (session: DemoSession, at = new Date()): DemoSession => ({
  id: session.id,
  clockOffsetMs: 0,
  persona: 'patient',
  faults: new Set(),
  createdAt: session.createdAt,
  history: act(session, 'reset', 'cohort reseeded, clock zeroed, faults cleared', at),
})

/** Rows to clear on reset, in dependency order. Every table is session-scoped,
 *  so a reset is a delete keyed on one column and never a truncate. */
export const RESET_ORDER: readonly string[] = [
  'correction_targets',
  'corrections',
  'language_evidence',
  'extracted_fields',
  'utterances',
  'delivery_attempts',
  'deliveries',
  'gate_results',
  'renditions',
  'payloads',
  'needs_record_versions',
  'needs_records',
  'patients',
  'detector_reliability',
  // audit_log is deliberately last and deliberately included: a reset clears
  // the session's trail along with its data, because a trail referring to rows
  // that no longer exist is worse than none.
  'audit_log',
]

/** What the stub overlay shows. An injected fault must never be mistaken for
 *  real behaviour, and neither must a moved clock. */
export interface SessionBanner {
  readonly clockMoved: boolean
  readonly clockLabel: string | null
  readonly persona: Persona
  readonly activeFaults: readonly string[]
}

export const banner = (session: DemoSession): SessionBanner => {
  const hours = session.clockOffsetMs / 3_600_000
  return {
    clockMoved: session.clockOffsetMs !== 0,
    clockLabel: session.clockOffsetMs === 0 ? null : `Clock advanced ${formatOffset(hours)}`,
    persona: session.persona,
    activeFaults: [...session.faults].map((f) => FAULT_LABELS[f]),
  }
}

const formatOffset = (hours: number): string => {
  if (hours >= 24 && hours % 24 === 0) return `${hours / 24}d`
  if (hours >= 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`
  return `${hours}h`
}

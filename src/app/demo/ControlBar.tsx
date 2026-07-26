/**
 * The four demo controls, in a persistent bar.
 *
 * These are what make the sandbox playable rather than watchable. Someone will
 * try to break it; letting them, cheaply, is the point.
 *
 * Server-rendered forms rather than client state. The clock a screen renders
 * against has to be the clock stored for the session — a client-held one would
 * drift out of step with the outcomes it produces.
 */
import { FAULTS, FAULT_LABELS, type Fault, type Persona } from '@/lib/demo/session'
import type { SessionState } from '@/lib/demo/store'
import { advanceClockAction, resetAction, setPersonaAction, toggleFaultAction } from './actions'

const PERSONAS: { id: Persona; label: string }[] = [
  { id: 'patient', label: 'Patient' },
  { id: 'admin', label: 'Administrator' },
  { id: 'clinician', label: 'Clinician' },
  { id: 'manager', label: 'Service manager' },
  { id: 'researcher', label: 'Researcher' },
  { id: 'interpreter', label: 'Interpreter' },
  { id: 'safety_owner', label: 'Safety owner' },
]

const offsetLabel = (ms: number): string => {
  if (ms === 0) return 'Real time'
  const hours = Math.round(ms / 3_600_000)
  if (hours >= 24 && hours % 24 === 0) return `+${hours / 24}d`
  if (hours >= 24) return `+${Math.floor(hours / 24)}d ${hours % 24}h`
  return `+${hours}h`
}

const button = {
  minBlockSize: 'var(--target-min)',
  padding: '0 var(--space-3)',
  border: 'var(--border-width-sm) solid var(--border-color-default)',
  borderRadius: 'var(--radius-md)',
  background: 'var(--color-white)',
  color: 'var(--color-grey-900)',
  fontFamily: 'var(--font-family-base)',
  fontSize: 'var(--font-size-sm)',
  fontWeight: 'var(--font-weight-semibold)',
  cursor: 'pointer',
} as const

const label = {
  fontSize: 'var(--font-size-xs)',
  color: 'var(--color-grey-700)',
  fontWeight: 'var(--font-weight-semibold)',
  whiteSpace: 'nowrap',
} as const

export const ControlBar = ({ session }: { session: SessionState }) => (
  <section
    aria-label="Demo controls"
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 'var(--space-4)',
      flexWrap: 'wrap',
      padding: 'var(--space-2) var(--space-8)',
      background: 'var(--color-grey-100)',
      borderBottom: 'var(--border-width-sm) solid var(--border-color-default)',
      fontFamily: 'var(--font-family-base)',
    }}
  >
    {/* Clock. The only way to see a lock event fire. */}
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
      <span style={label}>Clock</span>
      {[1, 4, 24].map((hours) => (
        <form action={advanceClockAction} key={hours}>
          <input type="hidden" name="hours" value={hours} />
          <button type="submit" style={button}>
            +{hours}h
          </button>
        </form>
      ))}
      <output
        style={{
          ...label,
          fontFamily: 'var(--font-family-mono)',
          color: session.clockOffsetMs ? 'var(--color-amber)' : 'var(--color-grey-700)',
        }}
      >
        {offsetLabel(session.clockOffsetMs)}
      </output>
    </div>

    {/* Persona. The service has seven user types; showing one is showing a feature. */}
    <form action={setPersonaAction} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
      <label style={label} htmlFor="persona">
        Persona
      </label>
      <select id="persona" name="persona" defaultValue={session.persona} style={{ ...button, padding: '0 var(--space-2)' }}>
        {PERSONAS.map((persona) => (
          <option key={persona.id} value={persona.id}>
            {persona.label}
          </option>
        ))}
      </select>
      <button type="submit" style={button}>
        Switch
      </button>
    </form>

    {/* Fault injection. A good sceptic tries to break it on purpose. */}
    <details style={{ position: 'relative' }}>
      <summary style={{ ...button, display: 'inline-flex', alignItems: 'center', listStyle: 'none' }}>
        Faults{session.faults.length ? ` (${session.faults.length})` : ''}
      </summary>
      <div
        style={{
          position: 'absolute',
          zIndex: 20,
          insetInlineStart: 0,
          marginBlockStart: 'var(--space-1)',
          minInlineSize: '20rem',
          padding: 'var(--space-3)',
          background: 'var(--color-white)',
          border: 'var(--border-width-sm) solid var(--border-color-default)',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-lg)',
        }}
      >
        {FAULTS.map((fault: Fault) => (
          <form action={toggleFaultAction} key={fault}>
            <input type="hidden" name="fault" value={fault} />
            <button
              type="submit"
              style={{
                ...button,
                inlineSize: '100%',
                textAlign: 'start',
                marginBlockEnd: 'var(--space-1)',
                border: 0,
                background: session.faults.includes(fault)
                  ? 'var(--color-amber-light)'
                  : 'transparent',
                color: session.faults.includes(fault) ? 'var(--color-amber)' : 'var(--color-grey-900)',
                fontWeight: 'var(--font-weight-regular)',
              }}
            >
              <span aria-hidden="true">{session.faults.includes(fault) ? '☑' : '☐'}</span>{' '}
              {FAULT_LABELS[fault]}
            </button>
          </form>
        ))}
      </div>
    </details>

    <form action={resetAction} style={{ marginInlineStart: 'auto' }}>
      <button type="submit" style={button}>
        Reset
      </button>
    </form>

    {/*
      An injected fault, or a moved clock, must never be mistaken for real
      behaviour. Stated rather than implied by a colour.
    */}
    {(session.clockOffsetMs > 0 || session.faults.length > 0) && (
      <p
        role="status"
        style={{
          inlineSize: '100%',
          margin: 0,
          padding: 'var(--space-2) 0 0',
          fontSize: 'var(--font-size-xs)',
          color: 'var(--color-amber)',
          fontWeight: 'var(--font-weight-semibold)',
        }}
      >
        {session.clockOffsetMs > 0 && `Clock advanced ${offsetLabel(session.clockOffsetMs)}. `}
        {session.faults.length > 0 &&
          `${session.faults.length} fault${session.faults.length === 1 ? '' : 's'} injected: ${session.faults
            .map((f) => FAULT_LABELS[f])
            .join('; ')}.`}{' '}
        This is not the system behaving on its own.
      </p>
    )}
  </section>
)

/**
 * The interpreter pre-brief.
 *
 * The walkthrough is explicit that this, not the video, is the point of the
 * screen: interpreter time is the scarce resource in this market, and briefing
 * it well is where the product creates value. The designer's VideoCall covers
 * the call states and has no pre-brief, so this sits below it.
 *
 * Everything here is real. The payload and its glossary come from the fixture,
 * the channel resolution comes from the ladder, and the terminology list is
 * the glossary the rendition service would actually protect from free
 * translation.
 */
import type { Payload } from '@/lib/payload/types'
import type { Resolution } from '@/lib/ladder/resolve'

const panel = {
  background: 'var(--color-white)',
  border: 'var(--border-width-sm) solid var(--border-color-default)',
  borderRadius: 'var(--radius-lg)',
  padding: 'var(--space-5)',
} as const

const heading = {
  margin: '0 0 var(--space-3)',
  fontSize: 'var(--font-size-md)',
  fontWeight: 'var(--font-weight-semibold)',
  color: 'var(--color-grey-900)',
} as const

const meta = { fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-700)' } as const

export const InterpreterPreBrief = ({
  payload,
  resolution,
  interpreter,
}: {
  payload: Payload
  resolution: Resolution
  interpreter: { name: string; register: string; registerId: string; verifiedAt: Date } | null
}) => (
  <section
    aria-labelledby="prebrief"
    style={{
      padding: 'var(--space-8)',
      background: 'var(--color-grey-50)',
      borderTop: 'var(--border-width-sm) solid var(--border-color-default)',
      fontFamily: 'var(--font-family-base)',
    }}
  >
    <h2 id="prebrief" style={{ ...heading, fontSize: 'var(--font-size-xl)' }}>
      Interpreter pre-brief
    </h2>
    <p style={{ margin: '0 0 var(--space-5)', color: 'var(--color-grey-700)', maxInlineSize: '70ch' }}>
      Sent before the interpreter joins. Interpreter time is the scarce resource in this market;
      briefing it well is where the product creates value, and it is the part a booking portal does
      not do.
    </p>

    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(20rem, 1fr))', gap: 'var(--space-4)' }}>
      {/* Who is joining, and whether they are actually registered. */}
      <div style={panel}>
        <h3 style={heading}>Interpreter</h3>
        {interpreter ? (
          <dl style={{ display: 'grid', gap: 'var(--space-2)', margin: 0 }}>
            <div>
              <dt style={meta}>Name</dt>
              <dd style={{ margin: 0, fontWeight: 'var(--font-weight-medium)' }}>{interpreter.name}</dd>
            </div>
            <div>
              <dt style={meta}>Register</dt>
              <dd style={{ margin: 0, fontFamily: 'var(--font-family-mono)', fontSize: 'var(--font-size-sm)' }}>
                {interpreter.register} · {interpreter.registerId}
              </dd>
            </div>
            <div>
              {/* Verification is shown as a step that happened at a time, not
                  assumed. An unverified interpreter is a safeguarding problem,
                  not a formatting one. */}
              <dt style={meta}>Registration checked</dt>
              <dd style={{ margin: 0, fontWeight: 'var(--font-weight-medium)' }}>
                <time dateTime={interpreter.verifiedAt.toISOString()}>
                  {interpreter.verifiedAt.toLocaleString('en-GB', {
                    hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short',
                  })}
                </time>{' '}
                — at routing time
              </dd>
            </div>
            <div>
              <dt style={meta}>Video</dt>
              <dd style={{ margin: 0, color: 'var(--color-grey-700)' }}>
                A recorded human, labelled as a stub. There is no avatar and no synthetic signing
                anywhere in this codebase, not even as a placeholder.
              </dd>
            </div>
          </dl>
        ) : (
          <p style={{ margin: 0, color: 'var(--color-red)', fontWeight: 'var(--font-weight-semibold)' }}>
            No interpreter available. The contact does not resolve, and no channel substitutes for
            one — changing channel cannot manufacture supply.
          </p>
        )}
      </div>

      {/* What the appointment is about. */}
      <div style={panel}>
        <h3 style={heading}>Appointment context</h3>
        <dl style={{ display: 'grid', gap: 'var(--space-2)', margin: 0 }}>
          {payload.slots
            .filter((slot) => ['date', 'time', 'location'].includes(slot.kind))
            .map((slot) => (
              <div key={slot.id}>
                <dt style={meta}>{slot.label ?? slot.id}</dt>
                <dd style={{ margin: 0, fontWeight: 'var(--font-weight-medium)' }}>{slot.value}</dd>
              </div>
            ))}
          <div>
            <dt style={meta}>Resolved channel</dt>
            <dd style={{ margin: 0, fontWeight: 'var(--font-weight-medium)' }}>
              {resolution.selected
                ? `${resolution.selected.label} · ${resolution.selected.marginalCost.replace('_', ' ')} cost`
                : 'Nothing resolves'}
            </dd>
          </div>
        </dl>
      </div>

      {/* The terminology, which is the part that actually helps. */}
      <div style={panel}>
        <h3 style={heading}>Terminology likely to arise</h3>
        <p style={{ ...meta, margin: '0 0 var(--space-3)' }}>
          From the payload glossary — the same protected terms the rendition service refuses to
          free-translate. Sign equivalents are agreed with the interpreter, not assumed.
        </p>
        <ul style={{ margin: 0, paddingInlineStart: 'var(--space-4)', display: 'grid', gap: 'var(--space-2)' }}>
          {payload.glossary.map((term) => (
            <li key={term.id}>
              <strong>{term.term}</strong>
              <span style={{ ...meta, display: 'block' }}>
                To be confirmed with the interpreter — no agreed sign equivalent is recorded
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>

    <p style={{ margin: 'var(--space-4) 0 0', ...meta, maxInlineSize: '70ch' }}>
      Minimum necessary only. The pre-brief carries what the interpreter needs to do the job and
      nothing else — an interpreter does not need the patient&rsquo;s full record to interpret one
      appointment.
    </p>
  </section>
)

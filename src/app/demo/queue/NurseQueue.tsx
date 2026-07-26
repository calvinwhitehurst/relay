/**
 * The designer's NurseQueue, ported verbatim from `Figma Build V2`.
 *
 * Unchanged. Its content is placeholder rather than live — see the banner the
 * route renders above it.
 */
'use client'

import { useState } from 'react'
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  User,
  Phone,
  ArrowRight,
  Bell,
  ExternalLink,
} from 'lucide-react'
import CallPatientModal from './CallPatientModal'

interface Escalation {
  id: string
  band: 1 | 2 | 3 | 4
  waitMinutes: number
  patient: string
  reason: string
  assignedTo: string
  acknowledged: boolean
  autoEscalatedTo?: string
  autoEscalatedAt?: string
  overdue: boolean
  /** if true, this patient has a full communication thread to view */
  hasThread?: boolean
}

const ESCALATIONS: Escalation[] = [
  {
    id: 'e1',
    band: 1,
    waitMinutes: 22,
    patient: 'Amara Okafor',
    reason: 'Wound warmth reported — AI check-in call flagged concern over 24 hours',
    assignedTo: 'You',
    acknowledged: false,
    overdue: true,
    autoEscalatedTo: 'Sr. Diane Walsh',
    autoEscalatedAt: '14:07',
    hasThread: true,
  },
  {
    id: 'e2',
    band: 2,
    waitMinutes: 47,
    patient: 'Tariq Mohammed',
    reason: 'Wound warmth reported, over 24 hours',
    assignedTo: 'You',
    acknowledged: false,
    overdue: false,
  },
  {
    id: 'e3',
    band: 2,
    waitMinutes: 31,
    patient: 'Bridget Nwosu',
    reason: 'Unable to understand medication instructions — interpreter needed',
    assignedTo: 'J. Parsons',
    acknowledged: false,
    overdue: false,
  },
  {
    id: 'e4',
    band: 3,
    waitMinutes: 118,
    patient: 'Hector Villanueva',
    reason: 'Did not confirm attendance — third attempt, no response',
    assignedTo: 'You',
    acknowledged: true,
    overdue: false,
  },
]

const BACKLOG = [
  { id: 'b1', patient: 'Suki Patel', reason: 'Pain level 7 reported post-op' },
  { id: 'b2', patient: 'James Fielding', reason: 'Missed medication dose reported' },
  { id: 'b3', patient: 'Razia Begum', reason: 'Transport not arranged — interpreter session at risk' },
]

const BAND_LABELS: Record<number, { label: string; target: string }> = {
  1: { label: 'Band 1', target: 'Respond within 15 min' },
  2: { label: 'Band 2', target: 'Respond within 1 hour' },
  3: { label: 'Band 3', target: 'Respond within 4 hours' },
  4: { label: 'Band 4', target: 'Respond within 24 hours' },
}

function BandPill({ band }: { band: 1 | 2 | 3 | 4 }) {
  const styles: Record<number, { bg: string; color: string }> = {
    1: { bg: 'var(--color-band-1-bg)', color: 'var(--color-band-1)' },
    2: { bg: 'var(--color-band-2-bg)', color: 'var(--color-band-2)' },
    3: { bg: 'var(--color-band-3-bg)', color: 'var(--color-band-3)' },
    4: { bg: 'var(--color-band-4-bg)', color: 'var(--color-band-4)' },
  }
  // noUncheckedIndexedAccess: an unmapped band must not crash the queue.
  const { bg, color } = styles[band] ?? { bg: 'var(--color-grey-100)', color: 'var(--color-grey-700)' }
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 'var(--space-1)',
        padding: '2px var(--space-2)',
        borderRadius: 'var(--radius-sm)',
        background: bg,
        color,
        fontSize: 'var(--font-size-xs)',
        fontWeight: 'var(--font-weight-bold)',
        fontFamily: 'var(--font-family-base)',
        letterSpacing: '0.02em',
        whiteSpace: 'nowrap',
      }}
    >
      {BAND_LABELS[band]?.label ?? `Band ${band}`}
    </span>
  )
}

function WaitTime({ minutes, overdue }: { minutes: number; overdue: boolean }) {
  const hrs = Math.floor(minutes / 60)
  const mins = minutes % 60
  const label = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '3px',
        fontSize: 'var(--font-size-sm)',
        fontFamily: 'var(--font-family-base)',
        fontWeight: overdue ? 'var(--font-weight-bold)' : 'var(--font-weight-regular)',
        color: overdue ? 'var(--color-red)' : 'var(--color-grey-700)',
      }}
    >
      <Clock size={12} />
      {label} waiting
      {overdue && (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '2px',
            marginLeft: 'var(--space-1)',
            color: 'var(--color-red)',
            fontSize: 'var(--font-size-xs)',
          }}
        >
          <AlertTriangle size={11} />
          Overdue
        </span>
      )}
    </span>
  )
}

interface NurseQueueProps {
  /** Optional here: her App wired this to a thread drill-down that this route
   *  does not have, and a required prop with nothing to pass it is noise. */
  onOpenPatient?: () => void
}

export default function NurseQueue({ onOpenPatient = () => {} }: NurseQueueProps) {
  const [acknowledged, setAcknowledged] = useState<Set<string>>(new Set())
  const [backlogOpen, setBacklogOpen] = useState(false)
  const [callModalPatient, setCallModalPatient] = useState<string | null>(null)

  const ackItem = (id: string) => setAcknowledged((prev) => new Set([...prev, id]))

  return (
    <div
      style={{
        fontFamily: 'var(--font-family-base)',
        background: 'var(--color-grey-50)',
        minHeight: '100%',
        paddingBottom: 'var(--space-8)',
      }}
    >
      {/* Header */}
      <div
        style={{
          background: 'var(--color-nhs-blue)',
          color: 'var(--color-white)',
          padding: 'var(--space-4) var(--space-4) var(--space-3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', opacity: 0.7 }}>Relay · Ward 7B</p>
          <h1 style={{ margin: 0, fontSize: 'var(--font-size-md)', fontWeight: 'var(--font-weight-bold)', lineHeight: 'var(--line-height-tight)' }}>
            Escalation queue
          </h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <span
            style={{
              background: 'var(--color-red)',
              color: 'var(--color-white)',
              borderRadius: 'var(--radius-full)',
              fontSize: 'var(--font-size-xs)',
              fontWeight: 'var(--font-weight-bold)',
              padding: '2px 7px',
            }}
          >
            {ESCALATIONS.filter((e) => !e.acknowledged).length} open
          </span>
          <Bell size={20} />
        </div>
      </div>

      {/* Filter strip */}
      <div
        style={{
          background: 'var(--color-white)',
          borderBottom: 'var(--border-width-sm) solid var(--border-color-default)',
          padding: 'var(--space-2) var(--space-4)',
          display: 'flex',
          gap: 'var(--space-2)',
          overflowX: 'auto',
        }}
      >
        {['All', 'Assigned to me', 'Band 1–2', 'Overdue'].map((f) => (
          <button
            key={f}
            style={{
              padding: '4px var(--space-3)',
              borderRadius: 'var(--radius-full)',
              border: 'var(--border-width-sm) solid var(--border-color-default)',
              background: f === 'All' ? 'var(--color-nhs-blue)' : 'transparent',
              color: f === 'All' ? 'var(--color-white)' : 'var(--color-grey-700)',
              fontSize: 'var(--font-size-sm)',
              fontFamily: 'var(--font-family-base)',
              fontWeight: 'var(--font-weight-medium)',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Escalation list */}
      <div style={{ padding: 'var(--space-3) var(--space-4)', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        {ESCALATIONS.map((e) => {
          const isAcked = acknowledged.has(e.id) || e.acknowledged
          const isAmara = e.hasThread

          return (
            <div
              key={e.id}
              style={{
                background: 'var(--color-white)',
                borderRadius: 'var(--radius-lg)',
                border: e.overdue
                  ? `var(--border-width-md) solid var(--color-red)`
                  : `var(--border-width-sm) solid var(--border-color-default)`,
                boxShadow: 'var(--shadow-sm)',
                overflow: 'hidden',
                opacity: isAcked ? 0.65 : 1,
                /* subtle hover hint on Amara's card */
                cursor: isAmara ? 'default' : 'default',
              }}
            >
              {/* Auto-escalated notice */}
              {e.autoEscalatedTo && !isAcked && (
                <div
                  style={{
                    background: 'var(--color-red-light)',
                    borderBottom: `var(--border-width-sm) solid var(--color-red)`,
                    padding: 'var(--space-2) var(--space-3)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                  }}
                >
                  <AlertTriangle size={14} color="var(--color-red)" />
                  <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-red)', fontWeight: 'var(--font-weight-semibold)' }}>
                    Auto-escalated to {e.autoEscalatedTo} at {e.autoEscalatedAt} — target time passed
                  </span>
                </div>
              )}

              <div style={{ padding: 'var(--space-3)' }}>
                {/* Top row */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                      <BandPill band={e.band} />
                      <WaitTime minutes={e.waitMinutes} overdue={e.overdue} />
                    </div>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 'var(--font-size-base)',
                        fontWeight: 'var(--font-weight-semibold)',
                        color: 'var(--color-grey-900)',
                      }}
                    >
                      {e.patient}
                    </p>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 'var(--font-size-sm)',
                        color: 'var(--color-grey-700)',
                        lineHeight: 'var(--line-height-snug)',
                      }}
                    >
                      {e.reason}
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)', marginTop: 'var(--space-1)' }}>
                      <User size={12} color="var(--color-grey-500)" />
                      <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)' }}>
                        {e.assignedTo === 'You' ? 'Assigned to you' : `Assigned to ${e.assignedTo}`}
                      </span>
                    </div>
                  </div>

                  {/* Acknowledge action */}
                  {!isAcked ? (
                    <button
                      onClick={() => ackItem(e.id)}
                      aria-label={`Acknowledge escalation for ${e.patient}`}
                      style={{
                        flexShrink: 0,
                        padding: 'var(--space-2) var(--space-3)',
                        borderRadius: 'var(--radius-md)',
                        border: `var(--border-width-md) solid var(--color-nhs-blue)`,
                        background: 'var(--color-white)',
                        color: 'var(--color-nhs-blue)',
                        fontSize: 'var(--font-size-sm)',
                        fontFamily: 'var(--font-family-base)',
                        fontWeight: 'var(--font-weight-semibold)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-1)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <CheckCircle2 size={14} />
                      Acknowledge
                    </button>
                  ) : (
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-1)',
                        fontSize: 'var(--font-size-xs)',
                        color: 'var(--color-green)',
                        fontWeight: 'var(--font-weight-semibold)',
                      }}
                    >
                      <CheckCircle2 size={13} />
                      Acknowledged
                    </span>
                  )}
                </div>

                {/* Quick actions */}
                {!isAcked && (
                  <div
                    style={{
                      display: 'flex',
                      gap: 'var(--space-2)',
                      marginTop: 'var(--space-3)',
                      paddingTop: 'var(--space-3)',
                      borderTop: `var(--border-width-sm) solid var(--border-color-default)`,
                    }}
                  >
                    <button
                      onClick={isAmara ? () => setCallModalPatient(e.patient) : undefined}
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 'var(--space-1)',
                        padding: 'var(--space-2)',
                        borderRadius: 'var(--radius-md)',
                        border: isAmara
                          ? `var(--border-width-md) solid var(--color-green)`
                          : `var(--border-width-sm) solid var(--border-color-default)`,
                        background: isAmara ? 'var(--color-green)' : 'var(--color-grey-50)',
                        color: isAmara ? 'var(--color-white)' : 'var(--color-grey-700)',
                        fontSize: 'var(--font-size-sm)',
                        fontFamily: 'var(--font-family-base)',
                        fontWeight: isAmara ? 'var(--font-weight-semibold)' : 'var(--font-weight-regular)',
                        cursor: 'pointer',
                      }}
                    >
                      <Phone size={13} />
                      Call patient
                    </button>
                    <button
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 'var(--space-1)',
                        padding: 'var(--space-2)',
                        borderRadius: 'var(--radius-md)',
                        border: `var(--border-width-sm) solid var(--border-color-default)`,
                        background: 'var(--color-grey-50)',
                        color: 'var(--color-grey-700)',
                        fontSize: 'var(--font-size-sm)',
                        fontFamily: 'var(--font-family-base)',
                        cursor: 'pointer',
                      }}
                    >
                      <ArrowRight size={13} />
                      Reassign
                    </button>

                    {/* View button — opens patient thread for Amara, plain expand for others */}
                    {isAmara ? (
                      <button
                        onClick={onOpenPatient}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 'var(--space-1)',
                          padding: 'var(--space-2) var(--space-3)',
                          borderRadius: 'var(--radius-md)',
                          border: `var(--border-width-md) solid var(--color-nhs-blue)`,
                          background: 'var(--color-nhs-blue)',
                          color: 'var(--color-white)',
                          fontSize: 'var(--font-size-sm)',
                          fontFamily: 'var(--font-family-base)',
                          fontWeight: 'var(--font-weight-semibold)',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        View full history
                        <ExternalLink size={12} />
                      </button>
                    ) : (
                      <button
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 'var(--space-1)',
                          padding: 'var(--space-2) var(--space-3)',
                          borderRadius: 'var(--radius-md)',
                          border: `var(--border-width-sm) solid var(--border-color-default)`,
                          background: 'var(--color-grey-50)',
                          color: 'var(--color-grey-700)',
                          fontSize: 'var(--font-size-sm)',
                          fontFamily: 'var(--font-family-base)',
                          cursor: 'pointer',
                        }}
                      >
                        View
                        <ChevronRight size={13} />
                      </button>
                    )}
                  </div>
                )}

                {/* Thread hint on Amara's card */}
                {isAmara && !isAcked && (
                  <button
                    onClick={onOpenPatient}
                    style={{
                      width: '100%',
                      marginTop: 'var(--space-2)',
                      padding: 'var(--space-2) var(--space-3)',
                      borderRadius: 'var(--radius-md)',
                      border: `var(--border-width-sm) dashed var(--color-nhs-blue)`,
                      background: 'var(--color-grey-50)',
                      color: 'var(--color-nhs-blue)',
                      fontSize: 'var(--font-size-xs)',
                      fontFamily: 'var(--font-family-base)',
                      fontWeight: 'var(--font-weight-medium)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 'var(--space-2)',
                      textAlign: 'center',
                    }}
                  >
                    <span style={{ opacity: 0.7 }}>Prior contacts:</span>
                    AI check-in call · SMS confirmation · Appointment letter · Correction SMS
                    <ChevronRight size={12} />
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Call patient modal */}
      {callModalPatient && (
        <CallPatientModal
          patientName={callModalPatient}
          onClose={() => setCallModalPatient(null)}
        />
      )}

      {/* Backlog section */}
      <div style={{ padding: '0 var(--space-4)' }}>
        <button
          onClick={() => setBacklogOpen((o) => !o)}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 'var(--space-3) var(--space-4)',
            background: 'var(--color-white)',
            border: `var(--border-width-sm) solid var(--border-color-default)`,
            borderRadius: 'var(--radius-lg)',
            cursor: 'pointer',
            fontFamily: 'var(--font-family-base)',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-700)' }}>
            Backlog — outcome logging needed
            <span
              style={{
                background: 'var(--color-grey-100)',
                color: 'var(--color-grey-700)',
                borderRadius: 'var(--radius-full)',
                fontSize: 'var(--font-size-xs)',
                fontWeight: 'var(--font-weight-bold)',
                padding: '1px 7px',
              }}
            >
              {BACKLOG.length}
            </span>
          </span>
          {backlogOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </button>

        {backlogOpen && (
          <div
            style={{
              background: 'var(--color-white)',
              border: `var(--border-width-sm) solid var(--border-color-default)`,
              borderTop: 'none',
              borderRadius: '0 0 var(--radius-lg) var(--radius-lg)',
              overflow: 'hidden',
            }}
          >
            {BACKLOG.map((b, i) => (
              <div
                key={b.id}
                style={{
                  padding: 'var(--space-3) var(--space-4)',
                  borderTop: i > 0 ? `var(--border-width-sm) solid var(--border-color-default)` : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 'var(--space-3)',
                }}
              >
                <div>
                  <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)' }}>{b.patient}</p>
                  <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)' }}>{b.reason}</p>
                </div>
                <button
                  style={{
                    padding: '4px var(--space-3)',
                    borderRadius: 'var(--radius-md)',
                    border: `var(--border-width-sm) solid var(--color-nhs-blue)`,
                    background: 'transparent',
                    color: 'var(--color-nhs-blue)',
                    fontSize: 'var(--font-size-xs)',
                    fontFamily: 'var(--font-family-base)',
                    fontWeight: 'var(--font-weight-semibold)',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Log outcome
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

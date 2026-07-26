import { useState } from 'react'
import {
  MessageSquare,
  Mail,
  Video,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  User,
  Bot,
  Clock,
  Play,
  FileText,
  Volume2,
  Info,
  ChevronLeft,
} from 'lucide-react'

// ── Types ─────────────────────────────────────────────────────────────────────

type Channel = 'sms' | 'ai-call' | 'letter' | 'video-call' | 'reply-slip'
type Direction = 'outbound' | 'inbound' | 'both'
type OutcomeKind = 'confirmed' | 'escalated' | 'no-response' | 'correction' | 'redirect' | 'record-update'

interface ExtractedField {
  label: string
  value: string
  confidence: 'high' | 'medium' | 'low'
}

interface ContactEvent {
  id: string
  timestamp: string          // display string
  isoTs: string              // for ordering
  channel: Channel
  direction: Direction
  subject: string            // one-line summary shown in collapsed view
  outboundSummary?: string   // what the system sent / said
  patientWords?: string      // verbatim patient response — always shown before any extraction
  audioClip?: boolean        // if true, show a playable clip placeholder
  extracted?: ExtractedField[]
  triggerRule?: string
  outcome: OutcomeKind
  outcomeNote: string
  rendition?: string         // e.g. "Plain language · Bengali translation"
  safetyGate?: 'pass' | 'fail'
  deliveryStatus?: 'delivered' | 'failed' | 'unrecallable'
  corrects?: string          // id of an earlier event this corrects
  isCorrection?: boolean
}

// ── Fixture data — Amara Okafor, eye surgery pathway ─────────────────────────

const PATIENT = {
  name: 'Amara Okafor',
  dob: '14 Mar 1962',
  ref: 'OKA-2026-7742',
  pathway: 'Eye surgery — cataract (right)',
  needsRecord: {
    format: 'Plain language',
    language: 'English',
    channel: 'SMS first, then phone call',
    other: 'Large print for any postal correspondence',
    version: 'v3 · confirmed 2 Jun 2026',
  },
}

const EVENTS: ContactEvent[] = [
  {
    id: 'ev-1',
    timestamp: 'Mon 21 Jul 2026 · 09:02',
    isoTs: '2026-07-21T09:02:00',
    channel: 'letter',
    direction: 'outbound',
    subject: 'Appointment letter sent — eye surgery Tue 12 Aug at 9:30am',
    outboundSummary:
      'Appointment letter dispatched via Royal Mail. Large print format, plain English. Stated appointment time as 9:30am — later found to be incorrect.',
    rendition: 'Large print · Plain language · English',
    safetyGate: 'pass',
    deliveryStatus: 'unrecallable',
    outcome: 'correction',
    outcomeNote: 'Letter contained wrong time (9:30am instead of 7:30am). Past recall window — superseding letter issued.',
  },
  {
    id: 'ev-2',
    timestamp: 'Tue 22 Jul 2026 · 09:14',
    isoTs: '2026-07-22T09:14:00',
    channel: 'sms',
    direction: 'both',
    subject: 'SMS confirmation — appointment Tue 12 Aug · Patient replied YES',
    outboundSummary:
      'Your eye operation is Tue 12 Aug at 9:30am at St. Thomas\'s Hospital, Day Surgery, Level 2. Do not eat or drink after midnight on Mon 11 Aug. Reply YES to confirm or CALL to speak to someone.',
    patientWords: 'YES',
    extracted: [
      { label: 'Confirmed attendance', value: 'Yes', confidence: 'high' },
      { label: 'Response channel', value: 'SMS reply', confidence: 'high' },
    ],
    rendition: 'Plain language · English',
    safetyGate: 'pass',
    deliveryStatus: 'delivered',
    outcome: 'confirmed',
    outcomeNote: 'Patient confirmed. Appointment booked. Incorrect time not yet detected.',
  },
  {
    id: 'ev-3',
    timestamp: 'Wed 23 Jul 2026 · 08:45',
    isoTs: '2026-07-23T08:45:00',
    channel: 'ai-call',
    direction: 'both',
    subject: 'AI check-in call — post-discharge wound check · Concern flagged',
    outboundSummary:
      'Automated check-in call placed to patient. Script: "This is a call from St. Thomas\'s Hospital. We are checking on your recovery. Are you experiencing any pain or warmth around your wound site?"',
    patientWords:
      '"Yeah it\'s a bit warm, like, around the edge. Started yesterday I think. It\'s not like terrible pain but it\'s definitely warm when I touch it."',
    audioClip: true,
    extracted: [
      { label: 'Symptom reported', value: 'Warmth around wound site', confidence: 'high' },
      { label: 'Duration', value: 'Since yesterday (approx)', confidence: 'medium' },
      { label: 'Pain level', value: 'Not severe — described as noticeable warmth', confidence: 'medium' },
      { label: 'Patient language', value: 'English (confident match)', confidence: 'high' },
    ],
    triggerRule:
      'Post-surgical wound check — Rule 14: warmth reported for more than 24 hours triggers Band 2 escalation to clinical team.',
    outcome: 'escalated',
    outcomeNote: 'Band 2 escalation raised. Assigned to nursing queue. Target: acknowledge within 1 hour.',
    rendition: 'Plain language · English',
    safetyGate: 'pass',
    deliveryStatus: 'delivered',
  },
  {
    id: 'ev-4',
    timestamp: 'Wed 23 Jul 2026 · 14:07',
    isoTs: '2026-07-23T14:07:00',
    channel: 'sms',
    direction: 'outbound',
    subject: 'CORRECTION SMS — wrong appointment time in original letter',
    isCorrection: true,
    corrects: 'ev-1',
    outboundSummary:
      'CORRECTION: The message sent on Tuesday about your eye operation had an error. Please ignore it. Correct information: your operation is Tue 12 Aug at 7:30am — not 9:30am. Do not eat or drink after midnight on Mon 11 Aug. Reply YES to confirm the correct time, or CALL to speak to someone.',
    rendition: 'Plain language · English',
    safetyGate: 'pass',
    deliveryStatus: 'delivered',
    outcome: 'correction',
    outcomeNote: 'Superseding SMS sent. Patient yet to reply at time of sending.',
  },
  {
    id: 'ev-5',
    timestamp: 'Wed 23 Jul 2026 · 14:19',
    isoTs: '2026-07-23T14:19:00',
    channel: 'sms',
    direction: 'inbound',
    subject: 'Patient replied to correction SMS — confirmed correct time',
    patientWords: 'Yes confirmed',
    extracted: [
      { label: 'Confirmed corrected time (7:30am)', value: 'Yes', confidence: 'high' },
      { label: 'Apparent understanding', value: 'Patient replied to correction message specifically', confidence: 'medium' },
    ],
    outcome: 'confirmed',
    outcomeNote: 'Correct time confirmed by patient. Needs record updated: correction acknowledged.',
    rendition: 'N/A — inbound',
    deliveryStatus: 'delivered',
  },
]

// ── Channel config ────────────────────────────────────────────────────────────

const CHANNEL_META: Record<Channel, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  sms: {
    label: 'SMS',
    color: 'var(--color-nhs-blue)',
    bg: 'var(--color-grey-50)',
    icon: <MessageSquare size={15} />,
  },
  'ai-call': {
    label: 'AI phone call',
    color: 'var(--color-purple)',
    bg: 'var(--color-purple-light)',
    icon: <Bot size={15} />,
  },
  letter: {
    label: 'Letter (post)',
    color: 'var(--color-grey-700)',
    bg: 'var(--color-grey-100)',
    icon: <Mail size={15} />,
  },
  'video-call': {
    label: 'Video call',
    color: 'var(--color-green)',
    bg: 'var(--color-green-light)',
    icon: <Video size={15} />,
  },
  'reply-slip': {
    label: 'Reply slip',
    color: 'var(--color-amber)',
    bg: 'var(--color-amber-light)',
    icon: <FileText size={15} />,
  },
}

const OUTCOME_META: Record<OutcomeKind, { label: string; color: string; bg: string }> = {
  confirmed: { label: 'Confirmed', color: 'var(--color-green)', bg: 'var(--color-green-light)' },
  escalated: { label: 'Escalated', color: 'var(--color-red)', bg: 'var(--color-red-light)' },
  'no-response': { label: 'No response', color: 'var(--color-amber)', bg: 'var(--color-amber-light)' },
  correction: { label: 'Correction', color: 'var(--color-amber)', bg: 'var(--color-amber-light)' },
  redirect: { label: 'Redirected', color: 'var(--color-nhs-blue)', bg: 'var(--color-grey-50)' },
  'record-update': { label: 'Record updated', color: 'var(--color-green)', bg: 'var(--color-green-light)' },
}

// ── Sub-components ────────────────────────────────────────────────────────────

function ChannelPill({ channel, direction }: { channel: Channel; direction: Direction }) {
  const meta = CHANNEL_META[channel]
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          padding: '3px var(--space-2)',
          borderRadius: 'var(--radius-sm)',
          background: meta.bg,
          color: meta.color,
          fontSize: 'var(--font-size-xs)',
          fontFamily: 'var(--font-family-base)',
          fontWeight: 'var(--font-weight-semibold)',
          border: `1px solid ${meta.color}22`,
        }}
      >
        {meta.icon}
        {meta.label}
      </span>
      <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontFamily: 'var(--font-family-base)' }}>
        {direction === 'outbound' ? '↗ Outbound' : direction === 'inbound' ? '↙ Inbound' : '↕ Outbound + reply'}
      </span>
    </div>
  )
}

function OutcomePill({ outcome }: { outcome: OutcomeKind }) {
  const meta = OUTCOME_META[outcome]
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '2px var(--space-2)',
        borderRadius: 'var(--radius-full)',
        background: meta.bg,
        color: meta.color,
        fontSize: 'var(--font-size-xs)',
        fontFamily: 'var(--font-family-base)',
        fontWeight: 'var(--font-weight-semibold)',
      }}
    >
      {outcome === 'confirmed' && <CheckCircle2 size={11} />}
      {outcome === 'escalated' && <AlertTriangle size={11} />}
      {outcome === 'correction' && <ArrowRight size={11} />}
      {outcome === 'no-response' && <Clock size={11} />}
      {meta.label}
    </span>
  )
}

function ConfidenceDot({ level }: { level: 'high' | 'medium' | 'low' }) {
  const colors = { high: 'var(--color-green)', medium: 'var(--color-amber)', low: 'var(--color-red)' }
  const labels = { high: 'High confidence', medium: 'Medium confidence', low: 'Low confidence' }
  return (
    <span
      title={labels[level]}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '3px',
        fontSize: 'var(--font-size-xs)',
        color: colors[level],
        fontFamily: 'var(--font-family-base)',
      }}
    >
      <span
        style={{
          width: '7px',
          height: '7px',
          borderRadius: 'var(--radius-full)',
          background: colors[level],
          display: 'inline-block',
          flexShrink: 0,
        }}
      />
      {labels[level]}
    </span>
  )
}

function AudioClipPlaceholder() {
  const [playing, setPlaying] = useState(false)
  return (
    <button
      onClick={() => setPlaying((p) => !p)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-3)',
        padding: 'var(--space-3) var(--space-4)',
        background: 'var(--color-grey-50)',
        border: `1px solid var(--border-color-default)`,
        borderRadius: 'var(--radius-lg)',
        cursor: 'pointer',
        fontFamily: 'var(--font-family-base)',
        width: '100%',
        maxWidth: '340px',
      }}
    >
      <div
        style={{
          width: '34px',
          height: '34px',
          borderRadius: 'var(--radius-full)',
          background: playing ? 'var(--color-purple)' : 'var(--color-nhs-blue)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          color: 'var(--color-white)',
          transition: 'background 0.15s',
        }}
      >
        {playing ? <Volume2 size={16} /> : <Play size={16} />}
      </div>
      <div style={{ flex: 1, textAlign: 'left' }}>
        <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)', color: 'var(--color-grey-900)' }}>
          {playing ? 'Playing — 0:08 / 0:34' : 'Patient response — 0:34'}
        </p>
        <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)' }}>
          AI call · 23 Jul 2026 · 08:47
        </p>
      </div>
      {/* Waveform visual */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '2px', height: '24px' }}>
        {[4, 8, 14, 10, 18, 12, 6, 16, 10, 8, 14, 6].map((h, i) => (
          <div
            key={i}
            style={{
              width: '3px',
              height: `${h}px`,
              borderRadius: '2px',
              background: playing && i < 4 ? 'var(--color-purple)' : 'var(--color-grey-300)',
              transition: 'background 0.2s',
            }}
          />
        ))}
      </div>
    </button>
  )
}

function EventCard({ event, correctedByMap }: { event: ContactEvent; correctedByMap: Record<string, string> }) {
  const [expanded, setExpanded] = useState(event.outcome === 'escalated')
  const meta = CHANNEL_META[event.channel]
  const correctedById = correctedByMap[event.id]

  return (
    <div style={{ display: 'flex', gap: 'var(--space-4)', alignItems: 'flex-start' }}>
      {/* Timeline spine + icon */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '40px', flexShrink: 0 }}>
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: 'var(--radius-full)',
            background: event.isCorrection ? 'var(--color-amber-light)' : meta.bg,
            border: `2px solid ${event.isCorrection ? 'var(--color-amber)' : meta.color}33`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: event.isCorrection ? 'var(--color-amber)' : meta.color,
            flexShrink: 0,
          }}
        >
          {meta.icon}
        </div>
        <div
          style={{
            width: '2px',
            flex: 1,
            minHeight: '24px',
            background: 'var(--color-grey-200)',
            marginTop: 'var(--space-1)',
          }}
        />
      </div>

      {/* Card */}
      <div
        style={{
          flex: 1,
          background: 'var(--color-white)',
          border: event.outcome === 'escalated'
            ? `var(--border-width-md) solid var(--color-red)`
            : event.isCorrection
            ? `var(--border-width-md) solid var(--color-amber)`
            : `var(--border-width-sm) solid var(--border-color-default)`,
          borderRadius: 'var(--radius-xl)',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-sm)',
          marginBottom: 'var(--space-4)',
        }}
      >
        {/* Correction notice */}
        {event.isCorrection && (
          <div
            style={{
              background: 'var(--color-amber-light)',
              borderBottom: `1px solid var(--color-amber)`,
              padding: 'var(--space-2) var(--space-4)',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
            }}
          >
            <AlertTriangle size={13} color="var(--color-amber)" />
            <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-amber)', fontWeight: 'var(--font-weight-semibold)', fontFamily: 'var(--font-family-base)' }}>
              Correction — supersedes earlier contact
            </span>
          </div>
        )}

        {/* Unrecallable notice */}
        {event.deliveryStatus === 'unrecallable' && (
          <div
            style={{
              background: 'var(--color-red-light)',
              borderBottom: `1px solid var(--color-red)`,
              padding: 'var(--space-2) var(--space-4)',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
            }}
          >
            <AlertTriangle size={13} color="var(--color-red)" />
            <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-red)', fontWeight: 'var(--font-weight-semibold)', fontFamily: 'var(--font-family-base)' }}>
              Past recall window — letter unrecallable. Superseding contact issued. Error recorded.
            </span>
          </div>
        )}

        {/* Corrected by notice */}
        {correctedById && (
          <div
            style={{
              background: 'var(--color-grey-50)',
              borderBottom: `1px solid var(--border-color-default)`,
              padding: 'var(--space-2) var(--space-4)',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
            }}
          >
            <Info size={13} color="var(--color-grey-500)" />
            <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontFamily: 'var(--font-family-base)' }}>
              This contact was superseded — see correction sent later in this thread
            </span>
          </div>
        )}

        {/* Card header — always visible */}
        <button
          onClick={() => setExpanded((e) => !e)}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 'var(--space-3)',
            padding: 'var(--space-4) var(--space-5)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            textAlign: 'left',
            borderBottom: expanded ? `var(--border-width-sm) solid var(--border-color-default)` : 'none',
            fontFamily: 'var(--font-family-base)',
          }}
        >
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {/* Timestamp + channel + outcome */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontFamily: 'var(--font-family-base)', whiteSpace: 'nowrap' }}>
                {event.timestamp}
              </span>
              <ChannelPill channel={event.channel} direction={event.direction} />
              <OutcomePill outcome={event.outcome} />
            </div>
            {/* Subject line */}
            <p style={{ margin: 0, fontSize: 'var(--font-size-base)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)', lineHeight: 'var(--line-height-snug)' }}>
              {event.subject}
            </p>
            {/* Patient words preview if present and collapsed */}
            {!expanded && event.patientWords && (
              <p
                style={{
                  margin: 0,
                  fontSize: 'var(--font-size-sm)',
                  color: 'var(--color-grey-700)',
                  fontStyle: 'italic',
                  lineHeight: 'var(--line-height-snug)',
                  display: '-webkit-box',
                  WebkitLineClamp: 1,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                "{event.patientWords}"
              </p>
            )}
          </div>
          <div style={{ flexShrink: 0, color: 'var(--color-grey-500)', marginTop: '2px' }}>
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </div>
        </button>

        {/* Expanded detail */}
        {expanded && (
          <div style={{ padding: 'var(--space-5)', display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>

            {/* What was sent */}
            {event.outboundSummary && (
              <div>
                <p style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-500)', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-family-base)' }}>
                  {event.channel === 'ai-call' ? 'AI script sent to patient' : event.channel === 'letter' ? 'Letter content' : 'Message sent to patient'}
                </p>
                <div
                  style={{
                    padding: 'var(--space-3) var(--space-4)',
                    background: 'var(--color-grey-50)',
                    border: `var(--border-width-sm) solid var(--border-color-default)`,
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    gap: 'var(--space-3)',
                    alignItems: 'flex-start',
                  }}
                >
                  <div style={{ flexShrink: 0, marginTop: '2px', color: 'var(--color-grey-500)' }}>
                    {event.channel === 'ai-call' ? <Bot size={15} /> : event.channel === 'letter' ? <Mail size={15} /> : <MessageSquare size={15} />}
                  </div>
                  <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-900)', lineHeight: 'var(--line-height-relaxed)', fontFamily: 'var(--font-family-base)', whiteSpace: 'pre-line' }}>
                    {event.outboundSummary}
                  </p>
                </div>
                {event.rendition && (
                  <p style={{ margin: 'var(--space-2) 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontFamily: 'var(--font-family-base)' }}>
                    Rendition: {event.rendition}
                    {event.safetyGate && (
                      <span style={{ marginLeft: 'var(--space-3)', color: event.safetyGate === 'pass' ? 'var(--color-green)' : 'var(--color-red)', fontWeight: 'var(--font-weight-semibold)' }}>
                        · Safety gate: {event.safetyGate === 'pass' ? '✓ Pass' : '✗ Fail'}
                      </span>
                    )}
                  </p>
                )}
              </div>
            )}

            {/* Patient's own words — shown before any extraction */}
            {event.patientWords && (
              <div>
                <p style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-500)', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-family-base)' }}>
                  Patient response — verbatim
                </p>
                {event.audioClip && <AudioClipPlaceholder />}
                <div
                  style={{
                    marginTop: event.audioClip ? 'var(--space-3)' : 0,
                    padding: 'var(--space-4)',
                    background: 'var(--color-white)',
                    border: `var(--border-width-md) solid var(--color-nhs-light-blue)`,
                    borderLeft: `4px solid var(--color-nhs-blue)`,
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    gap: 'var(--space-3)',
                  }}
                >
                  <User size={16} color="var(--color-nhs-blue)" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <p style={{ margin: 0, fontSize: 'var(--font-size-base)', color: 'var(--color-grey-900)', lineHeight: 'var(--line-height-relaxed)', fontFamily: 'var(--font-family-base)', fontStyle: 'italic' }}>
                    "{event.patientWords}"
                  </p>
                </div>
              </div>
            )}

            {/* Extracted structured data */}
            {event.extracted && event.extracted.length > 0 && (
              <div>
                <p style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-500)', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-family-base)' }}>
                  Extracted from patient statement — not a clinical assessment
                </p>
                <div
                  style={{
                    border: `var(--border-width-sm) solid var(--border-color-default)`,
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                  }}
                >
                  {event.extracted.map((field, i) => (
                    <div
                      key={field.label}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        padding: 'var(--space-3) var(--space-4)',
                        borderTop: i > 0 ? `var(--border-width-sm) solid var(--border-color-default)` : 'none',
                        background: 'var(--color-white)',
                        gap: 'var(--space-4)',
                      }}
                    >
                      <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-700)', fontFamily: 'var(--font-family-base)', minWidth: '200px' }}>
                        {field.label}
                      </span>
                      <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)', color: 'var(--color-grey-900)', fontFamily: 'var(--font-family-base)', flex: 1 }}>
                        {field.value}
                      </span>
                      <ConfidenceDot level={field.confidence} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Trigger rule */}
            {event.triggerRule && (
              <div
                style={{
                  padding: 'var(--space-3) var(--space-4)',
                  background: 'var(--color-red-light)',
                  border: `var(--border-width-sm) solid var(--color-red)22`,
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  gap: 'var(--space-3)',
                  alignItems: 'flex-start',
                }}
              >
                <AlertTriangle size={15} color="var(--color-red)" style={{ flexShrink: 0, marginTop: '1px' }} />
                <div>
                  <p style={{ margin: '0 0 2px', fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-red)', fontFamily: 'var(--font-family-base)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Triggered by
                  </p>
                  <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-900)', fontFamily: 'var(--font-family-base)', lineHeight: 'var(--line-height-snug)' }}>
                    {event.triggerRule}
                  </p>
                </div>
              </div>
            )}

            {/* Outcome */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 'var(--space-3)',
                padding: 'var(--space-3) var(--space-4)',
                background: OUTCOME_META[event.outcome].bg,
                borderRadius: 'var(--radius-md)',
              }}
            >
              <ArrowRight size={15} color={OUTCOME_META[event.outcome].color} style={{ flexShrink: 0, marginTop: '1px' }} />
              <div>
                <p style={{ margin: '0 0 2px', fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', color: OUTCOME_META[event.outcome].color, fontFamily: 'var(--font-family-base)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Outcome — {OUTCOME_META[event.outcome].label}
                </p>
                <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-900)', fontFamily: 'var(--font-family-base)', lineHeight: 'var(--line-height-snug)' }}>
                  {event.outcomeNote}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Main screen ───────────────────────────────────────────────────────────────

interface PatientThreadProps {
  onBack: () => void
}

export default function PatientThread({ onBack }: PatientThreadProps) {
  const [filter, setFilter] = useState<'all' | Channel | 'inbound'>('all')

  // Build a map of eventId → correctedBy event id
  const correctedByMap: Record<string, string> = {}
  EVENTS.forEach((ev) => {
    if (ev.corrects) correctedByMap[ev.corrects] = ev.id
  })

  const filtered = EVENTS.filter((ev) => {
    if (filter === 'all') return true
    if (filter === 'inbound') return ev.direction === 'inbound' || ev.direction === 'both'
    return ev.channel === filter
  })

  const channels: Array<{ key: 'all' | Channel | 'inbound'; label: string }> = [
    { key: 'all', label: 'All contacts' },
    { key: 'ai-call', label: 'AI calls' },
    { key: 'sms', label: 'SMS' },
    { key: 'letter', label: 'Letters' },
    { key: 'inbound', label: 'Patient responses' },
  ]

  return (
    <div style={{ fontFamily: 'var(--font-family-base)', background: 'var(--color-grey-50)', minHeight: '100%' }}>

      {/* Page header */}
      <div
        style={{
          background: 'var(--color-white)',
          borderBottom: `var(--border-width-sm) solid var(--border-color-default)`,
          padding: 'var(--space-5) var(--space-8)',
        }}
      >
        {/* Back breadcrumb */}
        <button
          onClick={onBack}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 'var(--space-1)',
            padding: '4px 0',
            marginBottom: 'var(--space-3)',
            background: 'none',
            border: 'none',
            color: 'var(--color-nhs-blue)',
            fontSize: 'var(--font-size-sm)',
            fontFamily: 'var(--font-family-base)',
            fontWeight: 'var(--font-weight-medium)',
            cursor: 'pointer',
          }}
        >
          <ChevronLeft size={16} />
          Back to escalation queue
        </button>

        {/* Patient identity */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--space-6)', flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-grey-900)', lineHeight: 'var(--line-height-tight)' }}>
              {PATIENT.name}
            </h1>
            <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-500)' }}>
              DOB {PATIENT.dob} · Ref {PATIENT.ref} · {PATIENT.pathway}
            </p>
          </div>

          {/* Needs record summary */}
          <div
            style={{
              background: 'var(--color-grey-50)',
              border: `var(--border-width-sm) solid var(--border-color-default)`,
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--space-3) var(--space-4)',
              display: 'flex',
              gap: 'var(--space-5)',
              flexWrap: 'wrap',
            }}
          >
            {[
              { label: 'Format', value: PATIENT.needsRecord.format },
              { label: 'Language', value: PATIENT.needsRecord.language },
              { label: 'Preferred channel', value: PATIENT.needsRecord.channel },
              { label: 'Other', value: PATIENT.needsRecord.other },
            ].map((item) => (
              <div key={item.label}>
                <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontWeight: 'var(--font-weight-semibold)', fontFamily: 'var(--font-family-base)' }}>
                  {item.label}
                </p>
                <p style={{ margin: '1px 0 0', fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-900)', fontFamily: 'var(--font-family-base)' }}>
                  {item.value}
                </p>
              </div>
            ))}
            <div>
              <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontWeight: 'var(--font-weight-semibold)', fontFamily: 'var(--font-family-base)' }}>
                Needs record
              </p>
              <p style={{ margin: '1px 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-green)', fontWeight: 'var(--font-weight-medium)', fontFamily: 'var(--font-family-base)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <CheckCircle2 size={11} />
                {PATIENT.needsRecord.version}
              </p>
            </div>
          </div>
        </div>

        {/* Active escalation notice */}
        <div
          style={{
            marginTop: 'var(--space-4)',
            padding: 'var(--space-3) var(--space-4)',
            background: 'var(--color-red-light)',
            border: `var(--border-width-md) solid var(--color-red)`,
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-4)',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <AlertTriangle size={16} color="var(--color-red)" />
            <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-red)', fontFamily: 'var(--font-family-base)' }}>
              Band 2 escalation open
            </span>
            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-700)', fontFamily: 'var(--font-family-base)' }}>
              Wound warmth reported · Waiting 47 minutes · Assigned to you
            </span>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <button
              style={{
                padding: 'var(--space-2) var(--space-4)',
                borderRadius: 'var(--radius-md)',
                border: `var(--border-width-md) solid var(--color-nhs-blue)`,
                background: 'var(--color-white)',
                color: 'var(--color-nhs-blue)',
                fontSize: 'var(--font-size-sm)',
                fontFamily: 'var(--font-family-base)',
                fontWeight: 'var(--font-weight-semibold)',
                cursor: 'pointer',
              }}
            >
              Reassign
            </button>
            <button
              style={{
                padding: 'var(--space-2) var(--space-4)',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                background: 'var(--color-nhs-blue)',
                color: 'var(--color-white)',
                fontSize: 'var(--font-size-sm)',
                fontFamily: 'var(--font-family-base)',
                fontWeight: 'var(--font-weight-semibold)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
              }}
            >
              <CheckCircle2 size={14} />
              Acknowledge &amp; take ownership
            </button>
          </div>
        </div>
      </div>

      {/* Filter bar */}
      <div
        style={{
          background: 'var(--color-white)',
          borderBottom: `var(--border-width-sm) solid var(--border-color-default)`,
          padding: 'var(--space-3) var(--space-8)',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-2)',
          overflowX: 'auto',
        }}
      >
        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontWeight: 'var(--font-weight-semibold)', whiteSpace: 'nowrap', marginRight: 'var(--space-2)', fontFamily: 'var(--font-family-base)' }}>
          Show:
        </span>
        {channels.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            style={{
              padding: '4px var(--space-3)',
              borderRadius: 'var(--radius-full)',
              border: `var(--border-width-sm) solid ${filter === key ? 'var(--color-nhs-blue)' : 'var(--border-color-default)'}`,
              background: filter === key ? 'var(--color-nhs-blue)' : 'transparent',
              color: filter === key ? 'var(--color-white)' : 'var(--color-grey-700)',
              fontSize: 'var(--font-size-sm)',
              fontFamily: 'var(--font-family-base)',
              fontWeight: filter === key ? 'var(--font-weight-semibold)' : 'var(--font-weight-regular)',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {label}
          </button>
        ))}

        {/* Legend */}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 'var(--space-4)', flexShrink: 0 }}>
          <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontFamily: 'var(--font-family-base)' }}>
            {filtered.length} contact{filtered.length !== 1 ? 's' : ''} shown
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontFamily: 'var(--font-family-base)' }}>
              <Bot size={11} /> AI-initiated
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontFamily: 'var(--font-family-base)' }}>
              <User size={11} /> Patient response
            </span>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div style={{ padding: 'var(--space-6) var(--space-8)', maxWidth: '860px' }}>
        {/* Timeline start marker */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            marginBottom: 'var(--space-5)',
            paddingLeft: '4px',
          }}
        >
          <div style={{ width: '36px', display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
            <div style={{ width: '10px', height: '10px', borderRadius: 'var(--radius-full)', background: 'var(--color-grey-300)' }} />
          </div>
          <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontFamily: 'var(--font-family-base)' }}>
            Pathway started — eye surgery referral accepted · Jul 2026
          </span>
        </div>

        {filtered.map((event) => (
          <EventCard key={event.id} event={event} correctedByMap={correctedByMap} />
        ))}

        {/* Timeline end */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', paddingLeft: '4px', marginTop: 'var(--space-2)' }}>
          <div style={{ width: '36px', display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
            <div style={{ width: '10px', height: '10px', borderRadius: 'var(--radius-full)', background: 'var(--color-amber)', border: '2px solid var(--color-amber)' }} />
          </div>
          <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-amber)', fontWeight: 'var(--font-weight-semibold)', fontFamily: 'var(--font-family-base)' }}>
            Escalation open — awaiting acknowledgement
          </span>
        </div>
      </div>
    </div>
  )
}

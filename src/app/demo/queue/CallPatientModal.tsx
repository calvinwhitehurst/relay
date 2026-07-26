/**
 * The designer's CallPatientModal, ported verbatim. A dependency of NurseQueue.
 */
'use client'

import { useState } from 'react'
import {
  X,
  Phone,
  PhoneOff,
  User,
  AlertTriangle,
  Pill,
  FileText,
  Image as ImageIcon,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Clock,
  Mic,
  MicOff,
  CheckCircle2,
  Info,
  ZoomIn,
} from 'lucide-react'

// ── Blurred photo placeholder ────────────────────────────────────────────────

function BlurredPhoto({
  label,
  description,
  timestamp,
  onZoom,
}: {
  label: string
  description: string
  timestamp: string
  onZoom: () => void
}) {
  const [zoomed, setZoomed] = useState(false)

  return (
    <div
      style={{
        border: `var(--border-width-sm) solid var(--border-color-default)`,
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        background: 'var(--color-grey-100)',
      }}
    >
      {/* Image area */}
      <div
        style={{
          position: 'relative',
          height: '120px',
          background: 'linear-gradient(135deg, #c8cdd1 0%, #a8b0b8 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          cursor: 'pointer',
        }}
        onClick={() => { setZoomed(true); onZoom() }}
      >
        {/* Simulated wound texture behind blur */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `radial-gradient(ellipse at 40% 50%, #c9a89a 0%, #b89088 40%, #a07870 100%)`,
            filter: zoomed ? 'blur(0px)' : 'blur(14px)',
            transform: 'scale(1.1)',
            transition: 'filter 0.3s ease',
          }}
        />
        {/* Lock overlay */}
        {!zoomed && (
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 'var(--space-1)',
              color: 'rgba(255,255,255,0.9)',
            }}
          >
            <ShieldAlert size={18} />
            <span style={{ fontSize: 'var(--font-size-xs)', fontFamily: 'var(--font-family-base)', fontWeight: 'var(--font-weight-semibold)' }}>
              Tap to reveal
            </span>
          </div>
        )}
        {zoomed && (
          <div
            style={{
              position: 'absolute',
              top: 'var(--space-2)',
              right: 'var(--space-2)',
              background: 'rgba(0,0,0,0.55)',
              borderRadius: 'var(--radius-full)',
              padding: '4px 8px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              zIndex: 3,
            }}
          >
            <ZoomIn size={11} color="white" />
            <span style={{ fontSize: '10px', color: 'white', fontFamily: 'var(--font-family-base)' }}>Clinical view</span>
          </div>
        )}
      </div>
      {/* Caption */}
      <div style={{ padding: 'var(--space-2) var(--space-3)' }}>
        <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)', fontFamily: 'var(--font-family-base)' }}>
          {label}
        </p>
        <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontFamily: 'var(--font-family-base)' }}>
          {description}
        </p>
        <p style={{ margin: '2px 0 0', fontSize: '10px', color: 'var(--color-grey-400)', fontFamily: 'var(--font-family-base)' }}>
          {timestamp}
        </p>
      </div>
    </div>
  )
}

// ── Record section ───────────────────────────────────────────────────────────

function RecordSection({
  title,
  icon,
  children,
  defaultOpen = true,
  alert = false,
}: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
  defaultOpen?: boolean
  alert?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div
      style={{
        border: alert
          ? `var(--border-width-sm) solid var(--color-red)`
          : `var(--border-width-sm) solid var(--border-color-default)`,
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        background: 'var(--color-white)',
      }}
    >
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 'var(--space-3) var(--space-4)',
          background: alert ? 'var(--color-red-light)' : 'var(--color-grey-50)',
          border: 'none',
          borderBottom: open ? `var(--border-width-sm) solid var(--border-color-default)` : 'none',
          cursor: 'pointer',
          fontFamily: 'var(--font-family-base)',
          gap: 'var(--space-2)',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', color: alert ? 'var(--color-red)' : 'var(--color-grey-700)' }}>
          {icon}
          <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)' }}>{title}</span>
        </span>
        {open ? <ChevronUp size={14} color="var(--color-grey-500)" /> : <ChevronDown size={14} color="var(--color-grey-500)" />}
      </button>
      {open && <div style={{ padding: 'var(--space-3) var(--space-4)' }}>{children}</div>}
    </div>
  )
}

function DataRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div style={{ display: 'flex', gap: 'var(--space-3)', padding: 'var(--space-1) 0' }}>
      <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', minWidth: '120px', flexShrink: 0, fontFamily: 'var(--font-family-base)' }}>
        {label}
      </span>
      <span style={{ fontSize: 'var(--font-size-xs)', color: highlight ? 'var(--color-red)' : 'var(--color-grey-900)', fontWeight: highlight ? 'var(--font-weight-semibold)' : 'var(--font-weight-regular)', fontFamily: 'var(--font-family-base)' }}>
        {value}
      </span>
    </div>
  )
}

// ── Call states ──────────────────────────────────────────────────────────────

type CallState = 'reviewing' | 'dialling' | 'connected' | 'ended'

// ── Main modal ───────────────────────────────────────────────────────────────

interface CallPatientModalProps {
  patientName: string
  onClose: () => void
}

export default function CallPatientModal({ patientName, onClose }: CallPatientModalProps) {
  const [callState, setCallState] = useState<CallState>('reviewing')
  const [muted, setMuted] = useState(false)
  const [photosUnlocked, setPhotosUnlocked] = useState(0)
  const [noteText, setNoteText] = useState('')

  const startCall = () => {
    setCallState('dialling')
    setTimeout(() => setCallState('connected'), 2200)
  }
  const endCall = () => setCallState('ended')

  return (
    /* Overlay */
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Patient record and call — ${patientName}`}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.55)',
        backdropFilter: 'blur(3px)',
        WebkitBackdropFilter: 'blur(3px)',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      {/* Panel */}
      <div
        style={{
          width: '100%',
          maxWidth: '640px',
          maxHeight: '92vh',
          background: 'var(--color-grey-50)',
          borderRadius: 'var(--radius-xl) var(--radius-xl) 0 0',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-xl)',
        }}
      >
        {/* ── Header ── */}
        <div
          style={{
            background: callState === 'connected'
              ? 'var(--color-green)'
              : callState === 'dialling'
              ? 'var(--color-nhs-blue)'
              : callState === 'ended'
              ? 'var(--color-grey-700)'
              : 'var(--color-nhs-dark-blue)',
            padding: 'var(--space-4) var(--space-5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-3)',
            flexShrink: 0,
            transition: 'background 0.4s ease',
          }}
        >
          <div>
            <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'rgba(255,255,255,0.65)', fontFamily: 'var(--font-family-base)' }}>
              {callState === 'reviewing' && 'Review before calling'}
              {callState === 'dialling' && 'Calling…'}
              {callState === 'connected' && 'Connected'}
              {callState === 'ended' && 'Call ended'}
            </p>
            <h2
              style={{
                margin: '2px 0 0',
                fontSize: 'var(--font-size-lg)',
                fontWeight: 'var(--font-weight-bold)',
                color: 'var(--color-white)',
                fontFamily: 'var(--font-family-base)',
                lineHeight: 'var(--line-height-tight)',
              }}
            >
              {patientName}
            </h2>
            {callState === 'connected' && (
              <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-xs)', color: 'rgba(255,255,255,0.75)', fontFamily: 'var(--font-family-base)' }}>
                +44 7700 900142 · Recorded for safety
              </p>
            )}
          </div>

          {/* Call controls in header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexShrink: 0 }}>
            {callState === 'reviewing' && (
              <button
                onClick={startCall}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-2)',
                  padding: 'var(--space-2) var(--space-4)',
                  borderRadius: 'var(--radius-full)',
                  border: 'none',
                  background: 'var(--color-green)',
                  color: 'var(--color-white)',
                  fontSize: 'var(--font-size-sm)',
                  fontFamily: 'var(--font-family-base)',
                  fontWeight: 'var(--font-weight-semibold)',
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(0,127,59,0.5)',
                }}
              >
                <Phone size={15} />
                Call patient
              </button>
            )}
            {callState === 'dialling' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <div
                  style={{
                    width: '10px', height: '10px',
                    borderRadius: 'var(--radius-full)',
                    background: 'rgba(255,255,255,0.6)',
                    animation: 'pulse 1s ease-in-out infinite',
                  }}
                />
                <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-white)', fontFamily: 'var(--font-family-base)' }}>
                  Connecting…
                </span>
                <button
                  onClick={endCall}
                  style={{ padding: 'var(--space-2)', borderRadius: 'var(--radius-full)', border: 'none', background: 'var(--color-red)', color: 'white', cursor: 'pointer', display: 'flex' }}
                >
                  <PhoneOff size={15} />
                </button>
              </div>
            )}
            {callState === 'connected' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <button
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? 'Unmute' : 'Mute'}
                  style={{
                    width: '36px', height: '36px',
                    borderRadius: 'var(--radius-full)',
                    border: 'none',
                    background: muted ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.2)',
                    color: muted ? 'var(--color-green)' : 'white',
                    cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  {muted ? <MicOff size={16} /> : <Mic size={16} />}
                </button>
                <button
                  onClick={endCall}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 'var(--space-2)',
                    padding: 'var(--space-2) var(--space-4)',
                    borderRadius: 'var(--radius-full)',
                    border: 'none',
                    background: 'var(--color-red)',
                    color: 'white',
                    fontSize: 'var(--font-size-sm)',
                    fontFamily: 'var(--font-family-base)',
                    fontWeight: 'var(--font-weight-semibold)',
                    cursor: 'pointer',
                  }}
                >
                  <PhoneOff size={15} />
                  End call
                </button>
              </div>
            )}
            {callState === 'ended' && (
              <span style={{ fontSize: 'var(--font-size-sm)', color: 'rgba(255,255,255,0.75)', fontFamily: 'var(--font-family-base)' }}>
                Duration: 4m 12s
              </span>
            )}
            <button
              onClick={onClose}
              aria-label="Close"
              style={{
                marginLeft: 'var(--space-1)',
                width: '32px', height: '32px',
                borderRadius: 'var(--radius-full)',
                border: 'none',
                background: 'rgba(255,255,255,0.15)',
                color: 'rgba(255,255,255,0.8)',
                cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* ── Escalation reason banner ── */}
        <div
          style={{
            background: 'var(--color-red-light)',
            borderBottom: `var(--border-width-sm) solid var(--color-red)`,
            padding: 'var(--space-2) var(--space-5)',
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            flexShrink: 0,
          }}
        >
          <AlertTriangle size={14} color="var(--color-red)" />
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-red)', fontWeight: 'var(--font-weight-semibold)', fontFamily: 'var(--font-family-base)' }}>
            Band 1 escalation:
          </span>
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-900)', fontFamily: 'var(--font-family-base)' }}>
            Wound warmth reported — AI check-in call flagged concern over 24 hours
          </span>
        </div>

        {/* ── Scrollable record body ── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 'var(--space-4) var(--space-5)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>

          {/* Patient identifier strip */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-4)',
              padding: 'var(--space-3) var(--space-4)',
              background: 'var(--color-white)',
              borderRadius: 'var(--radius-lg)',
              border: `var(--border-width-sm) solid var(--border-color-default)`,
              flexWrap: 'wrap',
            }}
          >
            <div
              style={{
                width: '44px', height: '44px',
                borderRadius: 'var(--radius-full)',
                background: 'var(--color-nhs-blue)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <User size={22} color="white" />
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontSize: 'var(--font-size-md)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-grey-900)', fontFamily: 'var(--font-family-base)' }}>
                Amara Okafor
              </p>
              <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontFamily: 'var(--font-family-base)' }}>
                DOB 14 Mar 1962 · Ref OKA-2026-7742 · Eye surgery — cataract (right)
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
              <CheckCircle2 size={13} color="var(--color-green)" />
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-green)', fontFamily: 'var(--font-family-base)', fontWeight: 'var(--font-weight-medium)' }}>
                NHS verified
              </span>
            </div>
          </div>

          {/* AI call summary — most important first */}
          <RecordSection
            title="AI call summary — 23 Jul 2026, 08:45"
            icon={<FileText size={14} />}
            defaultOpen
            alert
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              <div
                style={{
                  padding: 'var(--space-3)',
                  background: 'var(--color-white)',
                  border: `var(--border-width-lg) solid var(--color-nhs-blue)`,
                  borderLeft: `4px solid var(--color-nhs-blue)`,
                  borderRadius: 'var(--radius-md)',
                  fontStyle: 'italic',
                  fontSize: 'var(--font-size-sm)',
                  color: 'var(--color-grey-900)',
                  fontFamily: 'var(--font-family-base)',
                  lineHeight: 'var(--line-height-relaxed)',
                }}
              >
                "Yeah it's a bit warm, like, around the edge. Started yesterday I think. It's not like terrible pain but it's definitely warm when I touch it."
              </div>
              <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontFamily: 'var(--font-family-base)' }}>
                Patient's verbatim response to wound check question
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', marginTop: 'var(--space-2)' }}>
                {[
                  { label: 'Symptom reported', value: 'Warmth around wound site' },
                  { label: 'Duration', value: 'Since yesterday (approx)' },
                  { label: 'Pain level', value: 'Not severe — noticeable warmth' },
                  { label: 'Trigger rule', value: 'Post-surgical wound · Rule 14 · Warmth >24h → Band 1' },
                ].map((r) => <DataRow key={r.label} label={r.label} value={r.value} />)}
              </div>
            </div>
          </RecordSection>

          {/* Patient-submitted photos */}
          <RecordSection
            title="Patient-submitted photos (3)"
            icon={<ImageIcon size={14} />}
            defaultOpen
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-2)',
                  padding: 'var(--space-2) var(--space-3)',
                  background: 'var(--color-grey-50)',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: 'var(--space-1)',
                }}
              >
                <ShieldAlert size={13} color="var(--color-grey-500)" />
                <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-700)', fontFamily: 'var(--font-family-base)' }}>
                  Photos are blurred by default. Tap each to reveal for clinical review. This session is recorded and audited.
                </p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-2)' }}>
                <BlurredPhoto
                  label="Wound site"
                  description="Right leg, post-op day 4"
                  timestamp="22 Jul · 18:43"
                  onZoom={() => setPhotosUnlocked((n) => n + 1)}
                />
                <BlurredPhoto
                  label="Surrounding tissue"
                  description="Redness extending ~2cm"
                  timestamp="23 Jul · 07:15"
                  onZoom={() => setPhotosUnlocked((n) => n + 1)}
                />
                <BlurredPhoto
                  label="Full lower leg"
                  description="Comparison — day 3"
                  timestamp="22 Jul · 09:02"
                  onZoom={() => setPhotosUnlocked((n) => n + 1)}
                />
              </div>
              {photosUnlocked > 0 && (
                <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-amber)', fontFamily: 'var(--font-family-base)', display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                  <Info size={11} />
                  {photosUnlocked} photo{photosUnlocked > 1 ? 's' : ''} revealed — recorded in audit log
                </p>
              )}
            </div>
          </RecordSection>

          {/* Clinical record */}
          <RecordSection
            title="Clinical record — synthesised"
            icon={<FileText size={14} />}
            defaultOpen={false}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              <div
                style={{
                  display: 'flex',
                  gap: 'var(--space-2)',
                  padding: 'var(--space-2) var(--space-3)',
                  background: 'var(--color-amber-light)',
                  borderRadius: 'var(--radius-md)',
                  alignItems: 'flex-start',
                }}
              >
                <Info size={13} color="var(--color-amber)" style={{ marginTop: '1px', flexShrink: 0 }} />
                <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-900)', fontFamily: 'var(--font-family-base)', lineHeight: 'var(--line-height-snug)' }}>
                  This is a synthesised summary assembled by Relay from the patient's EPR. Not a substitute for the full clinical record.
                </p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', marginTop: 'var(--space-1)' }}>
                <DataRow label="Procedure" value="Right cataract extraction — phacoemulsification" />
                <DataRow label="Operation date" value="19 Jul 2026" />
                <DataRow label="Surgeon" value="Mr. Kolade Adeyemi" />
                <DataRow label="Ward" value="7B · Day Surgery" />
                <DataRow label="Discharge date" value="19 Jul 2026 (day case)" />
                <DataRow label="Follow-up due" value="26 Jul 2026 (tomorrow)" />
              </div>
            </div>
          </RecordSection>

          {/* Medications & allergies */}
          <RecordSection
            title="Medications &amp; allergies"
            icon={<Pill size={14} />}
            defaultOpen={false}
            alert
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <div>
                <p style={{ margin: '0 0 var(--space-1)', fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-700)', fontFamily: 'var(--font-family-base)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Current medications
                </p>
                {[
                  'Chloramphenicol 0.5% eye drops — 4× daily × 7 days',
                  'Dexamethasone 0.1% eye drops — taper per protocol',
                  'Metformin 500mg — pre-existing, continued',
                ].map((m) => (
                  <p key={m} style={{ margin: '3px 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-900)', fontFamily: 'var(--font-family-base)' }}>
                    · {m}
                  </p>
                ))}
              </div>
              <div
                style={{
                  padding: 'var(--space-2) var(--space-3)',
                  background: 'var(--color-red-light)',
                  border: `var(--border-width-sm) solid var(--color-red)`,
                  borderRadius: 'var(--radius-md)',
                }}
              >
                <p style={{ margin: '0 0 2px', fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-red)', fontFamily: 'var(--font-family-base)' }}>
                  ⚠ Allergy recorded
                </p>
                <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-900)', fontFamily: 'var(--font-family-base)' }}>
                  Penicillin — rash. Recorded 2019. Verified by GP.
                </p>
              </div>
            </div>
          </RecordSection>

          {/* Communication needs */}
          <RecordSection
            title="Communication needs"
            icon={<User size={14} />}
            defaultOpen={false}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
              <DataRow label="Language" value="English (confirmed)" />
              <DataRow label="Format" value="Plain language" />
              <DataRow label="Channel preference" value="SMS first, then phone call" />
              <DataRow label="Postal need" value="Large print for any letters" />
              <DataRow label="Record version" value="v3 · Confirmed 2 Jun 2026" />
            </div>
          </RecordSection>

          {/* Call notes */}
          <div
            style={{
              background: 'var(--color-white)',
              border: `var(--border-width-sm) solid var(--border-color-default)`,
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
            }}
          >
            <div style={{ padding: 'var(--space-3) var(--space-4)', background: 'var(--color-grey-50)', borderBottom: `var(--border-width-sm) solid var(--border-color-default)` }}>
              <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-700)', fontFamily: 'var(--font-family-base)' }}>
                Call notes
              </span>
            </div>
            <div style={{ padding: 'var(--space-3) var(--space-4)' }}>
              <textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add notes during or after the call…"
                rows={3}
                style={{
                  width: '100%',
                  padding: 'var(--space-3)',
                  border: `var(--border-width-sm) solid var(--border-color-default)`,
                  borderRadius: 'var(--radius-md)',
                  fontSize: 'var(--font-size-sm)',
                  fontFamily: 'var(--font-family-base)',
                  lineHeight: 'var(--line-height-normal)',
                  resize: 'vertical',
                  color: 'var(--color-grey-900)',
                  background: 'var(--color-white)',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'var(--space-2)' }}>
                <button
                  disabled={!noteText.trim()}
                  style={{
                    padding: 'var(--space-2) var(--space-4)',
                    borderRadius: 'var(--radius-md)',
                    border: 'none',
                    background: noteText.trim() ? 'var(--color-nhs-blue)' : 'var(--color-grey-200)',
                    color: noteText.trim() ? 'var(--color-white)' : 'var(--color-grey-500)',
                    fontSize: 'var(--font-size-sm)',
                    fontFamily: 'var(--font-family-base)',
                    fontWeight: 'var(--font-weight-semibold)',
                    cursor: noteText.trim() ? 'pointer' : 'not-allowed',
                  }}
                >
                  Save to record
                </button>
              </div>
            </div>
          </div>

          {/* Call ended — outcome logging */}
          {callState === 'ended' && (
            <div
              style={{
                background: 'var(--color-green-light)',
                border: `var(--border-width-md) solid var(--color-green)`,
                borderRadius: 'var(--radius-lg)',
                padding: 'var(--space-4)',
              }}
            >
              <p style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-green)', fontFamily: 'var(--font-family-base)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <CheckCircle2 size={15} />
                Call ended — log the outcome
              </p>
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                {['Referred to GP', 'Booked urgent review', 'Reassured — monitoring', 'Escalated to on-call'].map((o) => (
                  <button
                    key={o}
                    style={{
                      padding: 'var(--space-2) var(--space-3)',
                      borderRadius: 'var(--radius-md)',
                      border: `var(--border-width-sm) solid var(--color-green)`,
                      background: 'var(--color-white)',
                      color: 'var(--color-green)',
                      fontSize: 'var(--font-size-sm)',
                      fontFamily: 'var(--font-family-base)',
                      fontWeight: 'var(--font-weight-medium)',
                      cursor: 'pointer',
                    }}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bottom spacer */}
          <div style={{ height: 'var(--space-4)' }} />
        </div>

        {/* ── Bottom call-to-action (pre-call only) ── */}
        {callState === 'reviewing' && (
          <div
            style={{
              background: 'var(--color-white)',
              borderTop: `var(--border-width-sm) solid var(--border-color-default)`,
              padding: 'var(--space-4) var(--space-5)',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-3)',
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flex: 1 }}>
              <Clock size={14} color="var(--color-grey-500)" />
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontFamily: 'var(--font-family-base)' }}>
                Band 1 target: respond within 15 min · Waiting 22m — overdue
              </span>
            </div>
            <button
              onClick={startCall}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                padding: 'var(--space-3) var(--space-6)',
                borderRadius: 'var(--radius-full)',
                border: 'none',
                background: 'var(--color-green)',
                color: 'var(--color-white)',
                fontSize: 'var(--font-size-base)',
                fontFamily: 'var(--font-family-base)',
                fontWeight: 'var(--font-weight-bold)',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(0,127,59,0.4)',
                flexShrink: 0,
              }}
            >
              <Phone size={18} />
              Call Amara Okafor
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

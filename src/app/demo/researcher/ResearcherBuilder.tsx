/**
 * The designer's ResearcherBuilder, ported verbatim from `Figma Build V2`.
 *
 * Unchanged. Its content is placeholder rather than live — see the banner the
 * route renders above it.
 */
'use client'

import { useState } from 'react'
import {
  Lock,
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  FileText,
  Headphones,
  Languages,
  Users,
  ChevronDown,
  ChevronUp,
  Info,
  XCircle,
  MinusCircle,
  Clock,
  Globe,
} from 'lucide-react'

// ── Cohort counts (live, from PDF) ───────────────────────────────────────────

const COHORT_COUNTS = [
  { n: 746, label: 'On post-operative wound care pathway', sublabel: null },
  { n: 746, label: 'Meet clinical and capability criteria', sublabel: null },
  { n: 570, label: 'Consented to research contact', sublabel: '176 removed — care contact only' },
  { n: 493, label: 'Can be sent an approved rendition', sublabel: '77 eligible and consented but unserved' },
]

// ── Inclusion criteria ───────────────────────────────────────────────────────

type CriterionState = 'active' | 'not-applied'

interface Criterion {
  id: string
  label: string
  type: 'clinical' | 'capability'
  state: CriterionState
  impact: string
  warning?: string
  dangerous?: boolean
}

const CRITERIA_DATA: Criterion[] = [
  {
    id: 'age',
    label: 'Aged 18 and over',
    type: 'clinical',
    state: 'active',
    impact: '31 patients aged 16–17 currently included',
    warning: 'Instrument validated for adults. 16–17 cohort retained pending ethics confirmation.',
  },
  {
    id: 'consent',
    label: 'Consented to research contact',
    type: 'clinical',
    state: 'active',
    impact: 'Removes 176 patients (consented to care contact only)',
  },
  {
    id: 'english',
    label: '"Able to complete the instrument in English"',
    type: 'capability',
    state: 'not-applied',
    impact: '175 patients would be removed if applied',
    warning: 'Most common and damaging exclusion criterion in published trials. Not applied — multilingual renditions used instead.',
    dangerous: true,
  },
  {
    id: 'channel',
    label: '"Reachable by SMS or email"',
    type: 'capability',
    state: 'not-applied',
    impact: '43 patients need braille, audio, or interpreter',
    warning: 'Not applied — alternative channels used to reach these patients.',
    dangerous: true,
  },
]

// ── Renditions required ──────────────────────────────────────────────────────

type RenditionStatus = 'ready' | 'blocked' | 'partial' | 'suppressed' | 'note'

interface RenditionRow {
  lang: string
  patients: number | null
  status: RenditionStatus
  detail: string
}

const RENDITIONS: RenditionRow[] = [
  { lang: 'English', patients: 429, status: 'ready', detail: 'All formats approved — standard, easy read, large print, audio, braille' },
  { lang: 'Bengali', patients: 71, status: 'blocked', detail: 'Easy read: no approved translation of validated instrument' },
  { lang: 'Urdu', patients: 30, status: 'blocked', detail: 'Easy read: no approved translation of validated instrument' },
  { lang: 'Polish', patients: 14, status: 'ready', detail: 'Standard approved' },
  { lang: 'Romanian', patients: 11, status: 'blocked', detail: 'No approved translation of validated instrument' },
  { lang: 'British Sign Language', patients: 19, status: 'partial', detail: 'Interpreter routing needed — 3 registered, booking not raised' },
  { lang: 'Language not recorded', patients: 142, status: 'note', detail: 'Default English — no communication need recorded (not blocking)' },
  { lang: 'Somali', patients: null, status: 'suppressed', detail: 'Fewer than 5 patients — suppressed' },
  { lang: '11 further languages', patients: 26, status: 'blocked', detail: 'No approved translations — 37 patients affected across all' },
]

// ── Pre-launch gate ───────────────────────────────────────────────────────────

const GATE_BLOCKERS = [
  {
    id: 'b1',
    label: 'Bengali + Urdu easy read',
    detail: 'No approved translation of the validated instrument for 101 patients',
    patients: 101,
  },
  {
    id: 'b2',
    label: 'Romanian + 11 further languages',
    detail: 'No approved translations — 37 patients affected',
    patients: 37,
  },
  {
    id: 'b3',
    label: 'British Sign Language — interpreter booking',
    detail: '19 patients need interpreter routing. 3 interpreters registered but no booking raised.',
    patients: 19,
  },
  {
    id: 'b4',
    label: 'English easy read',
    detail: 'Awaiting human approval — cannot be sent in draft status',
    patients: null,
  },
]

// ── AHPEQS questions (3 shown, 12 in instrument) ─────────────────────────────

const QUESTIONS = [
  {
    id: 'q1',
    label: 'Q1',
    text: 'In the last 24 hours, how would you rate your pain or discomfort at the wound site?',
    locked: true,
    senseFlag: false,
    renditionsReady: true,
  },
  {
    id: 'q2',
    label: 'Q2',
    text: 'Have you noticed any redness, swelling, or warmth around the wound in the last 24 hours?',
    locked: true,
    senseFlag: true,
    senseFlagNote: 'Requires sight — substitute recorded for low vision and blind patients.',
    renditionsReady: true,
  },
  {
    id: 'q3',
    label: 'Q3',
    text: 'Has there been any discharge or leakage from the wound?',
    locked: false,
    senseFlag: false,
    renditionsReady: false,
  },
]

// ── Small helpers ─────────────────────────────────────────────────────────────

function RenditionBadge({ status }: { status: RenditionStatus }) {
  const map: Record<RenditionStatus, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
    ready: { label: 'Ready', color: 'var(--color-green)', bg: 'var(--color-green-light)', icon: <CheckCircle2 size={11} /> },
    blocked: { label: 'Blocked', color: 'var(--color-red)', bg: 'var(--color-red-light)', icon: <XCircle size={11} /> },
    partial: { label: 'Action needed', color: 'var(--color-amber)', bg: 'var(--color-amber-light)', icon: <AlertTriangle size={11} /> },
    suppressed: { label: 'Suppressed', color: 'var(--color-grey-500)', bg: 'var(--color-grey-100)', icon: <MinusCircle size={11} /> },
    note: { label: 'Note', color: 'var(--color-nhs-blue)', bg: '#e8f0fa', icon: <Info size={11} /> },
  }
  const { label, color, bg, icon } = map[status]
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '3px',
        padding: '2px 8px',
        borderRadius: 'var(--radius-full)',
        background: bg,
        color,
        fontSize: 'var(--font-size-xs)',
        fontWeight: 'var(--font-weight-semibold)',
        fontFamily: 'var(--font-family-base)',
        whiteSpace: 'nowrap',
      }}
    >
      {icon}
      {label}
    </span>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

type ActiveSection = 'cohort' | 'criteria' | 'renditions' | 'instrument'

export default function ResearcherBuilder() {
  const [activeQ, setActiveQ] = useState('q1')
  const [previewOpen, setPreviewOpen] = useState(true)
  const [activeSection, setActiveSection] = useState<ActiveSection>('cohort')
  const [criteriaOpen, setCriteriaOpen] = useState(true)
  const [exclusionOpen, setExclusionOpen] = useState(false)

  const hasBlockers = GATE_BLOCKERS.length > 0

  return (
    <div
      style={{
        fontFamily: 'var(--font-family-base)',
        background: 'var(--color-grey-50)',
        minHeight: '100%',
        paddingBottom: 'var(--space-12)',
      }}
    >
      {/* ── Coming soon banner ── */}
      <div
        style={{
          background: 'var(--color-purple)',
          padding: 'var(--space-2) var(--space-6)',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-2)',
        }}
      >
        <FlaskConical size={14} color="rgba(255,255,255,0.7)" />
        <span style={{ fontSize: 'var(--font-size-xs)', color: 'rgba(255,255,255,0.85)', fontFamily: 'var(--font-family-base)' }}>
          Coming soon — in development. This screen is a design concept, not a live feature.
        </span>
      </div>

      {/* ── Page header ── */}
      <div
        style={{
          background: 'var(--color-white)',
          borderBottom: `var(--border-width-sm) solid var(--border-color-default)`,
          padding: 'var(--space-5) var(--space-8)',
        }}
      >
        <p style={{ margin: '0 0 var(--space-1)', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)' }}>
          Relay · Researcher workspace · Cohort builder
        </p>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
          <div>
            <h1
              style={{
                margin: '0 0 var(--space-1)',
                fontSize: 'var(--font-size-xl)',
                fontWeight: 'var(--font-weight-bold)',
                color: 'var(--color-grey-900)',
                lineHeight: 'var(--line-height-tight)',
              }}
            >
              Instrument AHPEQS-PW · Draft
            </h1>
            <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-500)' }}>
              AHPEQS · 12 questions · ahpeqs v1.0 · post-op wound v3.2 · Source: Australian Commission on Safety and Quality in Health Care
            </p>
          </div>
          <button
            disabled={hasBlockers}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              padding: 'var(--space-2) var(--space-4)',
              borderRadius: 'var(--radius-md)',
              border: `var(--border-width-md) solid ${hasBlockers ? 'var(--color-grey-300)' : 'var(--color-green)'}`,
              background: hasBlockers ? 'var(--color-grey-100)' : 'var(--color-green)',
              color: hasBlockers ? 'var(--color-grey-500)' : 'var(--color-white)',
              fontSize: 'var(--font-size-sm)',
              fontFamily: 'var(--font-family-base)',
              fontWeight: 'var(--font-weight-semibold)',
              cursor: hasBlockers ? 'not-allowed' : 'pointer',
            }}
          >
            {hasBlockers ? <XCircle size={14} /> : <CheckCircle2 size={14} />}
            {hasBlockers ? `Launch disabled — ${GATE_BLOCKERS.length} blockers` : 'Launch instrument'}
          </button>
        </div>
      </div>

      {/* ── Section nav ── */}
      <div
        style={{
          background: 'var(--color-white)',
          borderBottom: `var(--border-width-sm) solid var(--border-color-default)`,
          padding: '0 var(--space-8)',
          display: 'flex',
          gap: 0,
          overflowX: 'auto',
        }}
      >
        {(
          [
            { id: 'cohort' as ActiveSection, label: 'Cohort counts', icon: <Users size={14} /> },
            { id: 'criteria' as ActiveSection, label: 'Inclusion criteria', icon: <CheckCircle2 size={14} /> },
            { id: 'renditions' as ActiveSection, label: 'Renditions required', icon: <Globe size={14} /> },
            { id: 'instrument' as ActiveSection, label: 'Instrument editor', icon: <FileText size={14} /> },
          ]
        ).map((s) => (
          <button
            key={s.id}
            onClick={() => setActiveSection(s.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
              padding: 'var(--space-3) var(--space-4)',
              border: 'none',
              borderBottom: activeSection === s.id ? `3px solid var(--color-purple)` : '3px solid transparent',
              background: 'transparent',
              color: activeSection === s.id ? 'var(--color-purple)' : 'var(--color-grey-500)',
              fontFamily: 'var(--font-family-base)',
              fontSize: 'var(--font-size-sm)',
              fontWeight: activeSection === s.id ? 'var(--font-weight-semibold)' : 'var(--font-weight-regular)',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              marginBottom: '-1px',
            }}
          >
            {s.icon}
            {s.label}
          </button>
        ))}
      </div>

      <div style={{ padding: 'var(--space-6) var(--space-8)', maxWidth: '1050px', display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>

        {/* ══════════════════════════ COHORT COUNTS ══════════════════════════ */}
        {activeSection === 'cohort' && (
          <>
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 'var(--space-3)',
                padding: 'var(--space-3) var(--space-4)',
                background: 'var(--color-white)',
                border: `var(--border-width-sm) solid var(--border-color-default)`,
                borderLeft: `4px solid var(--color-purple)`,
                borderRadius: 'var(--radius-lg)',
              }}
            >
              <Info size={16} color="var(--color-purple)" style={{ marginTop: '1px', flexShrink: 0 }} />
              <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-700)', lineHeight: 'var(--line-height-relaxed)' }}>
                Counts recompute live as criteria change. Count 4 is smaller than Count 3 because some consented patients cannot yet be reached — renditions for their language or format are still blocked.
              </p>
            </div>

            <div
              style={{
                background: 'var(--color-white)',
                border: `var(--border-width-sm) solid var(--border-color-default)`,
                borderRadius: 'var(--radius-xl)',
                padding: 'var(--space-6)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                {COHORT_COUNTS.map((c, i) => (
                  <div key={i}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-5)',
                        padding: 'var(--space-4) var(--space-5)',
                        background: i === COHORT_COUNTS.length - 1 ? 'var(--color-purple-light)' : 'var(--color-grey-50)',
                        border: `var(--border-width-sm) solid ${i === COHORT_COUNTS.length - 1 ? 'var(--color-purple)' : 'var(--border-color-default)'}`,
                        borderRadius: i === 0 ? 'var(--radius-lg) var(--radius-lg) 0 0' : i === COHORT_COUNTS.length - 1 ? '0 0 var(--radius-lg) var(--radius-lg)' : '0',
                        marginTop: i > 0 ? '-1px' : 0,
                      }}
                    >
                      <div
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: 'var(--radius-full)',
                          background: i === COHORT_COUNTS.length - 1 ? 'var(--color-purple)' : 'var(--color-nhs-dark-blue)',
                          color: 'white',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 'var(--font-size-xs)',
                          fontWeight: 'var(--font-weight-bold)',
                          flexShrink: 0,
                        }}
                      >
                        {i + 1}
                      </div>
                      <div style={{ flex: 1 }}>
                        <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-900)', fontWeight: 'var(--font-weight-medium)' }}>
                          {c.label}
                        </span>
                        {c.sublabel && (
                          <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-xs)', color: i === COHORT_COUNTS.length - 1 && c.sublabel.includes('unserved') ? 'var(--color-red)' : 'var(--color-grey-500)' }}>
                            {c.sublabel}
                          </p>
                        )}
                      </div>
                      <span
                        style={{
                          fontSize: 'var(--font-size-2xl)',
                          fontWeight: 'var(--font-weight-bold)',
                          color: i === COHORT_COUNTS.length - 1 ? 'var(--color-purple)' : 'var(--color-grey-900)',
                          minWidth: '60px',
                          textAlign: 'right',
                        }}
                      >
                        {c.n}
                      </span>
                    </div>
                    {i < COHORT_COUNTS.length - 1 && (
                      <div style={{ display: 'flex', justifyContent: 'flex-start', paddingLeft: 'var(--space-8)', height: '20px', alignItems: 'center', position: 'relative', zIndex: 1 }}>
                        <ChevronDown size={16} color="var(--color-grey-400)" />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* 77-patient gap callout */}
              <div
                style={{
                  marginTop: 'var(--space-4)',
                  padding: 'var(--space-3) var(--space-4)',
                  background: 'var(--color-red-light)',
                  border: `var(--border-width-sm) solid var(--color-red)`,
                  borderRadius: 'var(--radius-lg)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-3)',
                }}
              >
                <AlertTriangle size={16} color="var(--color-red)" style={{ flexShrink: 0 }} />
                <div>
                  <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-red)' }}>
                    77 patients are eligible and consented but cannot be reached
                  </p>
                  <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-700)' }}>
                    Renditions for their language or format are blocked. Resolve blockers in the Renditions tab to include them.
                  </p>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ══════════════════════════ INCLUSION CRITERIA ══════════════════════════ */}
        {activeSection === 'criteria' && (
          <>
            {/* Clinical criteria */}
            <div>
              <button
                onClick={() => setCriteriaOpen((o) => !o)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 'var(--space-3) var(--space-4)',
                  background: 'var(--color-nhs-dark-blue)',
                  border: 'none',
                  borderRadius: criteriaOpen ? 'var(--radius-lg) var(--radius-lg) 0 0' : 'var(--radius-lg)',
                  cursor: 'pointer',
                  color: 'white',
                  fontFamily: 'var(--font-family-base)',
                }}
              >
                <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)' }}>Clinical and administrative criteria</span>
                {criteriaOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
              {criteriaOpen && (
                <div
                  style={{
                    border: `var(--border-width-sm) solid var(--border-color-default)`,
                    borderTop: 'none',
                    borderRadius: '0 0 var(--radius-lg) var(--radius-lg)',
                    overflow: 'hidden',
                  }}
                >
                  {CRITERIA_DATA.filter((c) => c.type === 'clinical').map((c, i) => (
                    <div
                      key={c.id}
                      style={{
                        padding: 'var(--space-4) var(--space-5)',
                        borderTop: i > 0 ? `var(--border-width-sm) solid var(--border-color-default)` : 'none',
                        background: 'var(--color-white)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-1)' }}>
                            <CheckCircle2 size={14} color="var(--color-green)" />
                            <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)' }}>{c.label}</span>
                            <span style={{ fontSize: 'var(--font-size-xs)', padding: '1px 6px', borderRadius: 'var(--radius-full)', background: 'var(--color-green-light)', color: 'var(--color-green)', fontWeight: 'var(--font-weight-semibold)' }}>
                              Active
                            </span>
                          </div>
                          <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)' }}>{c.impact}</p>
                          {c.warning && (
                            <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-amber)', fontStyle: 'italic' }}>{c.warning}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Capability criteria — with warning */}
            <div>
              <div
                style={{
                  padding: 'var(--space-3) var(--space-4)',
                  background: 'var(--color-red)',
                  borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-2)',
                }}
              >
                <AlertTriangle size={14} color="white" />
                <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'white', fontFamily: 'var(--font-family-base)' }}>
                  Capability criteria — high-risk exclusions
                </span>
              </div>
              <div
                style={{
                  border: `var(--border-width-md) solid var(--color-red)`,
                  borderTop: 'none',
                  borderRadius: '0 0 var(--radius-lg) var(--radius-lg)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    padding: 'var(--space-3) var(--space-5)',
                    background: 'var(--color-red-light)',
                    borderBottom: `var(--border-width-sm) solid var(--color-red)`,
                  }}
                >
                  <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-red)', lineHeight: 'var(--line-height-relaxed)', fontWeight: 'var(--font-weight-medium)' }}>
                    These are the most common and damaging exclusion criteria in published trials. They systematically exclude patients with access needs — the very group this instrument is designed to reach. Neither is applied here.
                  </p>
                </div>
                {CRITERIA_DATA.filter((c) => c.type === 'capability').map((c, i) => (
                  <div
                    key={c.id}
                    style={{
                      padding: 'var(--space-4) var(--space-5)',
                      borderTop: i > 0 ? `var(--border-width-sm) solid var(--border-color-default)` : 'none',
                      background: 'var(--color-white)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-4)', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-1)', flexWrap: 'wrap' }}>
                          <XCircle size={14} color="var(--color-grey-400)" />
                          <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-700)', fontStyle: 'italic' }}>{c.label}</span>
                          <span style={{ fontSize: 'var(--font-size-xs)', padding: '1px 6px', borderRadius: 'var(--radius-full)', background: 'var(--color-grey-100)', color: 'var(--color-grey-600)', fontWeight: 'var(--font-weight-semibold)' }}>
                            Not applied
                          </span>
                        </div>
                        <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-700)' }}>
                          Would remove: <strong>{c.impact}</strong>
                        </p>
                        {c.warning && (
                          <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-green)', fontStyle: 'italic' }}>
                            ✓ {c.warning}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Exclusion ledger */}
            <div>
              <button
                onClick={() => setExclusionOpen((o) => !o)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 'var(--space-3) var(--space-5)',
                  background: 'var(--color-white)',
                  border: `var(--border-width-sm) solid var(--border-color-default)`,
                  borderRadius: exclusionOpen ? 'var(--radius-lg) var(--radius-lg) 0 0' : 'var(--radius-lg)',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-family-base)',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-700)' }}>
                  Exclusion ledger — every patient removed, tracked
                </span>
                {exclusionOpen ? <ChevronUp size={16} color="var(--color-grey-500)" /> : <ChevronDown size={16} color="var(--color-grey-500)" />}
              </button>
              {exclusionOpen && (
                <div
                  style={{
                    border: `var(--border-width-sm) solid var(--border-color-default)`,
                    borderTop: 'none',
                    borderRadius: '0 0 var(--radius-lg) var(--radius-lg)',
                    overflow: 'hidden',
                    background: 'var(--color-white)',
                  }}
                >
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '2fr 100px 1fr',
                      padding: 'var(--space-2) var(--space-5)',
                      background: 'var(--color-grey-50)',
                      borderBottom: `var(--border-width-sm) solid var(--border-color-default)`,
                      gap: 'var(--space-4)',
                    }}
                  >
                    {['Criterion', 'Patients removed', 'Rationale'].map((h) => (
                      <span key={h} style={{ fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        {h}
                      </span>
                    ))}
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '2fr 100px 1fr',
                      padding: 'var(--space-3) var(--space-5)',
                      gap: 'var(--space-4)',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-900)' }}>Research contact consent</span>
                    <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-red)' }}>176</span>
                    <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-700)' }}>Consented to care contact only — not research</span>
                  </div>
                  <div
                    style={{
                      padding: 'var(--space-2) var(--space-5)',
                      borderTop: `var(--border-width-sm) solid var(--border-color-default)`,
                      background: 'var(--color-grey-50)',
                    }}
                  >
                    <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontStyle: 'italic' }}>
                      Capability criteria not applied — no patients removed on those grounds
                    </span>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* ══════════════════════════ RENDITIONS ══════════════════════════ */}
        {activeSection === 'renditions' && (
          <>
            {/* Pre-launch gate */}
            <div
              style={{
                background: 'var(--color-red-light)',
                border: `var(--border-width-md) solid var(--color-red)`,
                borderRadius: 'var(--radius-xl)',
                overflow: 'hidden',
              }}
            >
              <div style={{ padding: 'var(--space-4) var(--space-5)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)', borderBottom: `var(--border-width-sm) solid var(--color-red)` }}>
                <XCircle size={16} color="var(--color-red)" />
                <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-red)' }}>
                  Pre-launch gate — {GATE_BLOCKERS.length} blockers must be resolved before launch
                </span>
              </div>
              <div style={{ padding: 'var(--space-3) var(--space-5)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                {GATE_BLOCKERS.map((b, i) => (
                  <div
                    key={b.id}
                    style={{
                      padding: 'var(--space-3) var(--space-4)',
                      background: 'var(--color-white)',
                      borderRadius: 'var(--radius-lg)',
                      border: `var(--border-width-sm) solid var(--color-red)`,
                      display: 'flex',
                      gap: 'var(--space-3)',
                      alignItems: 'flex-start',
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '20px',
                        height: '20px',
                        borderRadius: 'var(--radius-full)',
                        background: 'var(--color-red)',
                        color: 'white',
                        fontSize: 'var(--font-size-xs)',
                        fontWeight: 'var(--font-weight-bold)',
                        flexShrink: 0,
                        marginTop: '1px',
                      }}
                    >
                      {i + 1}
                    </span>
                    <div style={{ flex: 1 }}>
                      <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)' }}>{b.label}</p>
                      <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-700)' }}>{b.detail}</p>
                    </div>
                    {b.patients && (
                      <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-red)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                        {b.patients} patients
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Renditions table */}
            <div>
              <h2 style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--font-size-md)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)' }}>
                Renditions required by current cohort
              </h2>
              <div
                style={{
                  background: 'var(--color-white)',
                  border: `var(--border-width-sm) solid var(--border-color-default)`,
                  borderRadius: 'var(--radius-xl)',
                  overflow: 'hidden',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '160px 80px 100px 1fr',
                    padding: 'var(--space-2) var(--space-5)',
                    background: 'var(--color-grey-50)',
                    borderBottom: `var(--border-width-sm) solid var(--border-color-default)`,
                    gap: 'var(--space-4)',
                  }}
                >
                  {['Language', 'Patients', 'Status', 'Detail'].map((h) => (
                    <span key={h} style={{ fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      {h}
                    </span>
                  ))}
                </div>
                {RENDITIONS.map((row, i) => (
                  <div
                    key={row.lang}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '160px 80px 100px 1fr',
                      padding: 'var(--space-3) var(--space-5)',
                      borderTop: i > 0 ? `var(--border-width-sm) solid var(--border-color-default)` : 'none',
                      background: row.status === 'blocked' ? 'var(--color-red-light)' : row.status === 'partial' ? 'var(--color-amber-light)' : 'var(--color-white)',
                      gap: 'var(--space-4)',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-900)', fontWeight: 'var(--font-weight-medium)' }}>{row.lang}</span>
                    <span style={{ fontSize: 'var(--font-size-sm)', color: row.patients === null ? 'var(--color-grey-400)' : 'var(--color-grey-900)', fontStyle: row.patients === null ? 'italic' : 'normal' }}>
                      {row.patients === null ? '< 5' : row.patients}
                    </span>
                    <RenditionBadge status={row.status} />
                    <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-700)', lineHeight: 'var(--line-height-snug)' }}>{row.detail}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Note about licensing */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 'var(--space-3)',
                padding: 'var(--space-3) var(--space-4)',
                background: 'var(--color-amber-light)',
                border: `var(--border-width-sm) solid var(--color-amber)`,
                borderRadius: 'var(--radius-lg)',
              }}
            >
              <Info size={15} color="var(--color-amber)" style={{ marginTop: '1px', flexShrink: 0 }} />
              <div>
                <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)' }}>
                  Two things this screen does not resolve
                </p>
                <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-700)', lineHeight: 'var(--line-height-relaxed)' }}>
                  1. Licensing is not modelled — many validated instruments require permission to reproduce or translate. AHPEQS licensing not confirmed.<br />
                  2. The pre-launch gate may be resented by researchers under deadline pressure. Escalation path not yet defined.
                </p>
              </div>
            </div>
          </>
        )}

        {/* ══════════════════════════ INSTRUMENT EDITOR ══════════════════════════ */}
        {activeSection === 'instrument' && (
          <>
            {/* Instrument metadata */}
            <div
              style={{
                padding: 'var(--space-4) var(--space-5)',
                background: 'var(--color-white)',
                border: `var(--border-width-sm) solid var(--border-color-default)`,
                borderLeft: `4px solid var(--color-purple)`,
                borderRadius: 'var(--radius-lg)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: '0 0 var(--space-1)', fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)' }}>
                    AHPEQS · 12 questions · ahpeqs v1.0 · post-op wound v3.2
                  </p>
                  <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)' }}>
                    Source: Australian Commission on Safety and Quality in Health Care · License: Not recorded
                  </p>
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-1)',
                    padding: '3px var(--space-3)',
                    borderRadius: 'var(--radius-full)',
                    background: 'var(--color-grey-100)',
                    color: 'var(--color-grey-700)',
                    fontSize: 'var(--font-size-xs)',
                    fontWeight: 'var(--font-weight-semibold)',
                  }}
                >
                  <Lock size={11} />
                  Wording locked — format, language and channel can vary
                </div>
              </div>
            </div>

            {/* Two-panel layout */}
            <div style={{ display: 'flex', gap: 'var(--space-4)', alignItems: 'flex-start' }}>
              {/* Question list sidebar */}
              <div
                style={{
                  width: '260px',
                  flexShrink: 0,
                  background: 'var(--color-white)',
                  border: `var(--border-width-sm) solid var(--border-color-default)`,
                  borderRadius: 'var(--radius-xl)',
                  overflow: 'hidden',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                <div style={{ padding: 'var(--space-3) var(--space-4)', borderBottom: `var(--border-width-sm) solid var(--border-color-default)`, background: 'var(--color-grey-50)' }}>
                  <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Questions — showing 3 of 12
                  </span>
                </div>
                {QUESTIONS.map((q, i) => (
                  <button
                    key={q.id}
                    onClick={() => setActiveQ(q.id)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: 'var(--space-3) var(--space-4)',
                      borderTop: i > 0 ? `var(--border-width-sm) solid var(--border-color-default)` : 'none',
                      border: 'none',
                      borderLeft: activeQ === q.id ? `4px solid var(--color-purple)` : '4px solid transparent',
                      background: activeQ === q.id ? 'var(--color-purple-light)' : 'var(--color-white)',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-family-base)',
                    }}
                  >
                    <div style={{ display: 'flex', gap: 'var(--space-1)', flexWrap: 'wrap', marginBottom: 'var(--space-1)' }}>
                      {q.locked && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', fontSize: '10px', color: 'var(--color-grey-500)', background: 'var(--color-grey-100)', padding: '1px 5px', borderRadius: 'var(--radius-full)', fontWeight: 'var(--font-weight-semibold)' }}>
                          <Lock size={9} /> Locked
                        </span>
                      )}
                      {q.senseFlag && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', fontSize: '10px', color: 'var(--color-amber)', background: 'var(--color-amber-light)', padding: '1px 5px', borderRadius: 'var(--radius-full)', fontWeight: 'var(--font-weight-semibold)' }}>
                          <AlertTriangle size={9} /> Sense flag
                        </span>
                      )}
                      {!q.renditionsReady && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', fontSize: '10px', color: 'var(--color-red)', fontWeight: 'var(--font-weight-semibold)' }}>
                          <Clock size={9} /> Renditions needed
                        </span>
                      )}
                    </div>
                    <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-900)', lineHeight: 'var(--line-height-snug)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {q.text}
                    </p>
                  </button>
                ))}
                <div style={{ padding: 'var(--space-2) var(--space-4)', borderTop: `var(--border-width-sm) solid var(--border-color-default)` }}>
                  <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-400)', fontStyle: 'italic' }}>+ 9 more questions in instrument</span>
                </div>
              </div>

              {/* Editing panel */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                {QUESTIONS.filter((q) => q.id === activeQ).map((q) => (
                  <div key={q.id}>
                    {/* Question header */}
                    <div
                      style={{
                        background: 'var(--color-white)',
                        border: `var(--border-width-sm) solid var(--border-color-default)`,
                        borderRadius: 'var(--radius-xl)',
                        padding: 'var(--space-5)',
                        boxShadow: 'var(--shadow-sm)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--space-3)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-grey-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{q.label}</span>
                        {q.locked && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', background: 'var(--color-grey-100)', padding: '2px 8px', borderRadius: 'var(--radius-full)', fontWeight: 'var(--font-weight-semibold)' }}>
                            <Lock size={11} /> Locked and validated
                          </span>
                        )}
                        {q.senseFlag && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: 'var(--font-size-xs)', color: 'var(--color-amber)', background: 'var(--color-amber-light)', padding: '2px 8px', borderRadius: 'var(--radius-full)', fontWeight: 'var(--font-weight-semibold)' }}>
                            <AlertTriangle size={11} /> Requires sight — substitute recorded
                          </span>
                        )}
                      </div>

                      {q.senseFlag && q.senseFlagNote && (
                        <div style={{ padding: 'var(--space-3)', background: 'var(--color-amber-light)', border: `var(--border-width-md) solid var(--color-amber)`, borderRadius: 'var(--radius-lg)' }}>
                          <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-900)', lineHeight: 'var(--line-height-relaxed)' }}>
                            <strong>Sense flag:</strong> {q.senseFlagNote}
                          </p>
                        </div>
                      )}

                      <textarea
                        value={q.text}
                        readOnly={q.locked}
                        style={{
                          width: '100%',
                          padding: 'var(--space-3)',
                          border: q.locked ? `var(--border-width-sm) solid var(--border-color-default)` : `var(--border-width-md) solid var(--color-purple)`,
                          borderRadius: 'var(--radius-md)',
                          background: q.locked ? 'var(--color-grey-50)' : 'var(--color-white)',
                          fontSize: 'var(--font-size-sm)',
                          fontFamily: 'var(--font-family-base)',
                          color: 'var(--color-grey-900)',
                          resize: 'vertical',
                          minHeight: '72px',
                          cursor: q.locked ? 'not-allowed' : 'text',
                          boxSizing: 'border-box',
                          lineHeight: 'var(--line-height-relaxed)',
                        }}
                      />

                      {q.locked && (
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-2)', padding: 'var(--space-2) var(--space-3)', background: 'var(--color-grey-50)', borderRadius: 'var(--radius-md)' }}>
                          <Lock size={12} color="var(--color-grey-400)" style={{ marginTop: '1px', flexShrink: 0 }} />
                          <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', lineHeight: 'var(--line-height-snug)' }}>
                            This question is locked and validated. Wording cannot be edited or auto-translated — only format, language, and channel can vary.
                          </p>
                        </div>
                      )}

                      <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)' }}>Scale: 0 (no symptoms) to 10 (worst imaginable)</p>
                    </div>

                    {/* Live format preview */}
                    <div
                      style={{
                        background: 'var(--color-white)',
                        border: `var(--border-width-sm) solid var(--border-color-default)`,
                        borderRadius: 'var(--radius-xl)',
                        overflow: 'hidden',
                        boxShadow: 'var(--shadow-sm)',
                        marginTop: 'var(--space-4)',
                      }}
                    >
                      <button
                        onClick={() => setPreviewOpen((o) => !o)}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: 'var(--space-3) var(--space-5)',
                          background: 'var(--color-grey-50)',
                          border: 'none',
                          borderBottom: previewOpen ? `var(--border-width-sm) solid var(--border-color-default)` : 'none',
                          cursor: 'pointer',
                          fontFamily: 'var(--font-family-base)',
                        }}
                      >
                        <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-700)' }}>
                          Live format preview
                        </span>
                        {previewOpen ? <ChevronUp size={14} color="var(--color-grey-500)" /> : <ChevronDown size={14} color="var(--color-grey-500)" />}
                      </button>
                      {previewOpen && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0 }}>
                          {[
                            { label: 'Plain text', icon: <FileText size={14} />, content: q.text, ready: true },
                            { label: 'Easy read', icon: <CheckCircle2 size={14} />, content: q.renditionsReady ? q.text : null, ready: q.renditionsReady },
                            { label: 'Audio — transcript', icon: <Headphones size={14} />, content: q.renditionsReady ? q.text : null, ready: q.renditionsReady },
                            { label: 'Bengali translation', icon: <Languages size={14} />, content: q.renditionsReady ? q.text : null, ready: q.renditionsReady },
                          ].map((col, ci) => (
                            <div
                              key={col.label}
                              style={{
                                borderLeft: ci > 0 ? `var(--border-width-sm) solid var(--border-color-default)` : 'none',
                                padding: 'var(--space-3) var(--space-4)',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)', marginBottom: 'var(--space-2)', color: col.ready ? 'var(--color-grey-700)' : 'var(--color-amber)' }}>
                                {col.icon}
                                <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)' }}>{col.label}</span>
                              </div>
                              {col.ready ? (
                                <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-700)', lineHeight: 'var(--line-height-relaxed)' }}>{col.content}</p>
                              ) : (
                                <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-amber)', fontStyle: 'italic', lineHeight: 'var(--line-height-snug)' }}>
                                  ⚠ No rendition yet — required before launch.
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

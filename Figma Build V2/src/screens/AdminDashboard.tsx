import { useState } from 'react'
import {
  Download,
  AlertTriangle,
  CheckCircle2,
  Info,
  User,
  ChevronRight,
  BarChart2,
  Eye,
  Flag,
} from 'lucide-react'

// ── Types ────────────────────────────────────────────────────────────────────

type Tab = 'reach' | 'fairness' | 'findings'

// ── Reach chain data (SC-04 cohort, from PDF) ────────────────────────────────

const REACH_CHAIN = [
  {
    id: 'population',
    label: 'Defined population',
    sublabel: 'Patients in cohort SC-04',
    count: 1824,
    note: null,
    first: true,
    last: false,
  },
  {
    id: 'needs-record',
    label: 'Has needs record',
    sublabel: 'Communication need recorded',
    count: 1412,
    note: '412 have no need recorded',
    first: false,
    last: false,
  },
  {
    id: 'sent',
    label: 'Sent in format',
    sublabel: 'Sent in their recorded format and language',
    count: 1268,
    note: null,
    first: false,
    last: false,
  },
  {
    id: 'delivered',
    label: 'Confirmed delivered',
    sublabel: 'Confirmed delivered in that format',
    count: 1109,
    note: '159 unconfirmed',
    first: false,
    last: true,
  },
]

// ── Six largest need cohorts ─────────────────────────────────────────────────

const COHORT_GROUPS = [
  { group: 'Low literacy — easy read', flagged: 203, sent: 189, match: 179, reached: 171, pct: 84 },
  { group: 'Learning disability — easy read', flagged: 156, sent: 143, match: 134, reached: 128, pct: 82 },
  { group: 'Vision impaired — large print', flagged: 88, sent: 85, match: 83, reached: 81, pct: 92 },
  { group: 'Bengali — easy read', flagged: 312, sent: 271, match: 241, reached: 229, pct: 73 },
  { group: 'Deaf — SMS only', flagged: 48, sent: 48, match: 46, reached: 44, pct: 92 },
  { group: 'Blind — audio and braille', flagged: 64, sent: 59, match: 55, reached: 53, pct: 83 },
  { group: 'Communication need recorded — format unspecified', flagged: 0, sent: 0, match: 0, reached: 0, pct: null },
]

// ── Language response rates ──────────────────────────────────────────────────

const LANGUAGE_RESPONSE = [
  { lang: 'Polish', pct: 56, measured: true },
  { lang: 'Bengali', pct: 53, measured: true },
  { lang: 'English', pct: 51, measured: true },
  { lang: 'Urdu', pct: 46, measured: true },
  { lang: 'Romanian', pct: 39, measured: true },
  { lang: 'Somali', pct: null, measured: false },
]

// ── Five access criteria matrix ──────────────────────────────────────────────

const ACCESS_CRITERIA = [
  {
    label: 'Approachability',
    measures: 'Whether contact was sent in a perceivable format',
    caveat: 'Not whether it was understood',
    measured: true,
  },
  {
    label: 'Acceptability',
    measures: 'Which channels responded',
    caveat: 'Not why others declined',
    measured: true,
  },
  {
    label: 'Availability',
    measures: 'Interpreter latency and approval lag',
    caveat: null,
    measured: true,
  },
  {
    label: 'Affordability',
    measures: 'Marginal cost per rendition',
    caveat: 'Not cost to patient',
    measured: true,
  },
  {
    label: 'Appropriateness',
    measures: 'Format match: recorded versus actual',
    caveat: null,
    measured: true,
  },
]

// ── ASR accuracy ─────────────────────────────────────────────────────────────

const ASR_ACCURACY = [
  { group: 'English (baseline)', accuracy: 97, gap: 0, alert: false },
  { group: 'BSL text relay', accuracy: 95, gap: -2, alert: false },
  { group: 'Easy read', accuracy: 96, gap: -1, alert: false },
  { group: 'Bengali', accuracy: 88, gap: -9, alert: true },
  { group: 'Arabic', accuracy: 91, gap: -6, alert: false },
  { group: 'Polish', accuracy: 93, gap: -4, alert: false },
]

// ── Findings (from PDF) ───────────────────────────────────────────────────────

const FINDINGS = [
  {
    id: 'FIND-2026-014',
    text: 'Easy read renditions approved median 4 days late — affecting timely dispatch for 203 patients.',
    source: 'Approval log · Jan–Jul 2026',
    owner: 'Sam Okonkwo',
    ownerMissing: false,
    status: 'Open',
    statusNote: 'Needs review',
    due: '18 Aug 2026',
  },
  {
    id: 'FIND-2026-015',
    text: '14 braille copies held before dispatch due to language record change mid-batch.',
    source: 'Dispatch log · 2 Jul 2026',
    owner: 'Priya Raman',
    ownerMissing: false,
    status: 'Held',
    statusNote: 'Blocked before dispatch',
    due: '11 Aug 2026',
  },
  {
    id: 'FIND-2026-016',
    text: '412 patients have no communication need recorded — largest single unserved group in the cohort.',
    source: 'Needs register · as of 4 Aug 2026',
    owner: null,
    ownerMissing: true,
    status: 'Unassigned',
    statusNote: 'Governance failure — unassigned 21+ days',
    due: null,
  },
]

// ── Sub-components ────────────────────────────────────────────────────────────

function ReachPct({ pct }: { pct: number | null }) {
  if (pct === null) {
    return (
      <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontFamily: 'var(--font-family-base)', fontStyle: 'italic' }}>
        No data
      </span>
    )
  }
  const color = pct >= 90 ? 'var(--color-green)' : pct >= 75 ? 'var(--color-amber)' : 'var(--color-red)'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
      <div style={{ flex: 1, height: '6px', borderRadius: 'var(--radius-full)', background: 'var(--color-grey-100)', overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 'var(--radius-full)' }} />
      </div>
      <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-bold)', color, fontFamily: 'var(--font-family-base)', minWidth: '36px', textAlign: 'right' }}>
        {pct}%
      </span>
    </div>
  )
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string; icon: React.ReactNode }> = {
    Open: { bg: 'var(--color-amber-light)', color: 'var(--color-amber)', icon: <AlertTriangle size={10} /> },
    Held: { bg: 'var(--color-red-light)', color: 'var(--color-red)', icon: <Flag size={10} /> },
    Unassigned: { bg: 'var(--color-grey-100)', color: 'var(--color-grey-700)', icon: <AlertTriangle size={10} /> },
    Resolved: { bg: 'var(--color-green-light)', color: 'var(--color-green)', icon: <CheckCircle2 size={10} /> },
  }
  const { bg, color, icon } = map[status] ?? map.Open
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
      {status}
    </span>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('reach')
  const [fairnessSub, setFairnessSub] = useState<'response' | 'asr'>('response')

  return (
    <div
      style={{
        fontFamily: 'var(--font-family-base)',
        background: 'var(--color-grey-50)',
        minHeight: '100%',
        paddingBottom: 'var(--space-12)',
      }}
    >
      {/* ── Page header ── */}
      <div
        style={{
          background: 'var(--color-white)',
          borderBottom: `var(--border-width-sm) solid var(--border-color-default)`,
          padding: 'var(--space-5) var(--space-8)',
        }}
      >
        <p style={{ margin: '0 0 var(--space-1)', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)' }}>
          Relay · Evidence review
        </p>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
          <div>
            <h1
              style={{
                margin: '0 0 var(--space-2)',
                fontSize: 'var(--font-size-2xl)',
                fontWeight: 'var(--font-weight-bold)',
                color: 'var(--color-grey-900)',
                lineHeight: 'var(--line-height-tight)',
              }}
            >
              Communication reach and equity
            </h1>
            <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-500)' }}>
              SC-04 · August 2026 · Post-surgical wound care pathway · Generated 4 Aug 2026 09:14
            </p>
          </div>
          <button
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              padding: 'var(--space-2) var(--space-4)',
              borderRadius: 'var(--radius-md)',
              border: `var(--border-width-md) solid var(--color-nhs-blue)`,
              background: 'var(--color-nhs-blue)',
              color: 'var(--color-white)',
              fontSize: 'var(--font-size-sm)',
              fontFamily: 'var(--font-family-base)',
              fontWeight: 'var(--font-weight-semibold)',
              cursor: 'pointer',
            }}
          >
            <Download size={14} />
            Export — PDF or CSV
          </button>
        </div>
      </div>

      {/* ── Tab bar ── */}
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
            { id: 'reach' as Tab, label: 'Reach chain', icon: <BarChart2 size={14} /> },
            { id: 'fairness' as Tab, label: 'Fairness — the apparatus', icon: <Eye size={14} /> },
            { id: 'findings' as Tab, label: `Findings (${FINDINGS.length})`, icon: <Flag size={14} /> },
          ]
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
              padding: 'var(--space-3) var(--space-4)',
              border: 'none',
              borderBottom: activeTab === tab.id ? `3px solid var(--color-nhs-blue)` : '3px solid transparent',
              background: 'transparent',
              color: activeTab === tab.id ? 'var(--color-nhs-blue)' : 'var(--color-grey-500)',
              fontFamily: 'var(--font-family-base)',
              fontSize: 'var(--font-size-sm)',
              fontWeight: activeTab === tab.id ? 'var(--font-weight-semibold)' : 'var(--font-weight-regular)',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              marginBottom: '-1px',
            }}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      <div style={{ padding: 'var(--space-6) var(--space-8)', maxWidth: '1100px' }}>

        {/* ══════════════════════════ REACH CHAIN TAB ══════════════════════════ */}
        {activeTab === 'reach' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>

            {/* Framing note */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 'var(--space-3)',
                padding: 'var(--space-3) var(--space-4)',
                background: 'var(--color-white)',
                border: `var(--border-width-sm) solid var(--border-color-default)`,
                borderLeft: `4px solid var(--color-nhs-blue)`,
                borderRadius: 'var(--radius-lg)',
              }}
            >
              <Info size={16} color="var(--color-nhs-blue)" style={{ marginTop: '1px', flexShrink: 0 }} />
              <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-700)', lineHeight: 'var(--line-height-relaxed)' }}>
                These are four conceptually distinct counts, not one percentage. A single percentage hides where in the join patients were lost. The needs_record and send_log are joined on patient_id — any mismatch appears here.
              </p>
            </div>

            {/* Reach chain boxes */}
            <div
              style={{
                background: 'var(--color-white)',
                border: `var(--border-width-sm) solid var(--border-color-default)`,
                borderRadius: 'var(--radius-xl)',
                padding: 'var(--space-6)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'stretch', gap: 0, flexWrap: 'wrap' }}>
                {REACH_CHAIN.map((step, i) => (
                  <div key={step.id} style={{ display: 'flex', alignItems: 'stretch', flex: 1, minWidth: '160px' }}>
                    <div
                      style={{
                        flex: 1,
                        padding: 'var(--space-4) var(--space-5)',
                        background: step.first
                          ? 'var(--color-nhs-dark-blue)'
                          : step.last
                          ? 'var(--color-green-light)'
                          : 'var(--color-grey-50)',
                        border: step.first
                          ? `var(--border-width-sm) solid var(--color-nhs-dark-blue)`
                          : step.last
                          ? `var(--border-width-sm) solid var(--color-green)`
                          : `var(--border-width-sm) solid var(--border-color-default)`,
                        borderRadius: i === 0
                          ? 'var(--radius-lg) 0 0 var(--radius-lg)'
                          : i === REACH_CHAIN.length - 1
                          ? '0 var(--radius-lg) var(--radius-lg) 0'
                          : '0',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--space-1)',
                      }}
                    >
                      <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: step.first ? 'rgba(255,255,255,0.65)' : 'var(--color-grey-500)', fontWeight: 'var(--font-weight-medium)' }}>
                        {step.label}
                      </p>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 'var(--font-size-3xl)',
                          fontWeight: 'var(--font-weight-bold)',
                          lineHeight: 'var(--line-height-tight)',
                          color: step.first ? 'var(--color-white)' : step.last ? 'var(--color-green)' : 'var(--color-grey-900)',
                          cursor: 'pointer',
                        }}
                      >
                        {step.count.toLocaleString()}
                      </p>
                      <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: step.first ? 'rgba(255,255,255,0.6)' : 'var(--color-grey-500)', lineHeight: 'var(--line-height-snug)' }}>
                        {step.sublabel}
                      </p>
                      {step.note && (
                        <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-xs)', color: step.last ? 'var(--color-grey-500)' : 'var(--color-amber)', fontWeight: 'var(--font-weight-semibold)' }}>
                          {step.note}
                        </p>
                      )}
                    </div>
                    {i < REACH_CHAIN.length - 1 && (
                      <div style={{ display: 'flex', alignItems: 'center', padding: '0 2px', background: 'var(--color-grey-100)', zIndex: 1 }}>
                        <ChevronRight size={18} color="var(--color-grey-400)" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <p style={{ margin: 'var(--space-3) 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontStyle: 'italic' }}>
                Every count is clickable — click to see individual records behind it.
              </p>
            </div>

            {/* 412 no-record CTA */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 'var(--space-4)',
                flexWrap: 'wrap',
                padding: 'var(--space-4) var(--space-5)',
                background: 'var(--color-amber-light)',
                border: `var(--border-width-md) solid var(--color-amber)`,
                borderRadius: 'var(--radius-lg)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <AlertTriangle size={18} color="var(--color-amber)" style={{ flexShrink: 0 }} />
                <div>
                  <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)' }}>
                    412 patients have no communication need recorded
                  </p>
                  <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-700)' }}>
                    These patients defaulted to English. They may have unrecorded access needs.
                  </p>
                </div>
              </div>
              <button
                style={{
                  padding: 'var(--space-2) var(--space-4)',
                  borderRadius: 'var(--radius-md)',
                  border: `var(--border-width-md) solid var(--color-amber)`,
                  background: 'var(--color-white)',
                  color: 'var(--color-amber)',
                  fontSize: 'var(--font-size-sm)',
                  fontFamily: 'var(--font-family-base)',
                  fontWeight: 'var(--font-weight-semibold)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                Start capturing for these 412 patients
              </button>
            </div>

            {/* Cohort breakdown table */}
            <div>
              <h2 style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--font-size-md)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)' }}>
                Reach by patient group — six largest need cohorts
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
                    gridTemplateColumns: '2fr 80px 100px 110px 110px 110px',
                    gap: 0,
                    padding: 'var(--space-2) var(--space-5)',
                    background: 'var(--color-grey-50)',
                    borderBottom: `var(--border-width-sm) solid var(--border-color-default)`,
                  }}
                >
                  {['Group', 'Flagged', 'Sent in format', 'Confirmed match', 'Confirmed reached', 'Reach %'].map((h) => (
                    <span key={h} style={{ fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      {h}
                    </span>
                  ))}
                </div>
                {COHORT_GROUPS.map((row, i) => {
                  const noData = row.pct === null
                  return (
                    <div
                      key={row.group}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '2fr 80px 100px 110px 110px 110px',
                        gap: 0,
                        padding: 'var(--space-3) var(--space-5)',
                        borderTop: i > 0 ? `var(--border-width-sm) solid var(--border-color-default)` : 'none',
                        background: noData ? 'var(--color-amber-light)' : 'var(--color-white)',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ fontSize: 'var(--font-size-sm)', color: noData ? 'var(--color-amber)' : 'var(--color-grey-900)', fontWeight: noData ? 'var(--font-weight-semibold)' : 'var(--font-weight-regular)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                        {noData && <AlertTriangle size={13} color="var(--color-amber)" />}
                        {row.group}
                      </span>
                      <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-900)' }}>{noData ? '—' : row.flagged}</span>
                      <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-900)' }}>{noData ? '—' : row.sent}</span>
                      <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-900)' }}>{noData ? '—' : row.match}</span>
                      <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-900)' }}>{noData ? '—' : row.reached}</span>
                      <ReachPct pct={row.pct} />
                    </div>
                  )
                })}
                <div
                  style={{
                    padding: 'var(--space-3) var(--space-5)',
                    borderTop: `var(--border-width-sm) solid var(--border-color-default)`,
                    background: 'var(--color-grey-50)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                  }}
                >
                  <Info size={13} color="var(--color-grey-400)" />
                  <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontStyle: 'italic' }}>
                    11 further cohorts — fewer than 5 patients each — suppressed to protect identifiability
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════ FAIRNESS TAB ══════════════════════════ */}
        {activeTab === 'fairness' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>

            <div
              style={{
                padding: 'var(--space-4)',
                background: 'var(--color-white)',
                border: `var(--border-width-sm) solid var(--border-color-default)`,
                borderLeft: `4px solid var(--color-purple)`,
                borderRadius: 'var(--radius-lg)',
              }}
            >
              <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-700)', lineHeight: 'var(--line-height-relaxed)' }}>
                <strong style={{ color: 'var(--color-purple)' }}>The apparatus, not a result.</strong>{' '}
                This panel documents what the system can and cannot yet measure about equity of access. Hatched cells indicate data collected but not yet measurable at population level.
              </p>
            </div>

            {/* Sub-tab toggle */}
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              {[
                { id: 'response' as const, label: 'Response rate by language' },
                { id: 'asr' as const, label: 'ASR accuracy by group' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setFairnessSub(t.id)}
                  style={{
                    padding: 'var(--space-2) var(--space-4)',
                    borderRadius: 'var(--radius-full)',
                    border: `var(--border-width-md) solid ${fairnessSub === t.id ? 'var(--color-purple)' : 'var(--border-color-default)'}`,
                    background: fairnessSub === t.id ? 'var(--color-purple-light)' : 'var(--color-white)',
                    color: fairnessSub === t.id ? 'var(--color-purple)' : 'var(--color-grey-700)',
                    fontSize: 'var(--font-size-sm)',
                    fontFamily: 'var(--font-family-base)',
                    fontWeight: fairnessSub === t.id ? 'var(--font-weight-semibold)' : 'var(--font-weight-regular)',
                    cursor: 'pointer',
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {fairnessSub === 'response' && (
              <>
                {/* Response rate chart */}
                <div
                  style={{
                    background: 'var(--color-white)',
                    border: `var(--border-width-sm) solid var(--border-color-default)`,
                    borderRadius: 'var(--radius-xl)',
                    padding: 'var(--space-5)',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <h2 style={{ margin: '0 0 var(--space-4)', fontSize: 'var(--font-size-md)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)' }}>
                    Response rate by language
                  </h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                    {LANGUAGE_RESPONSE.map((row) => (
                      <div key={row.lang} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                        <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-900)', minWidth: '80px', fontWeight: 'var(--font-weight-medium)' }}>
                          {row.lang}
                        </span>
                        <div style={{ flex: 1, height: '24px', borderRadius: 'var(--radius-sm)', overflow: 'hidden', background: 'var(--color-grey-100)', position: 'relative' }}>
                          {row.measured && row.pct !== null ? (
                            <div
                              style={{
                                width: `${row.pct}%`,
                                height: '100%',
                                background: 'var(--color-purple)',
                                borderRadius: 'var(--radius-sm)',
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                width: '100%',
                                height: '100%',
                                backgroundImage: 'repeating-linear-gradient(45deg, var(--color-grey-300) 0px, var(--color-grey-300) 2px, var(--color-grey-100) 2px, var(--color-grey-100) 8px)',
                                borderRadius: 'var(--radius-sm)',
                              }}
                            />
                          )}
                        </div>
                        <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: row.measured ? 'var(--color-purple)' : 'var(--color-grey-400)', minWidth: '72px', textAlign: 'right' }}>
                          {row.measured && row.pct !== null ? `${row.pct}%` : 'Suppressed'}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: 'var(--space-4)', display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                      <div style={{ width: '16px', height: '10px', background: 'var(--color-purple)', borderRadius: '2px' }} />
                      <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)' }}>Measured</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                      <div style={{ width: '16px', height: '10px', backgroundImage: 'repeating-linear-gradient(45deg, var(--color-grey-300) 0px, var(--color-grey-300) 2px, var(--color-grey-100) 2px, var(--color-grey-100) 8px)', borderRadius: '2px' }} />
                      <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)' }}>Not yet measurable — fewer than 5 patients</span>
                    </div>
                  </div>
                </div>

                {/* 5 access criteria */}
                <div>
                  <h2 style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--font-size-md)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)' }}>
                    Five access criteria — what is and is not measured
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
                        gridTemplateColumns: '160px 1fr 1fr 100px',
                        padding: 'var(--space-2) var(--space-5)',
                        background: 'var(--color-grey-50)',
                        borderBottom: `var(--border-width-sm) solid var(--border-color-default)`,
                        gap: 'var(--space-4)',
                      }}
                    >
                      {['Criterion', 'What it measures', 'Caveat', 'Status'].map((h) => (
                        <span key={h} style={{ fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          {h}
                        </span>
                      ))}
                    </div>
                    {ACCESS_CRITERIA.map((row, i) => (
                      <div
                        key={row.label}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '160px 1fr 1fr 100px',
                          padding: 'var(--space-3) var(--space-5)',
                          borderTop: i > 0 ? `var(--border-width-sm) solid var(--border-color-default)` : 'none',
                          gap: 'var(--space-4)',
                          alignItems: 'center',
                        }}
                      >
                        <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)' }}>{row.label}</span>
                        <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-700)' }}>{row.measures}</span>
                        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)', fontStyle: row.caveat ? 'italic' : 'normal' }}>
                          {row.caveat ?? '—'}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: 'var(--font-size-xs)', color: 'var(--color-green)', fontWeight: 'var(--font-weight-semibold)' }}>
                          <CheckCircle2 size={12} />
                          Measured
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {fairnessSub === 'asr' && (
              <div>
                <h2 style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--font-size-md)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-900)' }}>
                  ASR accuracy by group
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
                      gridTemplateColumns: '2fr 140px 120px 120px',
                      padding: 'var(--space-2) var(--space-5)',
                      background: 'var(--color-grey-50)',
                      borderBottom: `var(--border-width-sm) solid var(--border-color-default)`,
                      gap: 'var(--space-4)',
                    }}
                  >
                    {['Group', 'ASR accuracy', 'vs. English baseline', 'Alert owner'].map((h) => (
                      <span key={h} style={{ fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-grey-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        {h}
                      </span>
                    ))}
                  </div>
                  {ASR_ACCURACY.map((row, i) => (
                    <div
                      key={row.group}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '2fr 140px 120px 120px',
                        padding: 'var(--space-3) var(--space-5)',
                        borderTop: i > 0 ? `var(--border-width-sm) solid var(--border-color-default)` : 'none',
                        background: row.alert ? 'var(--color-red-light)' : 'var(--color-white)',
                        gap: 'var(--space-4)',
                        alignItems: 'center',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                        {row.alert && <AlertTriangle size={13} color="var(--color-red)" />}
                        <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-900)', fontWeight: row.alert ? 'var(--font-weight-semibold)' : 'var(--font-weight-regular)' }}>
                          {row.group}
                        </span>
                        {row.alert && (
                          <span style={{ fontSize: '10px', padding: '1px 6px', borderRadius: 'var(--radius-full)', background: 'var(--color-red)', color: 'white', fontWeight: 'var(--font-weight-bold)', whiteSpace: 'nowrap' }}>
                            Above disparity threshold
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                        <div style={{ flex: 1, height: '6px', borderRadius: 'var(--radius-full)', background: 'var(--color-grey-100)', overflow: 'hidden' }}>
                          <div style={{ width: `${row.accuracy}%`, height: '100%', background: row.alert ? 'var(--color-red)' : 'var(--color-green)', borderRadius: 'var(--radius-full)' }} />
                        </div>
                        <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: row.alert ? 'var(--color-red)' : 'var(--color-grey-900)' }}>
                          {row.accuracy}%
                        </span>
                      </div>
                      <span style={{ fontSize: 'var(--font-size-sm)', color: row.gap < -5 ? 'var(--color-red)' : 'var(--color-grey-700)', fontWeight: row.gap < -5 ? 'var(--font-weight-semibold)' : 'var(--font-weight-regular)' }}>
                        {row.gap === 0 ? 'Baseline' : `${row.gap}pp`}
                      </span>
                      <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-700)' }}>
                        {row.alert ? 'Unassigned' : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════ FINDINGS TAB ══════════════════════════ */}
        {activeTab === 'findings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-grey-700)' }}>
              Findings are causes, with a named owner. Each must have an owner before it can be actioned.
            </p>
            {FINDINGS.map((f) => (
              <div
                key={f.id}
                style={{
                  background: 'var(--color-white)',
                  border: f.ownerMissing
                    ? `var(--border-width-md) solid var(--color-amber)`
                    : `var(--border-width-sm) solid var(--border-color-default)`,
                  borderRadius: 'var(--radius-xl)',
                  overflow: 'hidden',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                {f.ownerMissing && (
                  <div
                    style={{
                      background: 'var(--color-amber-light)',
                      borderBottom: `var(--border-width-sm) solid var(--color-amber)`,
                      padding: 'var(--space-2) var(--space-5)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-2)',
                    }}
                  >
                    <AlertTriangle size={14} color="var(--color-amber)" />
                    <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-amber)', fontWeight: 'var(--font-weight-semibold)' }}>
                      No owner assigned — this finding will not be actioned until one is set. Unassigned for 21+ days.
                    </span>
                  </div>
                )}
                <div style={{ padding: 'var(--space-5)' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--space-4)', flexWrap: 'wrap', marginBottom: 'var(--space-3)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-grey-500)', fontFamily: 'var(--font-family-mono)', letterSpacing: '0.04em' }}>
                        {f.id}
                      </span>
                      <StatusPill status={f.status} />
                      <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)' }}>{f.statusNote}</span>
                    </div>
                    {f.due && (
                      <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)' }}>Due {f.due}</span>
                    )}
                  </div>
                  <p style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--font-size-base)', color: 'var(--color-grey-900)', lineHeight: 'var(--line-height-snug)', fontWeight: 'var(--font-weight-medium)' }}>
                    {f.text}
                  </p>
                  <p style={{ margin: '0 0 var(--space-4)', fontSize: 'var(--font-size-xs)', color: 'var(--color-grey-500)' }}>
                    Source: {f.source}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <User size={14} color={f.ownerMissing ? 'var(--color-amber)' : 'var(--color-grey-500)'} />
                      <span style={{ fontSize: 'var(--font-size-sm)', color: f.ownerMissing ? 'var(--color-amber)' : 'var(--color-grey-900)', fontWeight: f.ownerMissing ? 'var(--font-weight-bold)' : 'var(--font-weight-regular)' }}>
                        {f.ownerMissing ? 'Not assigned' : f.owner}
                      </span>
                    </div>
                    <button
                      style={{
                        padding: 'var(--space-2) var(--space-4)',
                        borderRadius: 'var(--radius-md)',
                        border: `var(--border-width-md) solid ${f.ownerMissing ? 'var(--color-amber)' : 'var(--color-nhs-blue)'}`,
                        background: f.ownerMissing ? 'var(--color-amber)' : 'transparent',
                        color: f.ownerMissing ? 'var(--color-white)' : 'var(--color-nhs-blue)',
                        fontSize: 'var(--font-size-sm)',
                        fontFamily: 'var(--font-family-base)',
                        fontWeight: 'var(--font-weight-semibold)',
                        cursor: 'pointer',
                      }}
                    >
                      {f.ownerMissing ? 'Assign owner now' : 'View detail'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

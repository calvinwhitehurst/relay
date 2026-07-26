/* MARKER-MAKE-KIT-INVOKED */
/* MARKER-MAKE-KIT-DISCOVERY-READ */

import { useState } from 'react'
import NurseQueue from './screens/NurseQueue'
import AdminDashboard from './screens/AdminDashboard'
import ResearcherBuilder from './screens/ResearcherBuilder'
import ContentComparison from './screens/ContentComparison'
import PatientSMS from './screens/PatientSMS'
import VideoCall from './screens/VideoCall'
import AppointmentLetter from './screens/AppointmentLetter'
import PatientThread from './screens/PatientThread'
import { ChevronLeft, Menu } from 'lucide-react'

// ── Screen types ──────────────────────────────────────────────────────────────

type Screen =
  | 'nurse-queue'
  | 'admin-dashboard'
  | 'researcher-builder'
  | 'content-comparison'
  | 'patient-sms'
  | 'video-call'
  | 'appointment-letter'

// ── Nav structure — grouped by persona/demo section ──────────────────────────

interface NavItem {
  id: Screen
  label: string
  tag: string
}

interface NavSection {
  key: string
  heading: string
  subheading: string
  accentColor: string
  icon: string
  items: NavItem[]
}

const NAV_SECTIONS: NavSection[] = [
  {
    key: 'nurse',
    heading: 'Nurse Demo',
    subheading: 'Clinical escalation workflow',
    accentColor: 'var(--color-nhs-blue)',
    icon: '🏥',
    items: [
      { id: 'nurse-queue', label: 'Escalation queue', tag: 'Mobile · Drills into patient thread' },
    ],
  },
  {
    key: 'admin',
    heading: 'Admin Demo',
    subheading: 'Evidence and compliance reporting',
    accentColor: 'var(--color-purple)',
    icon: '📊',
    items: [
      { id: 'admin-dashboard', label: 'Feedback dashboard', tag: 'Desktop' },
    ],
  },
  {
    key: 'researcher',
    heading: 'Researcher Demo',
    subheading: 'Multi-format instrument authoring',
    accentColor: 'var(--color-green)',
    icon: '🧪',
    items: [
      { id: 'researcher-builder', label: 'Instrument builder', tag: 'Desktop · Coming soon' },
    ],
  },
  {
    key: 'content',
    heading: 'Content Designer',
    subheading: 'Version QA and accessibility review',
    accentColor: 'var(--color-amber)',
    icon: '✍️',
    items: [
      { id: 'content-comparison', label: 'Content comparison', tag: 'Desktop' },
    ],
  },
  {
    key: 'patient',
    heading: 'Patient Communication',
    subheading: 'What patients actually receive',
    accentColor: '#5a7ca8',
    icon: '📱',
    items: [
      { id: 'patient-sms', label: 'SMS conversation', tag: 'Phone mockup' },
      { id: 'video-call', label: 'Video call', tag: 'Tablet · BSL interpreter' },
      { id: 'appointment-letter', label: 'Appointment letter', tag: 'Print · Bengali large print' },
    ],
  },
]

const ALL_ITEMS: NavItem[] = NAV_SECTIONS.flatMap((s) => s.items)

function sectionForScreen(id: Screen): NavSection {
  return NAV_SECTIONS.find((s) => s.items.some((i) => i.id === id)) ?? NAV_SECTIONS[0]
}

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  const [active, setActive] = useState<Screen>('nurse-queue')
  const [navOpen, setNavOpen] = useState(true)
  const [patientThreadOpen, setPatientThreadOpen] = useState(false)

  const currentItem = ALL_ITEMS.find((i) => i.id === active)!
  const currentSection = sectionForScreen(active)

  const navigate = (screen: Screen) => {
    if (screen !== 'nurse-queue') setPatientThreadOpen(false)
    setActive(screen)
  }

  const inThread = active === 'nurse-queue' && patientThreadOpen

  return (
    <div
      style={{
        display: 'flex',
        height: '100vh',
        overflow: 'hidden',
        fontFamily: 'var(--font-family-base)',
        background: 'var(--color-grey-50)',
      }}
    >
      {/* ── Sidebar ─────────────────────────────────────────────────────────── */}
      <aside
        style={{
          width: navOpen ? '248px' : '56px',
          flexShrink: 0,
          background: 'var(--color-nhs-dark-blue)',
          display: 'flex',
          flexDirection: 'column',
          transition: 'width 0.2s ease',
          overflow: 'hidden',
          zIndex: 10,
          borderRight: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        {/* Wordmark */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: navOpen ? 'var(--space-4) var(--space-4)' : 'var(--space-4) var(--space-3)',
            borderBottom: '1px solid rgba(255,255,255,0.1)',
            minHeight: '56px',
            gap: 'var(--space-2)',
          }}
        >
          {navOpen ? (
            <>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-2)', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                <span
                  style={{
                    fontSize: 'var(--font-size-md)',
                    fontWeight: 'var(--font-weight-bold)',
                    color: 'var(--color-white)',
                    fontFamily: 'var(--font-family-base)',
                    letterSpacing: '-0.01em',
                  }}
                >
                  Relay
                </span>
                <span
                  style={{
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 'var(--font-weight-regular)',
                    color: 'var(--color-nhs-light-blue)',
                    fontFamily: 'var(--font-family-base)',
                  }}
                >
                  : Demo
                </span>
              </div>
              <button
                onClick={() => setNavOpen(false)}
                aria-label="Collapse navigation"
                style={{
                  flexShrink: 0,
                  background: 'none',
                  border: 'none',
                  color: 'rgba(255,255,255,0.45)',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                <ChevronLeft size={16} />
              </button>
            </>
          ) : (
            <button
              onClick={() => setNavOpen(true)}
              aria-label="Expand navigation"
              style={{
                width: '32px',
                height: '32px',
                background: 'rgba(255,255,255,0.1)',
                border: 'none',
                borderRadius: 'var(--radius-md)',
                color: 'var(--color-white)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto',
              }}
            >
              <Menu size={16} />
            </button>
          )}
        </div>

        {/* Nav groups */}
        <nav style={{ flex: 1, overflowY: 'auto', padding: 'var(--space-2) 0', scrollbarWidth: 'none' }}>
          {NAV_SECTIONS.map((section, si) => {
            const sectionActive = section.items.some((i) => i.id === active)
            return (
              <div key={section.key} style={{ marginBottom: si < NAV_SECTIONS.length - 1 ? 'var(--space-1)' : 0 }}>
                {/* Section header */}
                {navOpen ? (
                  <div
                    style={{
                      padding: si === 0 ? 'var(--space-3) var(--space-4) var(--space-1)' : 'var(--space-4) var(--space-4) var(--space-1)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-2)',
                    }}
                  >
                    <span style={{ fontSize: '13px' }}>{section.icon}</span>
                    <span
                      style={{
                        fontSize: 'var(--font-size-xs)',
                        fontWeight: 'var(--font-weight-bold)',
                        color: sectionActive ? 'var(--color-white)' : 'rgba(255,255,255,0.5)',
                        fontFamily: 'var(--font-family-base)',
                        letterSpacing: '0.06em',
                        textTransform: 'uppercase',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {section.heading}
                    </span>
                  </div>
                ) : (
                  /* Collapsed: just a thin accent rule between groups */
                  si > 0 && (
                    <div
                      style={{
                        margin: 'var(--space-2) var(--space-3)',
                        height: '1px',
                        background: 'rgba(255,255,255,0.1)',
                      }}
                    />
                  )
                )}

                {/* Items */}
                {section.items.map((item) => {
                  const isActive = active === item.id
                  return (
                    <button
                      key={item.id}
                      onClick={() => navigate(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      title={!navOpen ? `${section.heading}: ${item.label}` : undefined}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-3)',
                        width: '100%',
                        padding: navOpen ? 'var(--space-2) var(--space-4) var(--space-2) var(--space-6)' : 'var(--space-3) var(--space-3)',
                        background: isActive ? 'rgba(255,255,255,0.12)' : 'transparent',
                        border: 'none',
                        borderLeft: isActive ? `3px solid ${section.accentColor}` : '3px solid transparent',
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'background 0.12s',
                        justifyContent: navOpen ? 'flex-start' : 'center',
                      }}
                    >
                      {/* Collapsed icon dot */}
                      {!navOpen && (
                        <span
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: 'var(--radius-full)',
                            background: isActive ? section.accentColor : 'rgba(255,255,255,0.25)',
                            display: 'block',
                            flexShrink: 0,
                          }}
                        />
                      )}
                      {navOpen && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', overflow: 'hidden' }}>
                          <span
                            style={{
                              fontSize: 'var(--font-size-sm)',
                              fontWeight: isActive ? 'var(--font-weight-semibold)' : 'var(--font-weight-regular)',
                              color: isActive ? 'var(--color-white)' : 'rgba(255,255,255,0.7)',
                              fontFamily: 'var(--font-family-base)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {item.label}
                          </span>
                          <span
                            style={{
                              fontSize: 'var(--font-size-xs)',
                              color: 'rgba(255,255,255,0.38)',
                              fontFamily: 'var(--font-family-base)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {item.tag}
                          </span>
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            )
          })}
        </nav>

        {/* Footer */}
        {navOpen && (
          <div
            style={{
              padding: 'var(--space-3) var(--space-4)',
              borderTop: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: 'var(--font-size-xs)',
                color: 'rgba(255,255,255,0.25)',
                fontFamily: 'var(--font-family-base)',
                lineHeight: 'var(--line-height-snug)',
              }}
            >
              Relay : Demo · July 2026
            </p>
          </div>
        )}
      </aside>

      {/* ── Main ────────────────────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>

        {/* Top bar */}
        <div
          style={{
            background: 'var(--color-white)',
            borderBottom: `var(--border-width-sm) solid var(--border-color-default)`,
            padding: '0 var(--space-6)',
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            flexShrink: 0,
            height: '56px',
          }}
        >
          {/* Section + screen breadcrumb */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flex: 1, overflow: 'hidden' }}>
            {/* Accent dot for current section */}
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: 'var(--radius-full)',
                background: currentSection.accentColor,
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontSize: 'var(--font-size-sm)',
                color: 'var(--color-grey-500)',
                fontFamily: 'var(--font-family-base)',
                whiteSpace: 'nowrap',
              }}
            >
              {currentSection.heading}
            </span>
            <span style={{ color: 'var(--color-grey-300)', fontSize: 'var(--font-size-sm)' }}>›</span>
            {inThread ? (
              <>
                <span
                  style={{
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-grey-500)',
                    fontFamily: 'var(--font-family-base)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {currentItem.label}
                </span>
                <span style={{ color: 'var(--color-grey-300)', fontSize: 'var(--font-size-sm)' }}>›</span>
                <span
                  style={{
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 'var(--font-weight-semibold)',
                    color: 'var(--color-grey-900)',
                    fontFamily: 'var(--font-family-base)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Amara Okafor
                </span>
              </>
            ) : (
              <span
                style={{
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: 'var(--font-weight-semibold)',
                  color: 'var(--color-grey-900)',
                  fontFamily: 'var(--font-family-base)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {currentItem.label}
              </span>
            )}
          </div>

          {/* Right: demo label */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexShrink: 0 }}>
            <span
              style={{
                padding: '3px var(--space-3)',
                borderRadius: 'var(--radius-full)',
                background: currentSection.accentColor + '18',
                color: currentSection.accentColor,
                fontSize: 'var(--font-size-xs)',
                fontWeight: 'var(--font-weight-semibold)',
                fontFamily: 'var(--font-family-base)',
                border: `1px solid ${currentSection.accentColor}44`,
                whiteSpace: 'nowrap',
              }}
            >
              {currentSection.heading}
            </span>
            <span
              style={{
                fontSize: 'var(--font-size-xs)',
                color: 'var(--color-grey-400)',
                fontFamily: 'var(--font-family-base)',
                whiteSpace: 'nowrap',
              }}
            >
              Relay : Demo
            </span>
          </div>
        </div>

        {/* Screen content */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {active === 'nurse-queue' && !patientThreadOpen && (
            <NurseQueue onOpenPatient={() => setPatientThreadOpen(true)} />
          )}
          {active === 'nurse-queue' && patientThreadOpen && (
            <PatientThread onBack={() => setPatientThreadOpen(false)} />
          )}
          {active === 'admin-dashboard' && <AdminDashboard />}
          {active === 'researcher-builder' && <ResearcherBuilder />}
          {active === 'content-comparison' && <ContentComparison />}
          {active === 'patient-sms' && <PatientSMS />}
          {active === 'video-call' && <VideoCall />}
          {active === 'appointment-letter' && <AppointmentLetter />}
        </div>
      </div>
    </div>
  )
}

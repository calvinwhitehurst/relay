/**
 * The designer's app shell, ported from `Figma Build V2/src/App.tsx`.
 *
 * The chrome is hers and is left as she drew it. Two changes, both structural
 * rather than visual:
 *
 *   Screen switching was `useState`; it is routing now, so every screen has a
 *   URL and a sandbox session can be shared as a link. Nav items are <Link>s
 *   rather than buttons, which also makes them openable in a new tab and
 *   announced as navigation rather than as an action.
 *
 *   The screen it rendered by conditional is `children`, so each route supplies
 *   its own server-rendered content.
 */
'use client'

import type { ReactNode } from 'react'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import RelayLogo from '@/components/RelayLogo'
import { ChevronLeft, Menu } from 'lucide-react'

// ── Screen types ──────────────────────────────────────────────────────────────

export type Screen =
  | 'nurse-queue'
  | 'admin-dashboard'
  | 'researcher-builder'
  | 'content-comparison'
  | 'patient-sms'
  | 'video-call'
  | 'appointment-letter'
  | 'ladder'
  | 'correction'
  | 'renditions'

/** Route per screen. The ids stay hers so the nav data is untouched. */
export const ROUTES: Record<Screen, string> = {
  'nurse-queue': '/demo/queue',
  'admin-dashboard': '/demo/admin',
  'researcher-builder': '/demo/researcher',
  'content-comparison': '/demo/comparison',
  'patient-sms': '/demo/thread',
  'video-call': '/demo/video',
  'appointment-letter': '/demo/letter',
  ladder: '/demo/ladder',
  correction: '/demo/correction',
  renditions: '/demo/renditions',
}

// ── Nav structure ─────────────────────────────────────────────────────────────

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
  accentBg: string
  dot: string
  items: NavItem[]
}

const NAV_SECTIONS: NavSection[] = [
  {
    key: 'nurse',
    heading: 'Nurse Demo',
    subheading: 'Clinical escalation workflow',
    accentColor: 'var(--color-nhs-light-blue)',
    accentBg: 'rgba(65,182,230,0.15)',
    dot: '#41b6e6',
    items: [
      { id: 'nurse-queue', label: 'Escalation queue', tag: 'Mobile · Drills into patient thread' },
    ],
  },
  {
    key: 'admin',
    heading: 'Admin Demo',
    subheading: 'Evidence and compliance reporting',
    accentColor: '#b39ddb',
    accentBg: 'rgba(179,157,219,0.15)',
    dot: '#b39ddb',
    items: [
      { id: 'admin-dashboard', label: 'Feedback dashboard', tag: 'Desktop' },
    ],
  },
  {
    key: 'researcher',
    heading: 'Researcher Demo',
    subheading: 'Multi-format instrument authoring',
    accentColor: '#69d49b',
    accentBg: 'rgba(105,212,155,0.15)',
    dot: '#69d49b',
    items: [
      { id: 'researcher-builder', label: 'Instrument builder', tag: 'Desktop · Coming soon' },
    ],
  },
  {
    key: 'content',
    heading: 'Content Designer',
    subheading: 'Version QA and accessibility review',
    accentColor: '#ffd699',
    accentBg: 'rgba(255,214,153,0.15)',
    dot: '#ffd699',
    items: [
      { id: 'content-comparison', label: 'Content comparison', tag: 'Desktop' },
    ],
  },
  {
    key: 'patient',
    heading: 'Patient Communication',
    subheading: 'What patients actually receive',
    accentColor: '#91bae6',
    accentBg: 'rgba(145,186,230,0.15)',
    dot: '#91bae6',
    items: [
      { id: 'patient-sms', label: 'SMS conversation', tag: 'Phone mockup' },
      { id: 'video-call', label: 'Video call', tag: 'Tablet · BSL interpreter' },
      { id: 'appointment-letter', label: 'Appointment letter', tag: 'Print · Bengali large print' },
    ],
  },
  {
    key: 'engine',
    heading: 'The engine',
    subheading: 'Screens with no design yet — logic made visible',
    accentColor: '#ffab91',
    accentBg: 'rgba(255,171,145,0.15)',
    dot: '#ffab91',
    items: [
      { id: 'renditions', label: 'Renditions and gate', tag: 'Desktop · Live pipeline' },
      { id: 'ladder', label: 'Channel ladder', tag: 'Desktop · Clock control' },
      { id: 'correction', label: 'Correction console', tag: 'Desktop · Clock control' },
    ],
  },
]

const ALL_ITEMS: NavItem[] = NAV_SECTIONS.flatMap((s) => s.items)

function sectionForScreen(id: Screen): NavSection {
  return NAV_SECTIONS.find((s) => s.items.some((i) => i.id === id)) ?? NAV_SECTIONS[0]!
}

// ── App ───────────────────────────────────────────────────────────────────────

export default function Shell({ children }: { children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(true)

  /**
   * The active screen comes from the pathname.
   *
   * This was passed down from the layout via a header set in middleware, which
   * silently did not arrive — every route highlighted the admin dashboard and
   * nothing failed. The shell is already a client component, so reading the
   * pathname here removes both the middleware and the failure mode.
   */
  const pathname = usePathname()
  const active: Screen =
    (Object.entries(ROUTES).find(([, route]) => route === pathname)?.[0] as Screen) ??
    'admin-dashboard'


  const currentItem = ALL_ITEMS.find((i) => i.id === active) ?? ALL_ITEMS[0]!
  const currentSection = sectionForScreen(active)
  const inThread = false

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
          width: navOpen ? '256px' : '60px',
          flexShrink: 0,
          /* Rich dark navy that gives depth without being black */
          background: 'linear-gradient(180deg, #002060 0%, #003087 100%)',
          display: 'flex',
          flexDirection: 'column',
          transition: 'width 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
          overflow: 'hidden',
          zIndex: 10,
          boxShadow: '2px 0 12px rgba(0,0,0,0.18)',
        }}
      >
        {/* ── Logo area ── */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: navOpen ? 'space-between' : 'center',
            padding: navOpen ? 'var(--space-4) var(--space-4)' : 'var(--space-4) var(--space-2)',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            minHeight: '64px',
            gap: 'var(--space-2)',
          }}
        >
          {navOpen ? (
            <>
              <RelayLogo variant="full" on="dark" size="sm" />
              <button
                onClick={() => setNavOpen(false)}
                aria-label="Collapse navigation"
                style={{
                  flexShrink: 0,
                  background: 'rgba(255,255,255,0.07)',
                  border: 'none',
                  color: 'rgba(255,255,255,0.5)',
                  cursor: 'pointer',
                  padding: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 'var(--radius-md)',
                  transition: 'background 0.12s, color 0.12s',
                }}
              >
                <ChevronLeft size={15} />
              </button>
            </>
          ) : (
            <button
              onClick={() => setNavOpen(true)}
              aria-label="Expand navigation"
              title="Relay : Demo"
              style={{
                width: '36px',
                height: '36px',
                background: 'rgba(255,255,255,0.1)',
                border: 'none',
                borderRadius: 'var(--radius-lg)',
                color: 'var(--color-white)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Menu size={16} />
            </button>
          )}
        </div>

        {/* ── Nav groups ── */}
        <nav
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: 'var(--space-3) 0 var(--space-2)',
            scrollbarWidth: 'none',
          }}
        >
          {NAV_SECTIONS.map((section, si) => {
            const sectionActive = section.items.some((i) => i.id === active)
            return (
              <div
                key={section.key}
                style={{ marginBottom: si < NAV_SECTIONS.length - 1 ? 'var(--space-2)' : 0 }}
              >
                {/* Section label (expanded) */}
                {navOpen ? (
                  <div
                    style={{
                      padding: si === 0
                        ? 'var(--space-1) var(--space-4) var(--space-1)'
                        : 'var(--space-3) var(--space-4) var(--space-1)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-2)',
                    }}
                  >
                    {/* Accent dash before section heading */}
                    <span
                      style={{
                        display: 'block',
                        width: '12px',
                        height: '2px',
                        borderRadius: '1px',
                        background: sectionActive ? section.dot : 'rgba(255,255,255,0.18)',
                        flexShrink: 0,
                        transition: 'background 0.15s',
                      }}
                    />
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        color: sectionActive ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.38)',
                        fontFamily: 'var(--font-family-base)',
                        letterSpacing: '0.08em',
                        textTransform: 'uppercase',
                        whiteSpace: 'nowrap',
                        transition: 'color 0.15s',
                      }}
                    >
                      {section.heading}
                    </span>
                  </div>
                ) : (
                  si > 0 && (
                    <div
                      style={{
                        margin: 'var(--space-2) var(--space-3)',
                        height: '1px',
                        background: 'rgba(255,255,255,0.07)',
                      }}
                    />
                  )
                )}

                {/* Items */}
                {section.items.map((item) => {
                  const isActive = active === item.id
                  return (
                    <Link
                      key={item.id}
                      href={ROUTES[item.id]}
                      aria-current={isActive ? 'page' : undefined}
                      title={!navOpen ? `${section.heading}: ${item.label}` : undefined}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-3)',
                        width: '100%',
                        padding: navOpen
                          ? 'var(--space-2) var(--space-4) var(--space-2) var(--space-5)'
                          : 'var(--space-3) 0',
                        background: isActive ? section.accentBg : 'transparent',
                        border: 'none',
                        borderLeft: isActive
                          ? `3px solid ${section.dot}`
                          : '3px solid transparent',
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'background 0.12s',
                        justifyContent: navOpen ? 'flex-start' : 'center',
                      }}
                    >
                      {/* Collapsed: accent dot */}
                      {!navOpen && (
                        <span
                          style={{
                            width: '7px',
                            height: '7px',
                            borderRadius: 'var(--radius-full)',
                            background: isActive ? section.dot : 'rgba(255,255,255,0.2)',
                            display: 'block',
                            flexShrink: 0,
                            transition: 'background 0.15s',
                          }}
                        />
                      )}

                      {navOpen && (
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '1px',
                            overflow: 'hidden',
                          }}
                        >
                          <span
                            style={{
                              fontSize: 'var(--font-size-sm)',
                              fontWeight: isActive ? 600 : 400,
                              color: isActive
                                ? section.accentColor
                                : 'rgba(255,255,255,0.72)',
                              fontFamily: 'var(--font-family-base)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              transition: 'color 0.12s',
                            }}
                          >
                            {item.label}
                          </span>
                          <span
                            style={{
                              fontSize: '11px',
                              color: 'rgba(255,255,255,0.28)',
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
                    </Link>
                  )
                })}
              </div>
            )
          })}
        </nav>

        {/* ── Sidebar footer ── */}
        {navOpen && (
          <div
            style={{
              padding: 'var(--space-3) var(--space-4)',
              borderTop: '1px solid rgba(255,255,255,0.07)',
            }}
          >
            {/* GDS compliance note */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                marginBottom: 'var(--space-2)',
              }}
            >
              {/* Small "GDS" compliance mark */}
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '2px 6px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(255,255,255,0.06)',
                  fontSize: '9px',
                  fontWeight: 700,
                  color: 'rgba(255,255,255,0.35)',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  fontFamily: 'var(--font-family-base)',
                  whiteSpace: 'nowrap',
                }}
              >
                GDS aligned
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '2px 6px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(255,255,255,0.06)',
                  fontSize: '9px',
                  fontWeight: 700,
                  color: 'rgba(255,255,255,0.35)',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  fontFamily: 'var(--font-family-base)',
                  whiteSpace: 'nowrap',
                }}
              >
                WCAG 2.2 AA
              </span>
            </div>
            <p
              style={{
                margin: 0,
                fontSize: '10px',
                color: 'rgba(255,255,255,0.2)',
                fontFamily: 'var(--font-family-base)',
                lineHeight: 'var(--line-height-snug)',
              }}
            >
              Relay : Demo · August 2026
            </p>
          </div>
        )}
      </aside>

      {/* ── Main ────────────────────────────────────────────────────────────── */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          minWidth: 0,
        }}
      >
        {/* ── Top bar ── */}
        <div
          style={{
            background: 'var(--color-white)',
            borderBottom: `1px solid var(--border-color-default)`,
            padding: '0 var(--space-6)',
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            flexShrink: 0,
            height: '64px',
            /* Subtle top accent line matching active section */
            boxShadow: `inset 0 -1px 0 var(--border-color-default), inset 0 3px 0 ${currentSection.dot}`,
          }}
        >
          {/* Breadcrumb */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              flex: 1,
              overflow: 'hidden',
            }}
          >
            <span
              style={{
                fontSize: 'var(--font-size-xs)',
                color: 'var(--color-grey-400)',
                fontFamily: 'var(--font-family-base)',
                whiteSpace: 'nowrap',
              }}
            >
              {currentSection.heading}
            </span>
            <span style={{ color: 'var(--color-grey-300)', fontSize: 'var(--font-size-sm)', lineHeight: 1 }}>
              /
            </span>
            {inThread ? (
              <>
                <span
                  style={{
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--color-grey-500)',
                    fontFamily: 'var(--font-family-base)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {currentItem.label}
                </span>
                <span style={{ color: 'var(--color-grey-300)', fontSize: 'var(--font-size-sm)', lineHeight: 1 }}>
                  /
                </span>
                <span
                  style={{
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 600,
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
                  fontWeight: 600,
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

          {/* Right: section pill + logo inline */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-3)',
              flexShrink: 0,
            }}
          >
            {/* Section chip */}
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px var(--space-3)',
                borderRadius: 'var(--radius-full)',
                background: `${currentSection.dot}1a`,
                border: `1px solid ${currentSection.dot}55`,
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--color-grey-700)',
                fontFamily: 'var(--font-family-base)',
                whiteSpace: 'nowrap',
              }}
            >
              {/* Accent dot */}
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background: currentSection.dot,
                  flexShrink: 0,
                }}
              />
              {currentSection.heading}
            </span>

            {/* Inline logo (desktop only) */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                paddingLeft: 'var(--space-3)',
                borderLeft: '1px solid var(--border-color-default)',
              }}
            >
              <RelayLogo variant="inline" on="light" size="sm" />
            </div>
          </div>
        </div>

        {/* ── Screen content ── */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {children}
        </div>
      </div>
    </div>
  )
}

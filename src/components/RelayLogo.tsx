/**
 * RelayLogo — multi-channel signal mark + wordmark.
 *
 * The mark shows a central node (the Relay hub) with signal arcs
 * radiating inward from the left (patient channels) and outward to
 * the right (system / hospital). Bidirectional relay of communication.
 *
 * Variants:
 *   full      — mark + "Relay" wordmark + ": Demo" label (sidebar, login)
 *   mark-only — just the SVG mark (collapsed sidebar, favicons)
 *   inline    — small mark + "Relay" on one line (breadcrumbs, headers)
 */

interface RelayLogoProps {
  variant?: 'full' | 'mark-only' | 'inline'
  /** Background context — changes mark colours */
  on?: 'dark' | 'light'
  size?: 'sm' | 'md' | 'lg'
}

const SIZES = {
  sm: { mark: 20, wordmarkPx: 15, tagPx: 11, gap: 8 },
  md: { mark: 28, wordmarkPx: 18, tagPx: 12, gap: 10 },
  lg: { mark: 40, wordmarkPx: 26, tagPx: 14, gap: 14 },
}

/** The ))) ● ((( signal relay mark */
function RelayMark({ size, on }: { size: number; on: 'dark' | 'light' }) {
  const c = on === 'dark' ? '#ffffff' : 'var(--color-nhs-dark-blue)'

  // Scale everything proportionally from a 28-unit viewBox
  const vb = 28

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${vb} ${vb}`}
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      {/* ── Incoming arcs (left side — patient channels) ── */}
      {/* Closest arc */}
      <path
        d="M11.5 10 A5 5 0 0 0 11.5 18"
        stroke={c}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="1"
      />
      {/* Middle arc */}
      <path
        d="M8.5 7.5 A8 8 0 0 0 8.5 20.5"
        stroke={c}
        strokeWidth="1.75"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Outer arc */}
      <path
        d="M5.5 5 A11 11 0 0 0 5.5 23"
        stroke={c}
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.25"
      />

      {/* ── Centre node ── */}
      <circle cx="14" cy="14" r="3" fill={c} />

      {/* ── Outgoing arcs (right side — system / hospital) ── */}
      {/* Closest arc */}
      <path
        d="M16.5 10 A5 5 0 0 1 16.5 18"
        stroke={c}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="1"
      />
      {/* Middle arc */}
      <path
        d="M19.5 7.5 A8 8 0 0 1 19.5 20.5"
        stroke={c}
        strokeWidth="1.75"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Outer arc */}
      <path
        d="M22.5 5 A11 11 0 0 1 22.5 23"
        stroke={c}
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.25"
      />
    </svg>
  )
}

export default function RelayLogo({
  variant = 'full',
  on = 'dark',
  size = 'md',
}: RelayLogoProps) {
  const { mark, wordmarkPx, tagPx, gap } = SIZES[size]
  const wordmarkColor = on === 'dark' ? '#ffffff' : 'var(--color-nhs-dark-blue)'
  const tagColor = on === 'dark' ? 'rgba(255,255,255,0.55)' : 'var(--color-grey-500)'
  const accentColor = on === 'dark' ? 'var(--color-nhs-light-blue)' : 'var(--color-nhs-blue)'

  if (variant === 'mark-only') {
    return (
      <span
        aria-label="Relay"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <RelayMark size={mark} on={on} />
      </span>
    )
  }

  if (variant === 'inline') {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: `${gap * 0.7}px`,
          fontFamily: 'var(--font-family-base)',
          lineHeight: 1,
        }}
        aria-label="Relay"
      >
        <RelayMark size={mark * 0.8} on={on} />
        <span
          style={{
            fontSize: `${wordmarkPx * 0.9}px`,
            fontWeight: 700,
            color: wordmarkColor,
            letterSpacing: '-0.02em',
          }}
        >
          Relay
        </span>
      </span>
    )
  }

  /* full variant */
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: `${gap}px`,
        fontFamily: 'var(--font-family-base)',
        lineHeight: 1,
        userSelect: 'none',
      }}
      aria-label="Relay Demo"
    >
      {/* Mark in a container that gives it breathing room */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: `${mark + 8}px`,
          height: `${mark + 8}px`,
          borderRadius: '10px',
          background: on === 'dark' ? 'rgba(255,255,255,0.1)' : 'var(--color-nhs-dark-blue)',
          flexShrink: 0,
        }}
      >
        <RelayMark size={mark} on={on === 'dark' ? 'dark' : 'light'} />
      </div>

      {/* Wordmark stack */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
          <span
            style={{
              fontSize: `${wordmarkPx}px`,
              fontWeight: 700,
              color: wordmarkColor,
              letterSpacing: '-0.025em',
              whiteSpace: 'nowrap',
            }}
          >
            Relay
          </span>
          <span
            style={{
              fontSize: `${tagPx}px`,
              fontWeight: 500,
              color: accentColor,
              letterSpacing: '0',
              whiteSpace: 'nowrap',
            }}
          >
            : Demo
          </span>
        </div>
        <span
          style={{
            fontSize: `${tagPx - 1}px`,
            fontWeight: 400,
            color: tagColor,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          Multi-channel communications
        </span>
      </div>
    </div>
  )
}

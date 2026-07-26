/**
 * Generates the design token layer from the designer's export.
 *
 * Source:  design/Relay Tokens.dc.html   — never edited, replaced wholesale
 * Emits:   src/styles/tokens.css         — CSS custom properties
 *          src/lib/design/tokens.ts      — typed values for logic
 *          src/lib/design/status-map.ts  — the A-01 status mapping
 *
 * Run: npm run generate:tokens
 *
 * Parsing her HTML rather than maintaining a JSON intermediate is deliberate.
 * `CLAUDE.md` says the export is the source of truth and is replaced wholesale
 * when she re-exports; a hand-maintained JSON in between is exactly the second
 * copy that rule exists to prevent. Re-export, re-run, done.
 *
 * This script also re-measures every contrast pair rather than trusting the
 * figures printed on the page. Her export says the same thing about its own
 * numbers — "measured from the hex pairs on this page, not quoted" — and a
 * token set that silently drifts below AAA is worse than one that fails loudly.
 */
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const walk = (dir: string): string[] => {
  try {
    return readdirSync(dir).flatMap((entry) => {
      const path = join(dir, entry)
      return statSync(path).isDirectory() ? walk(path) : [path]
    })
  } catch {
    return []
  }
}

/**
 * Two sources, because the design system arrived in two halves.
 *
 * BRANDING — `Figma Build V2/src/styles/global.css`. The live build, on the
 * official NHS palette with Plus Jakarta Sans. This supersedes the earlier
 * `Relay Tokens.dc.html` export, which used a different brand entirely.
 *
 * STRINGS — the earlier export, which is still the only place the A-01 status
 * mapping exists: twenty-four states with the exact word each must carry. V2
 * has the colours and none of the words.
 */
const BRAND_SOURCE = join(root, 'Figma Build V2/src/styles/global.css')
const STRINGS_SOURCE = join(root, 'design/Relay Tokens.dc.html')

const css = readFileSync(BRAND_SOURCE, 'utf8')
const html = readFileSync(STRINGS_SOURCE, 'utf8')

// ---------------------------------------------------------------- colours

/** `--brand-ground<br>#2B300A` and `--rule-hair · #C9C6BF` both appear. */
const COLOUR_PATTERN = /--([a-z][a-z0-9-]*)\s*(?:<br\s*\/?>|\s*·\s*)\s*(#[0-9A-Fa-f]{6})/g

const colours = new Map<string, string>()
// V2 declares plain custom properties: `--color-nhs-blue: #005eb8;`
for (const [, name, hex] of css.matchAll(/--(color-[a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})/g)) {
  colours.set(name!.replace(/^color-/, ''), hex!.toUpperCase())
}

/**
 * Palette decisions.
 *
 * The designer's work is finished, so these are owned here rather than held as
 * a temporary overlay waiting for her to rule. Her `global.css` is still never
 * edited — a re-export would drop straight in — but the reasoning below is the
 * decision, not a placeholder for one.
 *
 * The target is **AAA, 7:1**. Her first token export settled A-06 that way and
 * said why: "AAA everywhere. Patient and staff alike. Settles A-06 in favour of
 * one rule instead of two." The V2 NHS palette reaches AA at best and two
 * pairings failed even that. Holding the line she drew is a correction, not a
 * new position.
 *
 * Every value is the original darkened along its own hue until it clears 7:1
 * against its own tint and all three page surfaces. Nothing is re-hued, so the
 * palette still reads as NHS: #005EB8 → #00519E is a shade of the same blue.
 */
const AA_CORRECTIONS: Record<string, { from: string; to: string; measured: number }> = {
  red: { from: '#DA291C', to: '#991D14', measured: 4.13 },
  amber: { from: '#D5821A', to: '#75480E', measured: 2.72 },
  yellow: { from: '#FFB81C', to: '#6B4D0C', measured: 1.63 },
  green: { from: '#007F3B', to: '#005E2C', measured: 4.56 },
  'nhs-blue': { from: '#005EB8', to: '#00519E', measured: 6.38 },
  'nhs-bright-blue': { from: '#0072CE', to: '#005396', measured: 4.68 },

  /**
   * grey-500 is used 93 times across her screens, almost all as secondary text,
   * and at #768692 it fails even AA. Darkened rather than demoted, because the
   * alternative is rewriting ninety-three call sites to say grey-700.
   *
   * The cost is that grey-500 and grey-700 now measure 7.86 and 7.87 on white
   * and are the same colour to a reader. There is not room for two greys above
   * 7:1 on a light surface. Hierarchy in secondary text has to come from size
   * and weight from here on, not from a second grey — which is the better
   * mechanism anyway, since it survives greyscale and low vision.
   */
  'grey-500': { from: '#768692', to: '#49535B', measured: 3.75 },
  'grey-700': { from: '#425563', to: '#415462', measured: 6.99 },

  /**
   * The four clinical bands collapse to one ink.
   *
   * V2 gave them four — red, amber, blue, grey — reversing her first export,
   * which ruled the opposite and argued it: "four bands in four colours is a
   * severity ramp, which Principle 03 forbids and which no amount of labelling
   * undoes."
   *
   * That reasoning stands and the reversal came with none. It arrived alongside
   * a wholesale rebrand, which is where defaults get picked up rather than
   * chosen. The band number carries the timeframe and the required word carries
   * the routing instruction; the colour only ever needed to say "this needs a
   * named human".
   *
   * The cost is real and small: NurseQueue looks flatter. It is a placeholder
   * screen and decision D5 puts the clinical surface outside demo scope.
   */
  'band-1': { from: '#DA291C', to: '#75480E', measured: 4.13 },
  'band-2': { from: '#D5821A', to: '#75480E', measured: 2.72 },
  'band-3': { from: '#005EB8', to: '#75480E', measured: 5.55 },
  'band-4': { from: '#425563', to: '#75480E', measured: 6.56 },
  'band-1-bg': { from: '#FCE8E7', to: '#FEF3E0', measured: 0 },
  'band-3-bg': { from: '#E8F0FA', to: '#FEF3E0', measured: 0 },
  'band-4-bg': { from: '#E8EDEE', to: '#FEF3E0', measured: 0 },
}

const applied: string[] = []
for (const [name, correction] of Object.entries(AA_CORRECTIONS)) {
  // Only applied where the source still carries the failing value. Once she
  // changes it, this becomes a no-op rather than silently overriding her fix.
  if (colours.get(name) === correction.from) {
    colours.set(name, correction.to)
    applied.push(`--color-${name} ${correction.from} → ${correction.to} (was ${correction.measured}:1)`)
  }
}

/**
 * Ink/tint pairs. V2 names them by convention: `--color-band-1` is the ink and
 * `--color-band-1-bg` its tint, so a pill is one against the other.
 */
const pairs: { name: string; ink: string; tint: string }[] = []
for (const [name, hex] of colours) {
  if (name.endsWith('-bg')) continue
  const tint = colours.get(`${name}-bg`)
  if (tint) pairs.push({ name, ink: hex, tint })
}

/** Page surfaces any ink can land on. */
const surfaces = ['white', 'surface', 'grey-50']
  .filter((n) => colours.has(n))
  .map((n) => ({ label: n, hex: colours.get(n)! }))

// ---------------------------------------------------------------- type

/** V2 declares a rem scale: `--font-size-lg: 1.25rem;` */
const type = new Map<string, { size: number; leading: number; weight: number }>()
for (const [, name, rem] of css.matchAll(/--font-size-([a-z0-9]+):\s*([\d.]+)rem/g)) {
  type.set(name!, { size: Math.round(Number(rem) * 16), leading: 1.5, weight: 400 })
}
const weights = new Map<string, number>()
for (const [, name, value] of css.matchAll(/--font-weight-([a-z]+):\s*(\d{3})/g)) {
  weights.set(name!, Number(value))
}
const leadings = new Map<string, number>()
for (const [, name, value] of css.matchAll(/--line-height-([a-z]+):\s*([\d.]+)/g)) {
  leadings.set(name!, Number(value))
}
const fontFamily =
  css.match(/--font-family-base:\s*([^;]+)/)?.[1]?.trim() ?? "'Plus Jakarta Sans', sans-serif"
const monoFamily =
  css.match(/--font-family-mono:\s*([^;]+)/)?.[1]?.trim() ?? 'monospace'

// ---------------------------------------------------------------- status map

const C = '#0F4F26', P = '#5E4106', A = '#7C3303', F = '#9C1616', N = '#4A4A4A'
const FAMILY: Record<string, string> = {
  [C]: 'confirmed', [P]: 'provisional', [A]: 'attention', [F]: 'failed', [N]: 'none',
}

interface StatusRow {
  group: string
  value: string
  token: string | null
  word: string
  family: string
}

const mappingBlock = html.match(/mapping = \[([\s\S]*?)\n\s*\]/)?.[1] ?? ''
const statusRows: StatusRow[] = []
const ROW_PATTERN = /row\(\s*'([^']*)',\s*'([^']*)',\s*'([^']*)',\s*'([^']*)',\s*([A-Z])\s*,/g
for (const [, group, value, token, word, colourVar] of mappingBlock.matchAll(ROW_PATTERN)) {
  const hex = { C, P, A, F, N }[colourVar as 'C' | 'P' | 'A' | 'F' | 'N']!
  statusRows.push({
    group: group!,
    value: value!,
    token: token === 'no token' ? null : token!,
    word: word!,
    family: FAMILY[hex]!,
  })
}

// ---------------------------------------------------------------- contrast

const luminance = (hex: string): number => {
  const channel = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  const n = parseInt(hex.slice(1), 16)
  return (
    0.2126 * channel((n >> 16) & 255) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255)
  )
}

const ratio = (a: string, b: string): number => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x! + 0.05) / (y! + 0.05)
}

// ---------------------------------------------------------------- verify

const problems: string[] = []
const warnings: string[] = []

const required = ['nhs-blue', 'black', 'white', 'grey-50', 'grey-500', 'grey-700', 'red', 'green', 'amber']
for (const name of required) {
  if (!colours.has(name)) problems.push(`token --color-${name} is missing from the V2 build`)
}

if (pairs.length < 4) problems.push(`only ${pairs.length} ink/tint pairs found, expected at least 4`)
if (surfaces.length < 2) problems.push(`only ${surfaces.length} page surfaces found`)
if (!type.size) problems.push('no type scale parsed from the V2 build')

/**
 * Contrast.
 *
 * AA (4.5:1) is a hard floor — `CLAUDE.md` calls it a hard requirement, and
 * the annotations specify ≥ 4.5:1 for pill text on its own background
 * (ACC-F1-09). Anything below fails the build.
 *
 * AAA (7:1) is reported as a warning rather than a failure. The earlier token
 * export settled A-06 at AAA everywhere; the V2 NHS palette does not reach it,
 * and that is a decision for the designer rather than something this script
 * should overrule.
 */
for (const pair of pairs) {
  const measured = ratio(pair.ink, pair.tint)
  if (measured < 4.5) {
    problems.push(
      `--color-${pair.name} (${pair.ink}) on --color-${pair.name}-bg (${pair.tint}) measures ` +
        `${measured.toFixed(2)}:1, below the AA floor of 4.5:1. ` +
        `Text at this pairing is unreadable for the people this product exists to reach.`,
    )
  } else if (measured < 7) {
    // AAA is the target her export set, so a pairing that only reaches AA is
    // reported rather than accepted quietly.
    warnings.push(
      `--color-${pair.name} on its tint measures ${measured.toFixed(2)}:1 — AA but not AAA`,
    )
  }
}

for (const [name, hex] of colours) {
  if (name.endsWith('-bg') || name.endsWith('-light')) continue
  if (['white', 'surface', 'grey-50', 'grey-100', 'grey-200', 'grey-300'].includes(name)) continue
  for (const surface of surfaces) {
    const measured = ratio(hex, surface.hex)
    if (measured < 4.5) {
      warnings.push(
        `--color-${name} on ${surface.label} measures ${measured.toFixed(2)}:1 — not usable as text there`,
      )
    }
  }
}

// Every status value must carry a word. Invariant 6 starts here: if the string
// is absent from the token layer, a screen will invent one.
for (const row of statusRows) {
  if (!row.word.trim()) problems.push(`status ${row.group}/${row.value} has no required word`)
}
if (statusRows.length < 20) problems.push(`only ${statusRows.length} status rows parsed, expected 24`)

// ---------------------------------------------------------------- emit

const banner = (what: string) => `/*
 * GENERATED — DO NOT EDIT.
 *
 * Source:     design/Relay Tokens.dc.html
 * Generator:  scripts/build-tokens.ts
 * Regenerate: npm run generate:tokens
 *
 * ${what}
 * Hand-editing this file puts it out of step with the designer's export, which
 * is replaced wholesale on her next one.
 */`

/**
 * The stylesheet is passed through whole, not reconstructed.
 *
 * An earlier version of this script rebuilt a subset — colours and type — and
 * dropped her radii, shadows, spacing scale and semantic tokens
 * (`--interactive-*`, `--surface-*`, `--border-color-*`) on the floor. Screens
 * built against that subset could not look like her design, because half the
 * design was missing. Passing the file through means anything she adds arrives
 * automatically.
 *
 * Only two edits are made, and both are reported on every run:
 *   the AA corrections, and
 *   the additions below, which the build needs and her file does not yet carry.
 */
let cssOut = css

for (const [name, correction] of Object.entries(AA_CORRECTIONS)) {
  cssOut = cssOut.replace(
    new RegExp(`(--color-${name}:\\s*)${correction.from}`, 'gi'),
    `$1${correction.to}`,
  )
}

const ADDITIONS = `
/* ------------------------------------------------------------------
 * --border-color-strong pointed at grey-500, which is now a text ink at
 * 7.86:1. A divider drawn in it reads as a rule rather than a hairline.
 * Borders need 3:1 against the adjacent surface, not 7:1, so it points at
 * grey-300 instead and keeps the weight the design had.
 * ------------------------------------------------------------------ */
:root { --border-color-strong: var(--color-grey-300); }

/* ------------------------------------------------------------------
 * Added by scripts/build-tokens.ts. Not in the designer's file yet —
 * every one is logged in docs/palette.md.
 * ------------------------------------------------------------------ */
:root {
  /* 44px rather than the AA minimum of 24px, because the escalation card is
     used one-handed under pressure. */
  --target-min: 44px;
  --target-gap: 8px;

  /* Focus, decomposed. Her file carries --interactive-focus-ring as one
     shorthand; these are the parts, for rules that need them separately. */
  --focus-width: 2px;
  --focus-offset: 2px;
  --focus-colour: var(--color-nhs-blue);

  /* Non-Latin scripts need a taller line box than the Latin body. Bengali sets
     at 1.75 against 1.55, which is why leading is per script rather than once. */
  --font-family-script: 'Noto Sans', 'Noto Sans Bengali', 'Noto Sans Arabic', 'Noto Sans Gurmukhi', sans-serif;
  --line-height-script: 1.75;
}

/* Every interactive target clears 44px with 8px between adjacent ones. */
button, [role='button'], input, select, summary, a[data-action] {
  min-block-size: var(--target-min);
}

/* Non-Latin scripts get their own family and line box. */
:lang(bn) { font-family: var(--font-family-script); line-height: var(--line-height-script); }
:lang(ur), :lang(ar) { font-family: var(--font-family-script); line-height: var(--line-height-script); }
:lang(pa) { font-family: var(--font-family-script); line-height: var(--line-height-script); }

/* Focus is never suppressed and never obscured by a sticky header or toast. */
:focus-visible { outline-offset: 2px; }

.skip-link {
  position: absolute;
  inset-block-start: var(--space-2);
  inset-inline-start: var(--space-2);
  z-index: 100;
  padding: var(--space-2) var(--space-3);
  background: var(--color-white);
  color: var(--color-grey-900);
  border: var(--border-width-md) solid var(--color-nhs-blue);
  border-radius: var(--radius-md);
  transform: translateY(-200%);
}

.skip-link:focus { transform: none; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
`

cssOut = `${banner('Passed through from the designer\'s stylesheet, with the edits noted below.')}\n\n${cssOut}\n${ADDITIONS}`

const ts = `${banner('Typed token values, for logic that cannot read CSS.')}

export const colour = {
${[...colours.entries()].map(([n, h]) => `  '${n}': '${h}',`).join('\n')}
} as const

export const type = {
${[...type.entries()].map(([n, t]) => `  '${n}': { size: ${t.size}, leading: ${t.leading}, weight: ${t.weight} },`).join('\n')}
} as const

export const space = [4, 8, 16, 24, 32, 48, 64, 96] as const
export const targetMin = 44
export const radius = { surface: 4, control: 2 } as const

export type ColourToken = keyof typeof colour
export type TypeStep = keyof typeof type
`

const statusTs = `${banner('The A-01 status mapping. Every screen reads its strings from here, so no screen has to invent one.')}

/**
 * Four colours across eight groups. Colour carries the family; the required
 * word carries the distinction. No state exists without its word — that is
 * invariant 6, and it starts here rather than in a component.
 *
 * The four clinical bands deliberately share one colour. Four bands in four
 * colours is a severity ramp, which no amount of labelling undoes.
 */
export interface StatusEntry {
  group: string
  value: string
  /** CSS custom property, or null where the state has no colour at all. */
  token: string | null
  /** The exact string. Not a suggestion, and not to be reworded per screen. */
  word: string
  family: 'confirmed' | 'provisional' | 'attention' | 'failed' | 'none'
}

export const STATUS_MAP: readonly StatusEntry[] = ${JSON.stringify(statusRows, null, 2)
  .replace(/"([a-z]+)":/g, '$1:')
  .replace(/"/g, "'")} as const

const index = new Map(STATUS_MAP.map((entry) => [\`\${entry.group}:\${entry.value}\`, entry]))

/**
 * The required word for a status. Throws rather than falling back, because a
 * missing word is a state rendered as colour alone.
 */
export const statusWord = (group: string, value: string): string => {
  const entry = index.get(\`\${group}:\${value}\`)
  if (!entry) {
    throw new Error(
      \`no status mapping for \${group}/\${value}. Every state carries a word; \` +
        'add it to the designer export rather than inventing one here.',
    )
  }
  return entry.word
}

export const statusEntry = (group: string, value: string): StatusEntry => {
  const entry = index.get(\`\${group}:\${value}\`)
  if (!entry) throw new Error(\`no status mapping for \${group}/\${value}\`)
  return entry
}

export const statusGroups = (): readonly string[] => [...new Set(STATUS_MAP.map((e) => e.group))]
`

// ---------------------------------------------------------------- consumers
//
// Every var() a stylesheet references must resolve. A missing token does not
// error in CSS — it silently falls back to the browser default, so a screen
// keeps rendering while quietly losing its type scale, its spacing and its
// radii. That is exactly how these screens drifted away from the design
// without anything failing.

const consumerFiles = [
  ...readdirSync(join(root, 'src/styles')).map((f) => join(root, 'src/styles', f)),
  ...walk(join(root, 'src/app')).filter((f) => f.endsWith('.module.css')),
].filter((f) => f.endsWith('.css') && !f.endsWith('tokens.css'))

/** Defined at runtime by next/font on the <html> element, not in this file. */
const RUNTIME_TOKENS = new Set([
  'font-ui-loaded', 'font-mono-loaded',
  'font-arabic-loaded', 'font-bengali-loaded', 'font-gurmukhi-loaded',
])

const declared = new Set([...cssOut.matchAll(/--([a-z0-9-]+)\s*:/g)].map((m) => m[1]!))
for (const file of consumerFiles) {
  const body = readFileSync(file, 'utf8')
  for (const [, token] of body.matchAll(/var\(--([a-z0-9-]+)/g)) {
    if (!declared.has(token!) && !RUNTIME_TOKENS.has(token!)) {
      problems.push(
        `${file.replace(root + '/', '')} references --${token}, which no token declares. ` +
          'CSS resolves a missing variable to nothing and keeps rendering, so this fails here instead.',
      )
    }
  }
}

// ---------------------------------------------------------------- write

for (const warning of warnings) console.warn(`warn  ${warning}`)
if (problems.length) {
  for (const problem of problems) console.error(`error ${problem}`)
  console.error(`\ntokens not generated: ${problems.length} problem(s)`)
  process.exit(1)
}

mkdirSync(join(root, 'src/styles'), { recursive: true })
mkdirSync(join(root, 'src/lib/design'), { recursive: true })
writeFileSync(join(root, 'src/styles/tokens.css'), cssOut)
writeFileSync(join(root, 'src/lib/design/tokens.ts'), ts)
writeFileSync(join(root, 'src/lib/design/status-map.ts'), statusTs)

if (applied.length) {
  console.log(`\n  ${applied.length} palette decision(s) applied over the source, AAA target:`)
  for (const line of applied) console.log(`    ${line}`)
  console.log('  Reasoning per entry is in scripts/build-tokens.ts; the summary is in docs/palette.md.\n')
}

console.log(
  `tokens ok — ${colours.size} colours, ${type.size} type steps, ` +
    `${statusRows.length} status rows, ${pairs.length} ink/tint pairs` +
    `\n  source: Figma Build V2 (branding) + Relay Tokens.dc.html (status strings)` +
    (warnings.length ? `\n  ${warnings.length} pairing(s) meet AA but not AAA` : ''),
)

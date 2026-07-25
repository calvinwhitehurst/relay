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
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = join(root, 'design/Relay Tokens.dc.html')

const html = readFileSync(SOURCE, 'utf8')

// ---------------------------------------------------------------- colours

/** `--brand-ground<br>#2B300A` and `--rule-hair · #C9C6BF` both appear. */
const COLOUR_PATTERN = /--([a-z][a-z0-9-]*)\s*(?:<br\s*\/?>|\s*·\s*)\s*(#[0-9A-Fa-f]{6})/g

const colours = new Map<string, string>()
for (const [, name, hex] of html.matchAll(COLOUR_PATTERN)) {
  colours.set(name!, hex!.toUpperCase())
}

/** The status inks are declared in script rather than shown as swatches. */
// Match to the closing `];`, not the first `]` — these are arrays of pairs, so
// a non-greedy `]` stops after the first pair and silently drops the rest.
const inksBlock = html.match(/const inks = \[([\s\S]*?)\];/)?.[1] ?? ''
for (const [, name, hex] of inksBlock.matchAll(/'(--[a-z-]+)',\s*'(#[0-9A-Fa-f]{6})'/g)) {
  colours.set(name!.replace(/^--/, ''), hex!.toUpperCase())
}

/** Surfaces an ink can land on, from the contrast matrix. */
const tintsBlock = html.match(/const tints = \[([\s\S]*?)\];/)?.[1] ?? ''
const surfaces: { label: string; hex: string }[] = []
for (const [, label, hex] of tintsBlock.matchAll(/'([^']+)',\s*'(#[0-9A-Fa-f]{6})'/g)) {
  surfaces.push({ label: label!, hex: hex!.toUpperCase() })
}

// ---------------------------------------------------------------- type

/** `display-xl · 56px / 1.05 · 500` */
const TYPE_PATTERN = /\b([a-z][a-z-]*)\s*·\s*(\d+)px\s*\/\s*([\d.]+)\s*·\s*(\d{3})\b/g
const type = new Map<string, { size: number; leading: number; weight: number }>()
for (const [, name, size, leading, weight] of html.matchAll(TYPE_PATTERN)) {
  type.set(name!, { size: Number(size), leading: Number(leading), weight: Number(weight) })
}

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

const required = [
  'brand-ground', 'brand-acid', 'brand-sky', 'brand-dynamic', 'brand-olive', 'brand-cream',
  'copy-print', 'copy-easy', 'copy-spoken', 'copy-tactile', 'copy-interpreted',
  'ink', 'ink-secondary', 'rule-hair', 'rule-heavy',
  'state-confirmed', 'state-provisional', 'state-attention', 'state-failed',
]
for (const name of required) {
  if (!colours.has(name)) problems.push(`token --${name} is missing from the export`)
}

/**
 * AAA is the contrast target, patient and staff alike — her export settles A-06
 * in favour of one rule instead of two. Inks are checked against every surface
 * they can land on.
 *
 * `brand-olive` is exempt and says so on the page: it fails as a text ground
 * against every ink in the set, and is a graphic fill only.
 */
const inkTokens = ['ink', 'ink-secondary', 'state-confirmed', 'state-provisional', 'state-attention', 'state-failed']
for (const ink of inkTokens) {
  const inkHex = colours.get(ink)
  if (!inkHex) continue
  for (const surface of surfaces) {
    const r = ratio(inkHex, surface.hex)
    if (r < 7) {
      problems.push(
        `--${ink} on ${surface.label} (${surface.hex}) measures ${r.toFixed(2)}:1, below the AAA target of 7:1`,
      )
    }
  }
}

// Every status value must carry a word. Invariant 6 starts here: if the string
// is absent from the token layer, a screen will invent one.
for (const row of statusRows) {
  if (!row.word.trim()) problems.push(`status ${row.group}/${row.value} has no required word`)
}
if (!statusRows.length) problems.push('no status mapping rows parsed from the export')

if (!type.has('body')) warnings.push('no `body` type step parsed — check the export format')

// Guard the parser against itself. The contrast claim is only meaningful if the
// inks were actually checked against every surface, and a regex that quietly
// matches one pair instead of six would still report success.
if (surfaces.length < 5) {
  problems.push(
    `only ${surfaces.length} surface(s) parsed from the export, expected at least 5. ` +
      'The AAA check is not meaningful against a partial surface list.',
  )
}
if (statusRows.length < 20) {
  problems.push(`only ${statusRows.length} status rows parsed, expected 24`)
}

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

const group = (title: string, names: string[]) =>
  [`  /* ${title} */`, ...names.filter((n) => colours.has(n)).map((n) => `  --${n}: ${colours.get(n)};`)].join('\n')

const css = `${banner('The design token layer, as CSS custom properties.')}

:root {
${group('Brand — identity only. Never carries state, never on a patient rendition surface.', ['brand-ground', 'brand-acid', 'brand-sky', 'brand-dynamic', 'brand-olive', 'brand-cream'])}

${group('Copy tints — the surface fill per rendition family.', ['copy-print', 'copy-easy', 'copy-spoken', 'copy-tactile', 'copy-interpreted'])}
  --copy-paper: #FFFFFF;

${group('Ink and rules.', ['ink', 'ink-secondary', 'rule-hair', 'rule-heavy'])}

${group('Status — four colours, no more. Colour carries the family; the word carries the distinction.', ['state-confirmed', 'state-provisional', 'state-attention', 'state-failed'])}

  /* Type. Two weights only: 400 and 500. No bold, no light, no italic, no all-caps. */
  --font-ui: 'Atkinson Hyperlegible Next', system-ui, sans-serif;
  --font-script: 'Noto Sans', 'Noto Sans Bengali', 'Noto Sans Arabic', 'Noto Sans Gurmukhi', sans-serif;
  --font-mono: 'IBM Plex Mono', ui-monospace, monospace;
${[...type.entries()]
  .map(([name, t]) => `  --type-${name}-size: ${t.size}px;\n  --type-${name}-leading: ${t.leading};\n  --type-${name}-weight: ${t.weight};`)
  .join('\n')}

  /* Non-Latin scripts need a taller line box. This is why leading is set per
     script rather than once. */
  --leading-latin: 1.55;
  --leading-script: 1.75;

  /* Space. The 44px target sets the floor for the interactive scale, rather
     than the other way round. */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 16px;
  --space-4: 24px;
  --space-5: 32px;
  --space-6: 48px;
  --space-7: 64px;
  --space-8: 96px;

  /* Radius. Nothing is more rounded than 4px — a form is not a card. */
  --radius-surface: 4px;
  --radius-control: 2px;

  /* Target. 44px rather than the AA 24px, because the escalation card is used
     one-handed under pressure. 8px minimum between adjacent targets. */
  --target-min: 44px;
  --target-gap: 8px;

  /* Focus. Never suppressed, never obscured by a sticky header, banner or toast. */
  --focus-width: 2px;
  --focus-offset: 2px;
  --focus-colour: var(--ink);

  /* The perforation. Marks two boundaries and no others: the tear line between
     rendition copies, and outbound-to-inbound in a thread. Decorative to a
     screen reader — aria-hidden — because the signature can never be the only
     carrier of a distinction. */
  --perforation-dash: 3px;
  --perforation-pitch: 9px;
  --perforation-weight: 2px;
}

/* Absence has no colour, deliberately. Absence is a finding, not a state, and
   colouring it makes it look like an error. There is no --state-absent. */
`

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

// ---------------------------------------------------------------- write

for (const warning of warnings) console.warn(`warn  ${warning}`)
if (problems.length) {
  for (const problem of problems) console.error(`error ${problem}`)
  console.error(`\ntokens not generated: ${problems.length} problem(s)`)
  process.exit(1)
}

mkdirSync(join(root, 'src/styles'), { recursive: true })
mkdirSync(join(root, 'src/lib/design'), { recursive: true })
writeFileSync(join(root, 'src/styles/tokens.css'), css)
writeFileSync(join(root, 'src/lib/design/tokens.ts'), ts)
writeFileSync(join(root, 'src/lib/design/status-map.ts'), statusTs)

console.log(
  `tokens ok — ${colours.size} colours, ${type.size} type steps, ` +
    `${statusRows.length} status rows, ${surfaces.length} surfaces` +
    `\n  every ink measures AAA (>= 7:1) against every surface it can land on`,
)

/**
 * Invariant 6 — no state communicated by colour alone.
 *
 * These run against the generated token layer, so they fail if the next export
 * drops a required word or lets a pairing slip below AA. That is the point: the
 * design system is replaced wholesale and nobody reads a diff of a CSS file.
 *
 * Branding comes from `Figma Build V2`; the status strings still come from the
 * earlier `Relay Tokens.dc.html` export, which remains the only place the A-01
 * mapping exists.
 */
import { describe, expect, it } from 'vitest'
import { colour, space, targetMin, type } from '@/lib/design/tokens'
import { STATUS_MAP, statusEntry, statusWord } from '@/lib/design/status-map'

const luminance = (hex: string) => {
  const channel = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  const n = parseInt(hex.slice(1), 16)
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}
const ratio = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x! + 0.05) / (y! + 0.05)
}

const hex = (name: string): string => {
  const value = (colour as Record<string, string>)[name]
  if (!value) throw new Error(`no token --color-${name}`)
  return value
}

describe('invariant 6 — every state carries a word', () => {
  it('gives every status value a non-empty required word', () => {
    for (const entry of STATUS_MAP) {
      expect(entry.word.trim(), `${entry.group}/${entry.value}`).not.toBe('')
    }
  })

  it('gives a word even to states with no colour at all', () => {
    const colourless = STATUS_MAP.filter((e) => e.token === null)
    expect(colourless.length).toBeGreaterThan(0)
    for (const entry of colourless) expect(entry.word.trim()).not.toBe('')
  })

  it('throws rather than falling back when a state has no mapping', () => {
    // A fallback would render a state as colour alone, which is the failure the
    // invariant forbids.
    expect(() => statusWord('Delivery', 'invented')).toThrow(/no status mapping/)
  })

  it('names the routing action on a band, never a severity', () => {
    for (const band of ['1', '2', '3', '4']) {
      const word = statusWord('Band', band)
      expect(word).toMatch(/route to/i)
      expect(word).not.toMatch(/\b(high|low|severe|critical|urgent|mild)\b/i)
    }
  })

  it('gives absence no colour', () => {
    // Absence is a finding, not a state. Colouring it makes it look like an error.
    expect(statusEntry('Record', 'not recorded').token).toBeNull()
    expect(statusEntry('Suppression', 'suppressed').token).toBeNull()
    expect(statusEntry('Illustrative', 'baseline').token).toBeNull()
  })

  it('gives high confidence no visual treatment', () => {
    // The unremarkable case. A green pill would put a reassuring mark on an
    // extraction nobody has confirmed.
    expect(statusEntry('Confidence', 'high').token).toBeNull()
  })

  it('treats a blocked gate as attention, not failure', () => {
    // A blocked send is the product working.
    expect(statusEntry('Gate', 'blocked').family).toBe('attention')
  })
})

describe('the four bands', () => {
  /**
   * The V2 palette gives each band its own colour — red, amber, blue, grey.
   *
   * The earlier token export ruled the opposite way and said why: "four bands
   * in four colours is a severity ramp, which Principle 03 forbids and which no
   * amount of labelling undoes." V2 reverses that, and it is recorded in
   * docs/tokens.requested.md rather than silently absorbed.
   *
   * What is asserted here is the part that holds either way: the band number
   * carries a timeframe and the word carries the routing instruction, so the
   * colour is never the only signal. It only affects NurseQueue, which decision
   * D5 puts outside demo scope.
   */
  it('carries a distinct routing instruction per band, whatever the colour', () => {
    const words = ['1', '2', '3', '4'].map((b) => statusWord('Band', b))
    expect(new Set(words).size).toBe(4)
    for (const word of words) expect(word).toMatch(/within \d+ (minutes?|hours?)/i)
  })

  it('has a defined ink and tint for each band', () => {
    for (const band of ['band-1', 'band-2', 'band-3', 'band-4']) {
      expect(hex(band)).toMatch(/^#[0-9A-F]{6}$/)
      expect(hex(`${band}-bg`)).toMatch(/^#[0-9A-F]{6}$/)
    }
  })
})

describe('AA is the floor', () => {
  const pairs = Object.keys(colour)
    .filter((n) => !n.endsWith('-bg') && `${n}-bg` in colour)
    .map((n) => [n, hex(n), hex(`${n}-bg`)] as const)

  it('finds the ink/tint pairs the palette declares', () => {
    expect(pairs.length).toBeGreaterThanOrEqual(4)
  })

  it('clears 4.5:1 for every pill ink on its own tint', () => {
    // CLAUDE.md calls AA a hard requirement, and annotation ACC-F1-09 specifies
    // >= 4.5:1 for pill text on its background.
    for (const [name, ink, tint] of pairs) {
      expect(ratio(ink, tint), `--color-${name} on its tint`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('clears 4.5:1 for body ink on every page surface', () => {
    for (const surface of ['white', 'surface', 'grey-50']) {
      expect(ratio(hex('black'), hex(surface)), `black on ${surface}`).toBeGreaterThanOrEqual(4.5)
      expect(ratio(hex('grey-700'), hex(surface)), `grey-700 on ${surface}`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('keeps the light blue and the mid grey out of text roles', () => {
    // Both read as usable and are not. grey-500 is the one most likely to be
    // reached for by habit, because a mid grey means "secondary text" in most
    // systems. Here it does not.
    expect(ratio(hex('nhs-light-blue'), hex('white'))).toBeLessThan(4.5)
    expect(ratio(hex('grey-500'), hex('white'))).toBeLessThan(4.5)
  })
})

describe('type and space', () => {
  it('ships only the four weights the family carries', () => {
    // A weight the family does not ship synthesises in-browser and degrades
    // stroke contrast — ACC-F1-16.
    const weights = Object.entries(type)
      .map(([, t]) => t.weight)
      .filter(Boolean)
    for (const weight of weights) expect([400, 500, 600, 700]).toContain(weight)
  })

  it('carries a type scale', () => {
    expect(Object.keys(type).length).toBeGreaterThanOrEqual(6)
    expect(type.base!.size).toBe(16)
  })

  it('holds the touch target at 44px, above the AA minimum', () => {
    // 44 rather than the AA 24, because the escalation card is used one-handed
    // under pressure.
    expect(targetMin).toBe(44)
    expect(space).toContain(8)
  })
})

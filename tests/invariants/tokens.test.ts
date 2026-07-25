/**
 * Invariant 6 — no state communicated by colour alone.
 *
 * These run against the generated token layer, so they fail if the designer's
 * next export drops a required word, adds a fifth status colour, or lets a
 * pairing slip below AAA. That is the point: the export is replaced wholesale
 * and nobody reads a diff of an HTML file.
 */
import { describe, expect, it } from 'vitest'
import { colour, space, targetMin, type } from '@/lib/design/tokens'
import { STATUS_MAP, statusEntry, statusGroups, statusWord } from '@/lib/design/status-map'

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

describe('invariant 6 — every state carries a word', () => {
  it('gives every status value a non-empty required word', () => {
    for (const entry of STATUS_MAP) {
      expect(entry.word.trim(), `${entry.group}/${entry.value}`).not.toBe('')
    }
  })

  it('gives a word even to states with no colour at all', () => {
    const colourless = STATUS_MAP.filter((e) => e.token === null)
    expect(colourless.length).toBeGreaterThan(0)
    for (const entry of colourless) {
      expect(entry.word.trim()).not.toBe('')
    }
  })

  it('throws rather than falling back when a state has no mapping', () => {
    // A fallback here would render a state as colour alone, which is the exact
    // failure the invariant forbids.
    expect(() => statusWord('Delivery', 'invented')).toThrow(/no status mapping/)
  })

  it('names the routing action on a band, never a severity', () => {
    for (const band of ['1', '2', '3', '4']) {
      const word = statusWord('Band', band)
      expect(word).toMatch(/route to/i)
      expect(word).not.toMatch(/\b(high|low|severe|critical|urgent|mild)\b/i)
    }
  })
})

describe('four status colours, no more', () => {
  it('uses exactly four state tokens', () => {
    const tokens = new Set(STATUS_MAP.map((e) => e.token).filter(Boolean))
    expect([...tokens].sort()).toEqual([
      '--state-attention',
      '--state-confirmed',
      '--state-failed',
      '--state-provisional',
    ])
  })

  it('gives all four clinical bands the same colour', () => {
    // Four bands in four colours is a severity ramp, which no amount of
    // labelling undoes. The band number carries the timeframe; the word carries
    // the routing instruction.
    const bands = STATUS_MAP.filter((e) => e.group === 'Band')
    expect(bands).toHaveLength(4)
    expect(new Set(bands.map((b) => b.token)).size).toBe(1)
    expect(bands[0]!.token).toBe('--state-attention')
  })

  it('treats a blocked gate as attention, not failure', () => {
    // A blocked send is the product working. Colouring it as a failure teaches
    // staff to read the gate as breakage and to want a dismiss action.
    expect(statusEntry('Gate', 'blocked').token).toBe('--state-attention')
    expect(statusEntry('Gate', 'blocked').family).toBe('attention')
  })

  it('gives high confidence no visual treatment', () => {
    // The unremarkable case. A green pill would put a reassuring mark on an
    // extraction nobody has confirmed.
    expect(statusEntry('Confidence', 'high').token).toBeNull()
  })

  it('gives absence no colour', () => {
    // Absence is a finding, not a state. Colouring it makes it look like an error.
    expect(statusEntry('Record', 'not recorded').token).toBeNull()
    expect(statusEntry('Suppression', 'suppressed').token).toBeNull()
    expect(statusEntry('Illustrative', 'baseline').token).toBeNull()
    expect(colour).not.toHaveProperty('state-absent')
  })
})

describe('AAA contrast, patient and staff alike', () => {
  const surfaces = [
    ['paper', '#FFFFFF'],
    ['print', colour['copy-print']],
    ['easy read', colour['copy-easy']],
    ['spoken', colour['copy-spoken']],
    ['tactile', colour['copy-tactile']],
    ['interpreted', colour['copy-interpreted']],
  ] as const

  const inks = [
    'ink', 'ink-secondary',
    'state-confirmed', 'state-provisional', 'state-attention', 'state-failed',
  ] as const

  it('clears 7:1 for every ink on every surface it can land on', () => {
    for (const ink of inks) {
      for (const [label, surface] of surfaces) {
        const measured = ratio(colour[ink], surface)
        expect(measured, `--${ink} on ${label}`).toBeGreaterThanOrEqual(7)
      }
    }
  })

  it('keeps the olive out of the ink set, because it fails as a text ground', () => {
    // Documented on the export as a graphic fill only. Asserted here so that
    // "it is a fill, never a surface" survives someone reaching for it.
    const best = Math.max(...inks.map((ink) => ratio(colour[ink], colour['brand-olive'])))
    expect(best).toBeLessThan(7)
  })
})

describe('type and space', () => {
  it('uses only weights 400 and 500', () => {
    // No bold, no light, no italic, no all-caps anywhere in the product.
    for (const [name, step] of Object.entries(type)) {
      expect([400, 500], `${name} weight`).toContain(step.weight)
    }
  })

  it('sets the patient body floor at 19px and the absolute floor at 16px', () => {
    expect(type.body.size).toBe(19)
    expect(type.meta.size).toBe(16)
    const smallest = Math.min(...Object.values(type).map((t) => t.size))
    expect(smallest).toBe(16)
  })

  it('holds the touch target at 44px, above the AA minimum', () => {
    // 44 rather than the AA 24, because the escalation card is used one-handed
    // under pressure.
    expect(targetMin).toBe(44)
    expect(space).toContain(8) // minimum gap between adjacent targets
  })
})

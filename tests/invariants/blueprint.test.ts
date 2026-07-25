/**
 * The blueprint loader is the only path to blueprint data. These assert the
 * properties everything downstream relies on.
 */
import { describe, expect, it } from 'vitest'
import {
  allChannels,
  allLanguageClasses,
  baselineIsIllustrative,
  capability,
  getChannel,
  getLanguageClass,
  isRenditionCorrectable,
  lockEventOf,
  lockEventNames,
  eventNames,
  allKpis,
  correctionPolicy,
  specVersion,
} from '@/lib/blueprint/loader'

describe('loader', () => {
  it('loads a versioned blueprint', () => {
    expect(specVersion).toMatch(/^\d+\.\d+\.\d+$/)
  })

  it('throws with a useful message on an unknown id', () => {
    expect(() => getChannel('carrier-pigeon')).toThrow(/no channel with id "carrier-pigeon"/)
    expect(() => getChannel('carrier-pigeon')).toThrow(/Known:/)
  })

  it('resolves every channel lock event to a declared event', () => {
    for (const channel of allChannels()) {
      expect(() => lockEventOf(channel.id), `lock event for ${channel.id}`).not.toThrow()
    }
  })

  it('declares every lock event in the event vocabulary', () => {
    const declared = new Set(eventNames())
    for (const name of lockEventNames()) {
      expect(declared.has(name), `${name} must be emittable and auditable`).toBe(true)
    }
  })
})

describe('channel capabilities', () => {
  it('preserves the null / false distinction', () => {
    // null means not applicable, false means explicitly unsupported. Collapsing
    // them loses the distinction the schema exists to preserve.
    expect(capability('sms', 'large_print')).toBeNull()
    expect(capability('sms', 'easy_read')).toBe(false)
  })

  it('carries qualified modes as strings', () => {
    expect(capability('sms', 'audio')).toBe('link')
  })
})

describe('invariant 1 — signed and tactile are a channel class change', () => {
  it('marks signed and tactile as not rendition-correctable', () => {
    for (const lc of allLanguageClasses()) {
      if (lc.id === 'written_spoken') continue
      expect(isRenditionCorrectable(lc.id), `${lc.id} cannot be fixed by re-rendering`).toBe(false)
    }
  })

  it('prohibits a synthetic signing avatar', () => {
    expect(getLanguageClass('signed').prohibited ?? []).toContain('synthetic_signing_avatar')
  })

  it('resolves signed to video plus interpreter, and tactile to in person', () => {
    expect(getLanguageClass('signed').resolves_to).toMatchObject({
      channel: 'video',
      communication_support: 'interpreter',
    })
    expect(getLanguageClass('tactile').resolves_to).toMatchObject({ channel: 'in_person' })
  })

  it('blocks video for tactile', () => {
    expect(getLanguageClass('tactile').blocks ?? []).toContain('video')
  })

  it('resolves every language class target to a real channel', () => {
    for (const lc of allLanguageClasses()) {
      const target = (lc.resolves_to as { channel?: string } | undefined)?.channel
      if (target) expect(() => getChannel(target)).not.toThrow()
    }
  })
})

describe('invariant 4 — two-track correction', () => {
  it('never lets a non-asserted trigger update the record', () => {
    for (const trigger of correctionPolicy().trigger_sources) {
      if (trigger.confidence !== 'asserted') {
        expect(trigger.auto_update_record, `${trigger.id} is ${trigger.confidence}`).toBe(false)
      }
    }
  })

  it('writes track B as provisional until confirmed', () => {
    const trackB = (correctionPolicy().two_track_rule as Record<string, any>)?.track_b_record
    expect(trackB?.writes_as).toBe('provisional until confirmed')
    expect(trackB?.provenance_required).toEqual(
      expect.arrayContaining(['source_channel', 'timestamp', 'detection_confidence', 'original_utterance']),
    )
  })
})

describe('invariant 7 — illustrative baselines are flagged', () => {
  it('flags every KPI that carries a baseline', () => {
    for (const kpi of allKpis()) {
      if (kpi.baseline != null) {
        expect(kpi.baseline_is_illustrative, `${kpi.id} has a baseline`).toBeDefined()
      }
    }
  })

  it('reads the flag rather than relying on anyone remembering', () => {
    expect(baselineIsIllustrative('format_match_rate')).toBe(true)
  })
})

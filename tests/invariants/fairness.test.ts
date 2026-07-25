/**
 * The fairness panel.
 *
 * The tests that matter are the ones proving a measured result cannot be
 * claimed by accident. Everything else is arithmetic.
 */
import { describe, expect, it } from 'vitest'
import {
  assertLabelled,
  buildFairnessPanel,
  type GroundTruth,
  type UtteranceSample,
} from '@/lib/evidence/fairness'

const sample = (
  id: string,
  accent: string,
  asrConfidence: number,
): UtteranceSample => ({
  id,
  patientId: `P-${id}`,
  cohort: { accent_group: accent },
  asrConfidence,
  engine: 'demo-scribe',
  engineVersion: '1.0.0',
})

/** Six per cohort, so nothing is suppressed unless a test wants it to be. */
const cohort = (accent: string, confidence: number, count = 6) =>
  Array.from({ length: count }, (_, i) => sample(`${accent}-${i}`, accent, confidence))

const utterances = [...cohort('uk_regional_a', 0.94), ...cohort('south_asian', 0.82)]

describe('a measured result cannot be claimed by accident', () => {
  it('reports synthetic instrumentation with no ground truth', () => {
    const panel = buildFairnessPanel(utterances)
    expect(panel.measurementStatus).toBe('synthetic_instrumentation')
    expect(panel.caveat).toMatch(/^SYNTHETIC/)
  })

  it('names the metric a proxy rather than a word error rate', () => {
    const panel = buildFairnessPanel(utterances)
    expect(panel.metricIsProxy).toBe(true)
    expect(panel.metric).toMatch(/proxy/)
    expect(panel.metric).not.toMatch(/^word error rate/)
    for (const row of panel.rows) expect(row.wordErrorRate).toBeNull()
  })

  it('has no option that marks a panel measured', () => {
    // The status is derived from the presence of ground truth. There is no
    // parameter a caller could pass to assert one.
    const panel = buildFairnessPanel(utterances, {
      // @ts-expect-error — deliberately probing for an escape hatch
      measurementStatus: 'measured_word_error_rate',
    })
    expect(panel.measurementStatus).toBe('synthetic_instrumentation')
  })

  it('reports a real rate only when ground truth is supplied', () => {
    const groundTruth: GroundTruth[] = utterances.slice(0, 6).map((u) => ({
      utteranceId: u.id,
      referenceTranscript: 'your appointment is on tuesday at half past two',
      hypothesisTranscript: 'your appointment is on tuesday at half past two',
    }))
    const panel = buildFairnessPanel(utterances, { groundTruth })
    expect(panel.measurementStatus).toBe('measured_word_error_rate')
    expect(panel.metricIsProxy).toBe(false)
    expect(panel.caveat).not.toMatch(/^SYNTHETIC/)
  })

  it('computes word error rate correctly when it can', () => {
    const groundTruth: GroundTruth[] = cohort('uk_regional_a', 0.9).map((u) => ({
      utteranceId: u.id,
      referenceTranscript: 'come at two thirty on tuesday',
      hypothesisTranscript: 'come at two thirteen on tuesday',
    }))
    const panel = buildFairnessPanel(utterances, { groundTruth })
    const row = panel.rows.find((r) => r.cohort === 'uk_regional_a')!
    // One substitution in six words.
    expect(row.wordErrorRate).toBeCloseTo(1 / 6, 3)
  })

  it('refuses to render an unlabelled synthetic panel', () => {
    const panel = buildFairnessPanel(utterances)
    expect(() => assertLabelled(panel, 'export')).not.toThrow()
    expect(() => assertLabelled({ ...panel, caveat: 'Fairness by cohort' }, 'export')).toThrow(
      /unlabelled synthetic number is a claim/,
    )
  })
})

describe('suppression', () => {
  it('reports no number at all below the threshold', () => {
    // Reporting one and asking the reader not to quote it is not suppression.
    const panel = buildFairnessPanel([...utterances, ...cohort('rare_accent', 0.5, 2)])
    const rare = panel.rows.find((r) => r.cohort === 'rare_accent')!
    expect(rare.suppressed).toBe(true)
    expect(rare.meanAsrConfidence).toBeNull()
    expect(rare.wordErrorRate).toBeNull()
    expect(rare.word).toMatch(/^Suppressed/)
  })

  it('excludes suppressed cohorts from the gap', () => {
    // A gap computed against a cell too small to publish is not a finding.
    const withRare = buildFairnessPanel([...utterances, ...cohort('rare_accent', 0.1, 2)])
    const withoutRare = buildFairnessPanel(utterances)
    expect(withRare.observedGapPp).toBe(withoutRare.observedGapPp)
  })

  it('reports no gap where fewer than two cohorts publish', () => {
    const panel = buildFairnessPanel(cohort('only_one', 0.9))
    expect(panel.observedGapPp).toBeNull()
    expect(panel.alertRaised).toBe(false)
  })
})

describe('the alert', () => {
  it('raises against the configured threshold, with a named owner', () => {
    const panel = buildFairnessPanel(utterances, { thresholdPp: 5, alertOwner: 'SYN-S3' })
    // 0.94 against 0.82 is 12 percentage points.
    expect(panel.observedGapPp).toBeCloseTo(12, 1)
    expect(panel.alertRaised).toBe(true)
    expect(panel.alertOwner).toBe('SYN-S3')
  })

  it('does not raise inside the threshold', () => {
    const panel = buildFairnessPanel([...cohort('a', 0.92), ...cohort('b', 0.9)], { thresholdPp: 5 })
    expect(panel.alertRaised).toBe(false)
  })

  it('never queues without an owner', () => {
    expect(buildFairnessPanel(utterances).alertOwner).toBeTruthy()
  })
})

describe('per-language thresholds', () => {
  it('carries detector reliability rather than a global constant', () => {
    // Somali is a known weak point and cannot share Polish's threshold.
    const panel = buildFairnessPanel(utterances, {
      detectorReliability: [
        { detector: 'demo', detectorVersion: '1', language: 'pl', modality: 'text', threshold: 0.9, sampleSize: 40, isSynthetic: true },
        { detector: 'demo', detectorVersion: '1', language: 'so', modality: 'text', threshold: 0.62, sampleSize: 12, isSynthetic: true },
      ],
    })
    const thresholds = new Set(panel.perLanguageThresholds.map((t) => t.threshold))
    expect(thresholds.size).toBeGreaterThan(1)
  })
})

describe('honest limits', () => {
  it('states that ASR confidence is a stand-in', () => {
    const panel = buildFairnessPanel(utterances)
    expect(panel.knownLimits.some((l) => /stand-in for word error rate/.test(l))).toBe(true)
  })

  it('drops that limit once a real measurement exists', () => {
    const panel = buildFairnessPanel(utterances, {
      groundTruth: [{ utteranceId: 'uk_regional_a-0', referenceTranscript: 'a b', hypothesisTranscript: 'a b' }],
    })
    expect(panel.knownLimits.some((l) => /stand-in for word error rate/.test(l))).toBe(false)
  })

  it('surfaces the unresolved consent question about cohort labels', () => {
    const panel = buildFairnessPanel(utterances)
    expect(panel.knownLimits.some((l) => /consent/.test(l) && /Q6/.test(l))).toBe(true)
    expect(panel.consentedLabels).toEqual(['accent_group'])
  })
})

/**
 * Findings — causes with owners, not scores.
 *
 * Runs against the generated pack where it can, because suppression holding at
 * n=3 and n=4 and crossing at n=5 is a property of the seeded data rather than
 * of a hand-made case.
 */
import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  assertNoScore,
  assertReportHasNoScores,
  buildFindings,
  type ThemeDefinition,
  type ThemeObservation,
} from '@/lib/evidence/findings'

const NOW = new Date('2026-07-25T09:00:00Z')
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86_400_000)

const theme = (over: Partial<ThemeDefinition> & Pick<ThemeDefinition, 'id' | 'label'>): ThemeDefinition => ({
  domainId: null,
  taxonomyStatus: 'novel',
  urgentSafety: false,
  ...over,
})

const obs = (themeId: string, patientId: string, at: Date): ThemeObservation => ({
  id: `TO-${themeId}-${patientId}`,
  themeId,
  patientId,
  pathwayId: 'PW-ANTICOAG',
  at,
  consentScope: 'care_communications',
  sourceUtteranceRef: `UT-${patientId}`,
})

const spread = (themeId: string, count: number, at = daysAgo(3)) =>
  Array.from({ length: count }, (_, i) => obs(themeId, `P${i}`, at))

describe('causes, not scores', () => {
  it('states a cause with a count and a timeframe', () => {
    const themes = [theme({ id: 'TH-ANTICOAG', label: 'Did not understand when to restart anticoagulants' })]
    const report = buildFindings(themes, spread('TH-ANTICOAG', 14), { now: NOW })
    expect(report.findings[0]!.statement).toBe(
      '14 patients this week: did not understand when to restart anticoagulants.',
    )
  })

  it('rejects anything score-shaped', () => {
    for (const bad of [
      'Net Promoter Score 42',
      'NPS is up',
      'How likely are you to recommend this service',
      'Rated 4 out of 5',
      'Second decile nationally',
      'satisfaction score improved',
    ]) {
      expect(() => assertNoScore(bad, 'test'), bad).toThrow(/score-shaped/)
    }
  })

  it('passes a real finding through the score guard', () => {
    const themes = [theme({ id: 'TH-A', label: 'Letter arrived after the appointment' })]
    const report = buildFindings(themes, spread('TH-A', 8), { now: NOW })
    expect(() => assertReportHasNoScores(report)).not.toThrow()
  })
})

describe('suppression before publication', () => {
  const themes = [
    theme({ id: 'TH-3', label: 'QR code unusable in large print' }),
    theme({ id: 'TH-4', label: 'Carer excluded from the call' }),
    theme({ id: 'TH-5', label: 'Phone menu times out on a stammer' }),
  ]
  const report = () =>
    buildFindings(
      themes,
      [...spread('TH-3', 3), ...spread('TH-4', 4), ...spread('TH-5', 5)],
      { now: NOW },
    )

  it('holds at three and four, and crosses at five', () => {
    const byId = new Map(report().findings.map((f) => [f.themeId, f]))
    expect(byId.get('TH-3')!.suppressed).toBe(true)
    expect(byId.get('TH-4')!.suppressed).toBe(true)
    expect(byId.get('TH-5')!.suppressed).toBe(false)
  })

  it('says suppressed rather than showing zero or blank', () => {
    const suppressed = report().findings.find((f) => f.themeId === 'TH-3')!
    expect(suppressed.statement).toMatch(/^Suppressed/)
    expect(suppressed.published).toBe(false)
  })

  it('counts distinct patients, not observations', () => {
    // Five reports from one person is one person. Suppression protects people,
    // not counts.
    const themes = [theme({ id: 'TH-X', label: 'Something' })]
    const sameName = Array.from({ length: 9 }, (_, i) =>
      obs('TH-X', 'P1', daysAgo(i + 1)),
    )
    const built = buildFindings(themes, sameName, { now: NOW })
    expect(built.findings[0]!.n).toBe(1)
    expect(built.findings[0]!.suppressed).toBe(true)
  })
})

describe('ownership', () => {
  const themes = [theme({ id: 'TH-A', label: 'Letter arrived late' })]

  it('gives an owned finding a due date', () => {
    const report = buildFindings(themes, spread('TH-A', 8), {
      now: NOW,
      owners: { 'TH-A': 'SYN-S4' },
      dueDays: 14,
    })
    expect(report.findings[0]!.ownerId).toBe('SYN-S4')
    expect(report.findings[0]!.dueAt).toEqual(new Date(NOW.getTime() + 14 * 86_400_000))
    expect(report.findings[0]!.governanceFlag).toBeNull()
  })

  it('publishes an unowned finding as a governance failure rather than dropping it', () => {
    // An unowned finding is the thing a board most needs to see, and exactly
    // what a tidy report loses.
    const report = buildFindings(themes, spread('TH-A', 8), { now: NOW })
    expect(report.findings[0]!.ownerId).toBeNull()
    expect(report.findings[0]!.governanceFlag).toBe('finding_without_owner_is_a_governance_failure')
    expect(report.findings[0]!.published).toBe(true)
    expect(report.unowned).toBe(1)
  })
})

describe('the urgent-safety break', () => {
  const urgent = [theme({ id: 'TH-DOSE', label: 'Took the wrong dose', urgentSafety: true })]

  it('escalates below the suppression threshold rather than waiting', () => {
    // The threshold protects identity. This protects a person, and it wins.
    const report = buildFindings(urgent, spread('TH-DOSE', 2, daysAgo(1)), { now: NOW })
    const finding = report.findings[0]!
    expect(finding.n).toBe(2)
    expect(finding.suppressed).toBe(true)
    expect(finding.escalatedImmediately).toBe(true)
    expect(report.escalations).toBe(1)
  })

  it('still suppresses the published count while escalating', () => {
    // Escalating to a named human is not the same as publishing a small number.
    const report = buildFindings(urgent, spread('TH-DOSE', 2, daysAgo(1)), { now: NOW })
    expect(report.findings[0]!.statement).toMatch(/^Suppressed/)
  })

  it('does not escalate a single report', () => {
    const report = buildFindings(urgent, spread('TH-DOSE', 1, daysAgo(1)), { now: NOW })
    expect(report.findings[0]!.escalatedImmediately).toBe(false)
  })

  it('does not escalate a non-urgent theme at the same count', () => {
    const ordinary = [theme({ id: 'TH-DOSE', label: 'Took the wrong dose', urgentSafety: false })]
    const report = buildFindings(ordinary, spread('TH-DOSE', 2, daysAgo(1)), { now: NOW })
    expect(report.findings[0]!.escalatedImmediately).toBe(false)
  })
})

describe('consent scope', () => {
  it('excludes observations outside the scope they were given under', () => {
    // A finding built from data outside its consent scope is not publishable.
    const themes = [theme({ id: 'TH-A', label: 'Something' })]
    const mixed = [
      ...spread('TH-A', 6).map((o) => ({ ...o, consentScope: 'research_use' })),
      ...spread('TH-A', 2),
    ]
    const report = buildFindings(themes, mixed, { now: NOW })
    expect(report.findings[0]!.n).toBe(2)
  })
})

// ---------------------------------------------------------------- pack scale

const OUT = join(process.cwd(), 'out')
const hasPack = existsSync(join(OUT, '09-themes.json'))

describe.runIf(hasPack)('against the generated pack', () => {
  const load = () => JSON.parse(readFileSync(join(OUT, '09-themes.json'), 'utf8'))

  it('produces no score-shaped statement anywhere', () => {
    const data = load()
    const themes: ThemeDefinition[] = data.themes.map((t: any) => ({
      id: t.id,
      label: t.label,
      domainId: t.domain_id,
      taxonomyStatus: t.taxonomy_status,
      urgentSafety: Boolean(t.urgent_safety),
    }))
    const observations: ThemeObservation[] = data.observations.map((o: any) => ({
      id: o.id,
      themeId: o.theme_id,
      patientId: o.patient_id,
      pathwayId: o.pathway_id,
      at: new Date(o.at),
      consentScope: o.consent_scope,
      sourceUtteranceRef: o.source_utterance_ref ?? null,
    }))

    const report = buildFindings(themes, observations, { now: new Date('2026-07-25T09:00:00Z') })
    expect(report.findings.length).toBeGreaterThan(0)
    expect(() => assertReportHasNoScores(report)).not.toThrow()
  })

  it('keeps the theme that indicts our own product', () => {
    // A findings system that never indicts the product it ships inside is not
    // credible. TH-QR-UNUSABLE is a defect in Relay's own large-print output.
    const data = load()
    expect(data.themes.some((t: any) => t.id === 'TH-QR-UNUSABLE')).toBe(true)
  })
})

describe('statement casing', () => {
  it('lowercases only the first letter, not the whole label', () => {
    // A blanket toLowerCase turns "a language I do not read" into "i do not
    // read", and a report that cannot spell the first person is not one anyone
    // will trust with a finding.
    const themes = [theme({ id: 'TH-L', label: 'Letter arrived in a language I do not read' })]
    const report = buildFindings(themes, spread('TH-L', 8), { now: NOW })
    expect(report.findings[0]!.statement).toContain('a language I do not read')
    expect(report.findings[0]!.statement).toMatch(/^8 patients .*: letter arrived/)
  })
})

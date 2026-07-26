/**
 * Findings — themes turned into named causes with owners and dates.
 *
 * This is the difference from every survey incumbent, and it is a difference in
 * kind rather than degree. A decile tells a board that experience got worse. A
 * finding says *fourteen patients this week did not understand when to restart
 * anticoagulants*, names who owns it, and dates when they will have acted.
 *
 * So this module produces sentences, not scores, and there is no code path that
 * produces a score. `assertNoScore` exists because the moment a recommend-style
 * number appears anywhere in this product, the argument collapses into the
 * incumbent category it was built to replace.
 *
 * Two rules that look like reporting conventions and are not:
 *
 *   Suppression happens before publication, and a suppressed cell says
 *   suppressed. Never zero, never blank.
 *
 *   A finding with no owner is published *as a governance failure* rather than
 *   dropped. An unowned finding is the thing a board most needs to see, and it
 *   is exactly what a tidy report loses.
 */

export interface ThemeDefinition {
  id: string
  label: string
  domainId: string | null
  taxonomyStatus: 'mapped' | 'novel' | 'candidate_ambiguous'
  urgentSafety: boolean
}

export interface ThemeObservation {
  id: string
  themeId: string
  patientId: string
  pathwayId: string
  at: Date
  consentScope: string
  sourceUtteranceRef: string | null
}

export interface Finding {
  id: string
  themeId: string
  label: string
  taxonomyStatus: ThemeDefinition['taxonomyStatus']
  n: number
  nLastSevenDays: number
  published: boolean
  suppressed: boolean
  /** The sentence a board reads. A cause, never a score. */
  statement: string
  ownerId: string | null
  dueAt: Date | null
  /** Set where nobody owns it. Published, not hidden. */
  governanceFlag: string | null
  urgentSafety: boolean
  /** Urgent safety breaks the reporting cycle rather than waiting for it. */
  escalatedImmediately: boolean
  /** How a reader walks this back to the people it came from. */
  evidenceTrail: string
  pathways: readonly string[]
}

export interface FindingsReport {
  findings: readonly Finding[]
  suppressionThreshold: number
  windowWeeks: number
  unowned: number
  escalations: number
  caveat: string
}

const SUPPRESSION_THRESHOLD = 5
const URGENT_SAFETY_MIN = 2

export interface FindingsOptions {
  now: Date
  windowWeeks?: number
  /** Theme id → owner. Absent means unowned, which is a finding in itself. */
  owners?: Readonly<Record<string, string>>
  dueDays?: number
  consentScope?: string
}

export const buildFindings = (
  themes: readonly ThemeDefinition[],
  observations: readonly ThemeObservation[],
  options: FindingsOptions,
): FindingsReport => {
  const windowWeeks = options.windowWeeks ?? 12
  const owners = options.owners ?? {}
  const dueDays = options.dueDays ?? 14
  const consentScope = options.consentScope ?? 'care_communications'

  const windowStart = new Date(options.now.getTime() - windowWeeks * 7 * 86_400_000)
  const sevenDaysAgo = new Date(options.now.getTime() - 7 * 86_400_000)

  // Only observations the patient consented to use for this purpose. A finding
  // built from data outside its consent scope is not publishable at all.
  const inScope = observations.filter(
    (o) => o.consentScope === consentScope && o.at >= windowStart && o.at <= options.now,
  )

  const byTheme = new Map<string, ThemeObservation[]>()
  for (const observation of inScope) {
    const list = byTheme.get(observation.themeId) ?? []
    list.push(observation)
    byTheme.set(observation.themeId, list)
  }

  const findings: Finding[] = []
  for (const theme of themes) {
    const all = byTheme.get(theme.id) ?? []
    if (all.length === 0) continue

    // Distinct patients, not observations. Five reports from one person is one
    // person, and suppression exists to protect people rather than to smooth
    // counts.
    const patients = new Set(all.map((o) => o.patientId))
    const recent = all.filter((o) => o.at >= sevenDaysAgo)
    const recentPatients = new Set(recent.map((o) => o.patientId))

    const n = patients.size
    const nRecent = recentPatients.size
    const suppressed = n < SUPPRESSION_THRESHOLD
    const ownerId = owners[theme.id] ?? null

    // Urgent safety breaks the reporting cycle. It does not wait for the
    // threshold, because the threshold protects identity and this protects a
    // person.
    const escalatedImmediately = theme.urgentSafety && nRecent >= URGENT_SAFETY_MIN

    findings.push({
      id: `FD-${theme.id}`,
      themeId: theme.id,
      label: theme.label,
      taxonomyStatus: theme.taxonomyStatus,
      n,
      nLastSevenDays: nRecent,
      published: !suppressed,
      suppressed,
      statement: statementFor(theme, n, nRecent, suppressed, windowWeeks),
      ownerId,
      dueAt: ownerId ? new Date(options.now.getTime() + dueDays * 86_400_000) : null,
      governanceFlag: ownerId ? null : 'finding_without_owner_is_a_governance_failure',
      urgentSafety: theme.urgentSafety,
      escalatedImmediately,
      evidenceTrail:
        'finding → theme observations → responses → source utterance, inside consent scope',
      pathways: [...new Set(all.map((o) => o.pathwayId))].sort(),
    })
  }

  findings.sort((a, b) => b.n - a.n)

  return {
    findings,
    suppressionThreshold: SUPPRESSION_THRESHOLD,
    windowWeeks,
    unowned: findings.filter((f) => f.ownerId === null).length,
    escalations: findings.filter((f) => f.escalatedImmediately).length,
    caveat:
      'Counts are distinct patients, not observations. Suppression is applied before ' +
      'publication and a suppressed cell says so. Findings with no owner are published as a ' +
      'governance failure rather than dropped.',
  }
}

/**
 * The sentence.
 *
 * A cause with a count and a timeframe. Never a rating, never a trend arrow,
 * never a comparison to a peer group — those are the shapes that turn a finding
 * back into a score.
 */
const statementFor = (
  theme: ThemeDefinition,
  n: number,
  nRecent: number,
  suppressed: boolean,
  windowWeeks: number,
): string => {
  if (suppressed) {
    return `Suppressed — fewer than ${SUPPRESSION_THRESHOLD} patients.`
  }
  if (nRecent >= SUPPRESSION_THRESHOLD) {
    return `${nRecent} patients this week: ${lowerFirst(theme.label)}.`
  }
  return `${n} patients in the last ${windowWeeks} weeks: ${lowerFirst(theme.label)}.`
}

/**
 * Lowercase the first letter only.
 *
 * A blanket toLowerCase turns "Letter arrived in a language I do not read" into
 * "...a language i do not read", and a report that cannot spell the first
 * person is not one anybody will trust with a finding.
 */
const lowerFirst = (label: string): string =>
  label.charAt(0).toLowerCase() + label.slice(1)

/**
 * Reject anything score-shaped before it reaches a screen or an export.
 *
 * Not defensive programming — a product rule. Net Promoter, star ratings,
 * satisfaction percentages and decile rankings are the category this product
 * exists outside of, and one of them appearing anywhere collapses the argument.
 */
const SCORE_SHAPES = [
  /net\s*promoter/i,
  /\bnps\b/i,
  /how likely are you to recommend/i,
  /\brecommend score\b/i,
  /\bdecile\b/i,
  /\b\d\s*(?:out of|\/)\s*(?:5|10)\b/i,
  /\bstar rating\b/i,
  /satisfaction score/i,
]

export const assertNoScore = (text: string, context: string): void => {
  for (const shape of SCORE_SHAPES) {
    if (shape.test(text)) {
      throw new Error(
        `${context}: "${text}" is score-shaped (matched ${shape}). This product names causes ` +
          'and owners. The moment a recommend-style score appears, the argument collapses into ' +
          'the incumbent category.',
      )
    }
  }
}

/** Run every published statement past the score guard. */
export const assertReportHasNoScores = (report: FindingsReport): void => {
  for (const finding of report.findings) {
    assertNoScore(finding.statement, `finding ${finding.id}`)
    assertNoScore(finding.label, `finding ${finding.id} label`)
  }
}

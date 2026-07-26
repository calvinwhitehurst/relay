/**
 * Maps the evidence engines onto the designer's data shapes.
 *
 * The component stays hers; this is the only place that knows both sides. When
 * her export changes shape, this file changes and the screen does not.
 */
import type { CohortRow as ReachCohort, ReachChainStep, ReachReport } from '@/lib/evidence/reach'
import type { FairnessPanel } from '@/lib/evidence/fairness'
import type { FindingsReport } from '@/lib/evidence/findings'
import type { LanguageResponseRow } from '@/lib/evidence/load'
import type { AsrRow, CohortRow, FindingRow, LanguageRow, ReachChainRow } from './types'

const LANGUAGE_NAMES: Record<string, string> = {
  'en-GB': 'English', bn: 'Bengali', ur: 'Urdu', pl: 'Polish', so: 'Somali',
  pa: 'Punjabi', ro: 'Romanian', ar: 'Arabic', gu: 'Gujarati', pt: 'Portuguese',
  'zh-Hans': 'Chinese', 'sgn-gb': 'BSL',
}

const name = (code: string) => LANGUAGE_NAMES[code] ?? code

export const toReachChain = (chain: readonly ReachChainStep[]): ReachChainRow[] =>
  chain.map((step, index) => ({
    id: `step-${step.step}`,
    label: step.label,
    sublabel: step.accessibleName.replace(/^Step \d of \d\. /, ''),
    count: step.count,
    // The loss is what the chain exists to name, so it travels with the step.
    note: step.loss && step.loss.count > 0 ? step.loss.reason : null,
    first: index === 0,
    last: index === chain.length - 1,
  }))

export const toCohorts = (report: ReachReport): CohortRow[] =>
  report.rows
    .filter((row: ReachCohort) => row.dimension !== 'format')
    .map((row) => ({
      group:
        row.dimension === 'no_need_recorded'
          ? 'No communication need recorded'
          : `${name(row.cohort)} — spoken`,
      flagged: row.patients,
      sent: row.counts.sends,
      match: row.counts.formatMatched ?? 0,
      reached: row.counts.reachedInFormat ?? 0,
      // Null, not zero. A cohort with no recorded need has an undefined rate,
      // and rendering it as 0% would read as the worst performing group rather
      // than as the one nothing can be measured against.
      pct: row.renderAs === 'value' ? row.reachedInFormatPct : null,
    }))

export const toLanguages = (rows: readonly LanguageResponseRow[]): LanguageRow[] =>
  rows.map((row) => ({
    lang: name(row.language),
    pct: row.ratePct,
    measured: !row.suppressed && !row.unmeasurable,
  }))

export const toAsr = (panel: FairnessPanel): AsrRow[] => {
  const published = panel.rows.filter((r) => !r.suppressed && r.meanAsrConfidence !== null)
  const best = Math.max(...published.map((r) => r.meanAsrConfidence!), 0)
  return published.map((row) => {
    const accuracy = Math.round(row.meanAsrConfidence! * 100)
    const gap = Math.round((row.meanAsrConfidence! - best) * 100)
    return {
      group: row.cohort,
      accuracy,
      gap,
      // Alerts against the configured threshold, not a hunch.
      alert: Math.abs(gap) > panel.thresholdPp,
    }
  })
}

export const toFindings = (report: FindingsReport): FindingRow[] =>
  report.findings.map((finding) => ({
    id: finding.id,
    text: finding.statement,
    source: `${finding.pathways.length} pathway${finding.pathways.length === 1 ? '' : 's'} · last ${report.windowWeeks} weeks`,
    owner: finding.ownerId,
    ownerMissing: finding.ownerId === null,
    status: finding.escalatedImmediately
      ? 'Held'
      : finding.ownerId
        ? 'Open'
        : 'Unassigned',
    statusNote: finding.governanceFlag
      ? 'Governance failure — no owner assigned'
      : finding.escalatedImmediately
        ? 'Urgent safety — escalated immediately'
        : finding.suppressed
          ? 'Suppressed — below threshold'
          : 'Needs review',
    due: finding.dueAt
      ? finding.dueAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
      : null,
  }))

/** Five access criteria. Static — they describe the instrument, not the data. */
export const ACCESS_CRITERIA = [
  {
    label: 'Approachability',
    measures: 'Whether contact was sent in a perceivable format',
    caveat: 'Not whether it was understood',
    measured: true,
  },
  {
    label: 'Acceptability',
    measures: 'Which channels responded',
    caveat: 'Not why others declined',
    measured: true,
  },
  {
    label: 'Availability',
    measures: 'Interpreter latency and approval lag',
    caveat: null,
    measured: true,
  },
  {
    label: 'Affordability',
    measures: 'Marginal cost per rendition',
    caveat: 'Not cost to patient',
    measured: true,
  },
  {
    label: 'Appropriateness',
    measures: 'Format match: recorded versus actual',
    caveat: 'Not clinical appropriateness',
    measured: true,
  },
]

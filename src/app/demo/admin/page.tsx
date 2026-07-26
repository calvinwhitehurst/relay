/**
 * F1 · Admin demo — reach and fairness dashboard.
 *
 * The presentation is the designer's `AdminDashboard`, ported verbatim from
 * `Figma Build V2`. This file does the part she cannot: reads the cohort from
 * Postgres, runs it through the evidence engines, and maps the result onto the
 * shapes her component already expects.
 *
 * Nothing on the page is a literal. Nothing in her component was restyled.
 */
import type { Metadata } from 'next'
import {
  dbDeliveries,
  dbLanguageResponse,
  dbPatients,
  dbThemes,
  dbUtterances,
  sessionSeeded,
} from '@/lib/evidence/db'
import { buildReachReport, reachChain } from '@/lib/evidence/reach'
import { buildFairnessPanel } from '@/lib/evidence/fairness'
import { buildFindings } from '@/lib/evidence/findings'
import { assertReportHasNoScores } from '@/lib/evidence/findings'
import AdminDashboard from './AdminDashboard'
import { ACCESS_CRITERIA, toAsr, toCohorts, toFindings, toLanguages, toReachChain } from './adapt'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Communication reach and equity — Relay' }

const GENERATED = new Date('2026-08-04T09:14:00Z')

export default async function AdminPage() {
  if (!(await sessionSeeded())) {
    return (
      <div style={{ padding: 'var(--space-8)', fontFamily: 'var(--font-family-base)' }}>
        <h1>Communication reach and equity</h1>
        <p>
          No data for this demo session. Run <code>npm run fixtures</code>, then{' '}
          <code>npm run db:seed</code>.
        </p>
      </div>
    )
  }

  const [patients, deliveries, { themes, observations }, utterances, languages] = await Promise.all([
    dbPatients(),
    dbDeliveries(),
    dbThemes(),
    dbUtterances(),
    dbLanguageResponse(),
  ])

  const report = buildReachReport(patients, deliveries)
  const fairness = buildFairnessPanel(utterances, {
    dimension: 'accent_group',
    thresholdPp: 5,
    alertOwner: 'Dr Yemi Adesanya',
  })
  const findings = buildFindings(themes, observations, {
    now: GENERATED,
    owners: {
      'TH-ANTICOAG-RESTART': 'Sam Okonkwo',
      'TH-LETTER-LATE': 'Priya Raman',
      'TH-DOSE-CONFUSION': 'Claire Hutton',
    },
  })

  // A score reaching this screen would collapse the argument into the
  // incumbent category, so it throws rather than renders.
  assertReportHasNoScores(findings)

  return (
    <AdminDashboard
      REACH_CHAIN={toReachChain(reachChain(patients, deliveries))}
      COHORT_GROUPS={toCohorts(report)}
      LANGUAGE_RESPONSE={toLanguages(languages)}
      ACCESS_CRITERIA={ACCESS_CRITERIA}
      ASR_ACCURACY={toAsr(fairness)}
      FINDINGS={toFindings(findings)}
    />
  )
}

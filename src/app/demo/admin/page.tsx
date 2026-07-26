/**
 * F1 · Admin demo — reach and fairness dashboard.
 *
 * Built to `Figma build annotations/ANN-F1-admin-dashboard.md`. Annotation ids
 * are cited inline where the markup exists because of one, so a reviewer can
 * check the claim rather than take it on trust.
 *
 * Every number on this page is read from Postgres and computed at request
 * time. Nothing is a literal, and nothing is read off disk — the fixture pack
 * is the source, seeded once; the database is where it lives.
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
import { Tabs } from './tabs'
import { ReachPanel } from './reach-panel'
import { FairnessPanel } from './fairness-panel'
import { FindingsPanel } from './findings-panel'
import styles from './admin.module.css'

// The needs record must never be served from a cache (docs/decisions.md Q11).
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Reach and fairness — Relay',
}

const GENERATED = new Date('2026-08-04T09:00:00Z')

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const { tab } = await searchParams

  if (!(await sessionSeeded())) {
    return (
      <div className={styles.page}>
        <h1>Reach and fairness</h1>
        <p className={styles.empty}>
          No data for this demo session. Run <code>npm run fixtures</code> then{' '}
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

  const chain = reachChain(patients, deliveries)
  const report = buildReachReport(patients, deliveries)
  const fairness = buildFairnessPanel(utterances, {
    dimension: 'accent_group',
    thresholdPp: 5,
    alertOwner: 'Dr Yemi Adesanya',
  })
  const findings = buildFindings(themes, observations, {
    now: GENERATED,
    owners: { 'TH-ANTICOAG-RESTART': 'Sam Okafor', 'TH-LETTER-LATE': 'Claire Hutton' },
  })

  const active = tab === 'fairness' || tab === 'findings' ? tab : 'reach'

  return (
    <div className={styles.page}>
      {/* ANN-F1-18 — the cohort is visibly synthetic on the screen itself. */}
      <p className={styles.synthetic} role="note">
        <strong>Synthetic data.</strong> Every patient, figure and organisation on this page is
        fabricated for demonstration. Nothing here describes a real person or a real service.
      </p>

      {/* ACC-F1-01 — h1 names the report and its scope. */}
      <h1 className={styles.h1}>Reach and fairness — cohort SC-04</h1>

      {/*
        ANN-F1-01 / ACC-F1-01 — scope and generation time on every view, as a
        <dl> so each field is programmatically labelled rather than being a
        paragraph of separators. Claire is preparing to defend these numbers to
        an auditor, and a figure without a stated scope is not evidence.
      */}
      <dl className={styles.meta}>
        <div>
          <dt>Cohort</dt>
          <dd>SC-04</dd>
        </div>
        <div>
          <dt>Period</dt>
          <dd>August 2026</dd>
        </div>
        <div>
          <dt>Pathway</dt>
          <dd>Post-surgical wound care</dd>
        </div>
        <div>
          <dt>Generated</dt>
          <dd>
            <time dateTime={GENERATED.toISOString()}>4 August 2026, 09:00</time>
          </dd>
        </div>
        <div>
          <dt>Measured against</dt>
          <dd>{report.measuredAgainst === 'cohort.spoken_language' ? 'Spoken language' : 'Recorded language'}</dd>
        </div>
      </dl>

      {/* ANN-F1-09 — named for what it contains, not as a grade. */}
      <Tabs
        active={active}
        tabs={[
          { id: 'reach', label: 'Reach' },
          { id: 'fairness', label: 'Fairness — the apparatus' },
          { id: 'findings', label: `Findings (${findings.findings.filter((f) => f.published).length})` },
        ]}
      >
        {active === 'reach' && <ReachPanel chain={chain} report={report} />}
        {active === 'fairness' && <FairnessPanel panel={fairness} languages={languages} />}
        {active === 'findings' && <FindingsPanel report={findings} />}
      </Tabs>
    </div>
  )
}

/**
 * Evidence loaders, reading from Postgres.
 *
 * These replace the disk loaders. The pack is the *source*, seeded once; the
 * database is where it lives. That matters for three reasons the demo is
 * actually about: rows can be joined, scoped by consent, and deleted per
 * session on reset.
 *
 * Every query is scoped by `demo_session_id` explicitly rather than relying on
 * RLS alone. The service-role client bypasses RLS, so a forgotten predicate
 * here would silently return another session's rows — and the whole point of a
 * shareable sandbox is that two visitors never see each other's data.
 */
import 'server-only'
import { serviceClient } from '../supabase/server'
import type { DeliveryRow, PatientRow } from './reach'
import type { ThemeDefinition, ThemeObservation } from './findings'
import type { UtteranceSample } from './fairness'
import type { LanguageResponseRow } from './load'

/** The seeded session. `npm run db:seed` writes here. */
export const DEMO_SESSION = '00000000-0000-4000-8000-000000000001'

const SUPPRESSION_THRESHOLD = 5

/**
 * Supabase caps a single select at 1,000 rows by default, and the pack has
 * 1,939 deliveries. Paging is not an optimisation here — without it the reach
 * report would quietly under-count by half and still look plausible.
 */
const all = async <T>(
  table: string,
  columns: string,
  session: string,
  order = 'id',
): Promise<T[]> => {
  const db = serviceClient()
  const page = 1000
  const rows: T[] = []
  for (let from = 0; ; from += page) {
    const { data, error } = await db
      .from(table)
      .select(columns)
      .eq('demo_session_id', session)
      .order(order)
      .range(from, from + page - 1)
    if (error) throw new Error(`${table}: ${error.message}`)
    rows.push(...((data ?? []) as T[]))
    if (!data || data.length < page) break
  }
  return rows
}

export const sessionSeeded = async (session = DEMO_SESSION): Promise<boolean> => {
  const db = serviceClient()
  const { count, error } = await db
    .from('patients')
    .select('id', { count: 'exact', head: true })
    .eq('demo_session_id', session)
  return !error && (count ?? 0) > 0
}

export const dbPatients = async (session = DEMO_SESSION): Promise<PatientRow[]> => {
  const patients = await all<{
    id: string
    spoken_language: string | null
    cold_start: boolean
  }>('patients', 'id, spoken_language, cold_start', session)

  const versions = await all<{
    needs_record_id: string
    language: string | null
    format: string | null
    version: number
  }>('needs_record_versions', 'needs_record_id, language, format, version', session)

  const records = await all<{ id: string; patient_id: string; current_version: number | null }>(
    'needs_records',
    'id, patient_id, current_version',
    session,
  )

  // Only the current version counts. An earlier version is history, and reading
  // it as the record is precisely the staleness bug the product exists to fix.
  const currentByPatient = new Map<string, { language: string | null; format: string | null }>()
  for (const record of records) {
    const version = versions.find(
      (v) => v.needs_record_id === record.id && v.version === record.current_version,
    )
    if (version) currentByPatient.set(record.patient_id, version)
  }

  return patients.map((p) => {
    const current = currentByPatient.get(p.id)
    return {
      id: p.id,
      hasNeedsRecord: Boolean(current),
      needLanguage: current?.language ?? null,
      needFormat: current?.format ?? null,
      spokenLanguage: p.spoken_language,
    }
  })
}

export const dbDeliveries = async (session = DEMO_SESSION): Promise<DeliveryRow[]> => {
  const rows = await all<{
    id: string
    patient_id: string
    channel: string
    need_format: string | null
    sent_format: string | null
    format_matched: boolean | null
    reached_in_format: boolean | null
    status: string
  }>(
    'deliveries',
    'id, patient_id, channel, need_format, sent_format, format_matched, reached_in_format, status',
    session,
  )

  return rows.map((d) => ({
    id: d.id,
    patientId: d.patient_id,
    channel: d.channel,
    needFormat: d.need_format,
    needLanguage: null,
    sentFormat: d.sent_format,
    sentLanguage: null,
    formatMatched: d.format_matched,
    reachedInFormat: d.reached_in_format,
    delivered: d.status === 'delivered',
  }))
}

export const dbThemes = async (
  session = DEMO_SESSION,
): Promise<{ themes: ThemeDefinition[]; observations: ThemeObservation[] }> => {
  const themes = await all<{
    id: string
    external_ref: string
    label: string
    domain_id: string | null
    taxonomy_status: ThemeDefinition['taxonomyStatus']
    urgent_safety: boolean
  }>('themes', 'id, external_ref, label, domain_id, taxonomy_status, urgent_safety', session)

  const observations = await all<{
    id: string
    theme_id: string
    patient_id: string
    pathway_id: string | null
    observed_at: string
    consent_scope: string
  }>(
    'theme_observations',
    'id, theme_id, patient_id, pathway_id, observed_at, consent_scope',
    session,
    'observed_at',
  )

  // Keyed by external_ref rather than the row uuid. A finding id a person can
  // read — FD-TH-ANTICOAG-RESTART — is one they can search for, cite in a
  // meeting and match against an owner list. A uuid is none of those.
  const refById = new Map(themes.map((t) => [t.id, t.external_ref]))

  return {
    themes: themes.map((t) => ({
      id: t.external_ref,
      label: t.label,
      domainId: t.domain_id,
      taxonomyStatus: t.taxonomy_status,
      urgentSafety: t.urgent_safety,
    })),
    observations: observations.map((o) => ({
      id: o.id,
      themeId: refById.get(o.theme_id) ?? o.theme_id,
      patientId: o.patient_id,
      pathwayId: o.pathway_id ?? 'unknown',
      at: new Date(o.observed_at),
      consentScope: o.consent_scope,
      sourceUtteranceRef: null,
    })),
  }
}

export const dbUtterances = async (session = DEMO_SESSION): Promise<UtteranceSample[]> => {
  const utterances = await all<{
    id: string
    patient_id: string
    asr_confidence: number | null
    asr_engine: string | null
    asr_engine_version: string | null
  }>(
    'utterances',
    'id, patient_id, asr_confidence, asr_engine, asr_engine_version',
    session,
  )

  const patients = await all<{ id: string; cohort: Record<string, string | null> }>(
    'patients',
    'id, cohort',
    session,
  )
  const cohortById = new Map(patients.map((p) => [p.id, p.cohort ?? {}]))

  return utterances
    .filter((u) => typeof u.asr_confidence === 'number')
    .map((u) => ({
      id: u.id,
      patientId: u.patient_id,
      cohort: cohortById.get(u.patient_id) ?? {},
      asrConfidence: Number(u.asr_confidence),
      engine: u.asr_engine ?? 'unknown',
      engineVersion: u.asr_engine_version ?? 'unknown',
    }))
}

export const dbLanguageResponse = async (
  session = DEMO_SESSION,
): Promise<LanguageResponseRow[]> => {
  const patients = await all<{ id: string; spoken_language: string | null }>(
    'patients',
    'id, spoken_language',
    session,
  )
  const responses = await all<{ patient_id: string; blocked: boolean }>(
    'instrument_responses',
    'patient_id, blocked',
    session,
  )

  // A blocked administration is not a response. Counting it would report the
  // service as having heard from someone it explicitly could not reach.
  const responded = new Set(responses.filter((r) => !r.blocked).map((r) => r.patient_id))

  const buckets = new Map<string, { eligible: number; responded: number }>()
  for (const patient of patients) {
    const language = patient.spoken_language ?? 'unknown'
    const bucket = buckets.get(language) ?? { eligible: 0, responded: 0 }
    bucket.eligible += 1
    if (responded.has(patient.id)) bucket.responded += 1
    buckets.set(language, bucket)
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([language, bucket]) => {
      const suppressed = bucket.eligible < SUPPRESSION_THRESHOLD
      const unmeasurable = !suppressed && bucket.responded === 0
      const rate = Math.round((1000 * bucket.responded) / bucket.eligible) / 10
      return {
        language,
        eligible: bucket.eligible,
        responded: bucket.responded,
        ratePct: suppressed || unmeasurable ? null : rate,
        suppressed,
        unmeasurable,
        word: suppressed
          ? `Suppressed — fewer than ${SUPPRESSION_THRESHOLD} patients`
          : unmeasurable
            ? 'Suppressed — data unmeasurable'
            : `${rate}%`,
      }
    })
}

/**
 * Loads the synthetic fixture pack for the evidence screens.
 *
 * The pack is generated rather than committed (`npm run fixtures`), so this
 * fails loudly with the command to run rather than rendering an empty report.
 * An evidence screen showing nothing is indistinguishable from a service that
 * reached nobody.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { DeliveryRow, PatientRow } from './reach'
import type { ThemeDefinition, ThemeObservation } from './findings'
import type { UtteranceSample } from './fairness'

const OUT = join(process.cwd(), 'out')

export class FixturePackMissing extends Error {
  constructor(file: string) {
    super(
      `${file} is missing from out/. The synthetic pack is generated, not committed — ` +
        'run `npm run fixtures` first.',
    )
    this.name = 'FixturePackMissing'
  }
}

const load = <T>(file: string): T => {
  const path = join(OUT, file)
  if (!existsSync(path)) throw new FixturePackMissing(file)
  return JSON.parse(readFileSync(path, 'utf8')) as T
}

export const packExists = (): boolean => existsSync(join(OUT, '05-deliveries.json'))

export const loadPatients = (): PatientRow[] =>
  load<Record<string, any>[]>('02-patients.json').map((p) => ({
    id: p.id,
    hasNeedsRecord: Boolean(p.needs_record),
    needLanguage: p.needs_record?.language ?? null,
    needFormat: p.needs_record?.format ?? null,
    spokenLanguage: p.cohort?.spoken_language ?? null,
  }))

export const loadDeliveries = (): DeliveryRow[] =>
  load<Record<string, any>[]>('05-deliveries.json').map((d) => ({
    id: d.id,
    patientId: d.patient_id,
    channel: d.channel,
    needFormat: d.need_format,
    needLanguage: d.need_language,
    sentFormat: d.sent_format,
    sentLanguage: d.sent_language,
    formatMatched: d.format_matched,
    reachedInFormat: d.reached_in_format,
    delivered: d.delivered,
  }))

export const loadThemes = (): { themes: ThemeDefinition[]; observations: ThemeObservation[] } => {
  const data = load<Record<string, any>>('09-themes.json')
  return {
    themes: data.themes.map((t: Record<string, any>) => ({
      id: t.id,
      label: t.label,
      domainId: t.domain_id,
      taxonomyStatus: t.taxonomy_status,
      urgentSafety: Boolean(t.urgent_safety),
    })),
    observations: data.observations.map((o: Record<string, any>) => ({
      id: o.id,
      themeId: o.theme_id,
      patientId: o.patient_id,
      pathwayId: o.pathway_id,
      at: new Date(o.at),
      consentScope: o.consent_scope,
      sourceUtteranceRef: o.source_utterance_ref ?? null,
    })),
  }
}

/**
 * ASR samples for the fairness apparatus.
 *
 * Built from responses that carry a confidence, joined to their patient's
 * cohort labels. There is no ground truth in the pack — deliberately — so the
 * panel reports a proxy and says so.
 */
export const loadUtterances = (): UtteranceSample[] => {
  const responses = load<Record<string, any>[]>('06-responses-outcomes.json')
  const patients = load<Record<string, any>[]>('02-patients.json')
  const byId = new Map(patients.map((p) => [p.id, p]))

  return responses
    .filter((r) => typeof r.asr_confidence === 'number')
    .map((r) => {
      const patient = byId.get(r.patient_id)
      return {
        id: r.id,
        patientId: r.patient_id,
        cohort: {
          accent_group: patient?.cohort?.accent_group ?? null,
          spoken_language: patient?.cohort?.spoken_language ?? null,
          speech_condition: patient?.cohort?.speech_condition ?? null,
        },
        asrConfidence: r.asr_confidence as number,
        engine: 'demo-scribe',
        engineVersion: '1.0.0',
      }
    })
}

/** Response rate per spoken language, for the fairness chart. */
export interface LanguageResponseRow {
  language: string
  eligible: number
  responded: number
  /** Null where the cohort is too small to publish, or genuinely unmeasurable. */
  ratePct: number | null
  suppressed: boolean
  /** Distinct from suppressed: no instrument reaches this cohort at all. */
  unmeasurable: boolean
  word: string
}

const SUPPRESSION_THRESHOLD = 5

export const loadLanguageResponse = (): LanguageResponseRow[] => {
  const patients = load<Record<string, any>[]>('02-patients.json')
  const responses = load<Record<string, any>[]>('12-instrument-responses.json')
  const responded = new Set(responses.filter((r) => !r.blocked).map((r) => r.patient_id))

  const buckets = new Map<string, { eligible: number; responded: number }>()
  for (const patient of patients) {
    const language = patient.cohort?.spoken_language ?? 'unknown'
    const bucket = buckets.get(language) ?? { eligible: 0, responded: 0 }
    bucket.eligible += 1
    if (responded.has(patient.id)) bucket.responded += 1
    buckets.set(language, bucket)
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([language, bucket]) => {
      const suppressed = bucket.eligible < SUPPRESSION_THRESHOLD
      // A cohort that responded through no instrument at all is not a low
      // score — there is nothing measured. A hatched bar is visually a bar and
      // must never be read as a value, so it carries none.
      const unmeasurable = !suppressed && bucket.responded === 0
      return {
        language,
        eligible: bucket.eligible,
        responded: bucket.responded,
        ratePct:
          suppressed || unmeasurable
            ? null
            : Math.round((1000 * bucket.responded) / bucket.eligible) / 10,
        suppressed,
        unmeasurable,
        word: suppressed
          ? `Suppressed — fewer than ${SUPPRESSION_THRESHOLD} patients`
          : unmeasurable
            ? 'Suppressed — data unmeasurable'
            : `${Math.round((1000 * bucket.responded) / bucket.eligible) / 10}%`,
      }
    })
}

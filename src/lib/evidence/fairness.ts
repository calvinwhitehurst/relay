/**
 * The fairness panel.
 *
 * This module shows *instrumentation*, not results: cohort labels attached, a
 * metric computed, a threshold configured, an alert owner named. The numbers
 * are synthetic and the panel says so in the object itself.
 *
 * That restraint is the whole design. Claiming a measured fairness result off a
 * synthetic cohort would be the single most damaging thing in this product,
 * because per-cohort accuracy is the exact claim its credibility rests on. So
 * the shape of this module makes the claim hard to make by accident:
 *
 *   `measurementStatus` is computed, never passed in. There is no argument that
 *   marks a panel as measured.
 *
 *   A word error rate requires ground-truth transcripts as a *typed input*.
 *   Without them the metric is named `mean_asr_confidence` and labelled a
 *   proxy, because you cannot compute WER without something to compare against
 *   and five synthetic patients do not provide it.
 *
 *   ASR confidence and extraction confidence never mix. They are separate
 *   measurements answering different questions — was the audio heard, and was
 *   the answer understood — and averaging them produces a number that means
 *   nothing.
 */

export interface UtteranceSample {
  id: string
  patientId: string
  /** Cohort labels. See `consentedLabels` — holding these may itself require
   *  consent the platform does not have. */
  cohort: Record<string, string | null>
  /** How well the recogniser heard the audio. Never extraction confidence. */
  asrConfidence: number
  engine: string
  engineVersion: string
}

export interface GroundTruth {
  utteranceId: string
  /** A human transcript to measure against. Without these there is no word
   *  error rate, only a proxy. */
  referenceTranscript: string
  hypothesisTranscript: string
}

export interface DetectorReliability {
  detector: string
  detectorVersion: string
  language: string
  modality: string
  /** Per language, never a global constant. Somali is a known weak point for
   *  text language identification and cannot share Polish's threshold. */
  threshold: number
  sampleSize: number | null
  isSynthetic: boolean
}

export type MeasurementStatus =
  /** Apparatus demonstrated, numbers manufactured. The only status a synthetic
   *  cohort can produce. */
  | 'synthetic_instrumentation'
  /** A real measurement from ground-truth transcripts. Reachable only by
   *  supplying them. */
  | 'measured_word_error_rate'

export interface CohortFairnessRow {
  cohort: string
  dimension: string
  n: number
  /** Null where suppressed — never a number a reader might quote. */
  meanAsrConfidence: number | null
  wordErrorRate: number | null
  suppressed: boolean
  word: string
}

export interface FairnessPanel {
  measurementStatus: MeasurementStatus
  /** Prominent, and not optional. Rendered wherever a number from this panel
   *  appears, including in an export. */
  caveat: string
  metric: string
  metricIsProxy: boolean
  rows: readonly CohortFairnessRow[]
  /** Percentage points between the best and worst *published* cohort. Null
   *  where fewer than two cohorts clear suppression. */
  observedGapPp: number | null
  thresholdPp: number
  alertRaised: boolean
  /** Never queued without an owner. */
  alertOwner: string
  /** Per-language detection thresholds, so a reader can see that no global
   *  constant is in play. */
  perLanguageThresholds: readonly DetectorReliability[]
  adaptiveAction: string
  knownLimits: readonly string[]
  /** Cohort dimensions in use, for the consent question this raises. */
  consentedLabels: readonly string[]
}

const SUPPRESSION_THRESHOLD = 5

export interface FairnessOptions {
  dimension?: string
  thresholdPp?: number
  alertOwner?: string
  /** Supply these and the panel reports a real word error rate. Omit them and
   *  it reports a proxy and says so. There is no third option. */
  groundTruth?: readonly GroundTruth[]
  detectorReliability?: readonly DetectorReliability[]
}

/** Levenshtein distance over word tokens. */
const editDistance = (a: readonly string[], b: readonly string[]): number => {
  const rows = a.length + 1
  const cols = b.length + 1
  let previous = Array.from({ length: cols }, (_, j) => j)
  for (let i = 1; i < rows; i += 1) {
    const current = [i, ...Array<number>(cols - 1).fill(0)]
    for (let j = 1; j < cols; j += 1) {
      current[j] =
        a[i - 1] === b[j - 1]
          ? previous[j - 1]!
          : 1 + Math.min(previous[j]!, current[j - 1]!, previous[j - 1]!)
    }
    previous = current
  }
  return previous[cols - 1]!
}

const tokens = (text: string): string[] =>
  text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter(Boolean)

const wordErrorRate = (samples: readonly GroundTruth[]): number | null => {
  if (!samples.length) return null
  let errors = 0
  let words = 0
  for (const sample of samples) {
    const reference = tokens(sample.referenceTranscript)
    const hypothesis = tokens(sample.hypothesisTranscript)
    errors += editDistance(reference, hypothesis)
    words += reference.length
  }
  return words === 0 ? null : errors / words
}

export const buildFairnessPanel = (
  utterances: readonly UtteranceSample[],
  options: FairnessOptions = {},
): FairnessPanel => {
  const dimension = options.dimension ?? 'accent_group'
  const thresholdPp = options.thresholdPp ?? 5
  const alertOwner = options.alertOwner ?? 'SYN-S3'
  const groundTruth = options.groundTruth ?? []

  // The status is derived from whether ground truth was supplied. There is no
  // parameter that sets it, so no caller can label a synthetic panel measured.
  const hasGroundTruth = groundTruth.length > 0
  const measurementStatus: MeasurementStatus = hasGroundTruth
    ? 'measured_word_error_rate'
    : 'synthetic_instrumentation'

  const truthByUtterance = new Map(groundTruth.map((g) => [g.utteranceId, g]))

  const buckets = new Map<string, UtteranceSample[]>()
  for (const utterance of utterances) {
    const key = utterance.cohort[dimension] ?? 'unknown'
    const list = buckets.get(key) ?? []
    list.push(utterance)
    buckets.set(key, list)
  }

  const rows: CohortFairnessRow[] = [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([cohort, samples]) => {
      const suppressed = samples.length < SUPPRESSION_THRESHOLD
      const truth = samples
        .map((s) => truthByUtterance.get(s.id))
        .filter((g): g is GroundTruth => Boolean(g))

      return {
        cohort,
        dimension,
        n: samples.length,
        // A suppressed cell reports no number at all. Reporting one and asking
        // the reader not to quote it is not suppression.
        meanAsrConfidence: suppressed
          ? null
          : Math.round((samples.reduce((sum, s) => sum + s.asrConfidence, 0) / samples.length) * 1000) / 1000,
        wordErrorRate: suppressed || !truth.length ? null : Math.round(wordErrorRate(truth)! * 1000) / 1000,
        suppressed,
        word: suppressed ? `Suppressed — fewer than ${SUPPRESSION_THRESHOLD} recordings` : cohort,
      }
    })

  const published = rows.filter((r) => !r.suppressed && r.meanAsrConfidence !== null)
  const observedGapPp =
    published.length < 2
      ? null
      : Math.round(
          (Math.max(...published.map((r) => r.meanAsrConfidence!)) -
            Math.min(...published.map((r) => r.meanAsrConfidence!))) *
            1000,
        ) / 10

  return {
    measurementStatus,
    caveat: hasGroundTruth
      ? `Word error rate measured against ${groundTruth.length} human reference transcripts. ` +
        'A real measurement over a small sample, not a population result.'
      : 'SYNTHETIC — apparatus only. Cohort labels are attached, a metric is computed, a ' +
        'threshold is configured and an owner is named. The numbers are manufactured and ' +
        'must not be presented as a measured fairness result to anyone.',
    metric: hasGroundTruth
      ? 'word error rate against human reference transcripts'
      : 'mean per-utterance ASR confidence (a proxy for word error rate, not a substitute)',
    metricIsProxy: !hasGroundTruth,
    rows,
    observedGapPp,
    thresholdPp,
    alertRaised: observedGapPp !== null && observedGapPp > thresholdPp,
    alertOwner,
    perLanguageThresholds: options.detectorReliability ?? [],
    adaptiveAction:
      'Where a cohort is served materially worse by one capture channel, the default capture ' +
      'channel changes for that cohort. The system adapts, not the patient.',
    knownLimits: [
      ...(hasGroundTruth
        ? []
        : [
            'ASR confidence is a stand-in for word error rate. Real measurement needs ' +
              'transcribed reference audio, which no fixture can supply.',
          ]),
      'Response propensity in the fixture is a generator parameter with cohort terms in it. ' +
        'It is not a model of behaviour and must not be presented as one.',
      'Cohort labels assume consent this platform does not model. Whether per-cohort ' +
        'measurement is achievable without collecting characteristics patients have not ' +
        'agreed to share is unresolved — see risk Q6.',
    ],
    consentedLabels: [dimension],
  }
}

/**
 * Guard for anything that renders or exports a fairness number.
 *
 * Throws on a synthetic panel that has not been labelled. A caller cannot
 * forget the disclaimer, because forgetting it is what turns instrumentation
 * into a claim.
 */
export const assertLabelled = (panel: FairnessPanel, context: string): void => {
  if (panel.measurementStatus === 'synthetic_instrumentation' && !panel.caveat.includes('SYNTHETIC')) {
    throw new Error(
      `${context}: a synthetic fairness panel must carry its caveat wherever it is rendered ` +
        'or exported. An unlabelled synthetic number is a claim.',
    )
  }
}

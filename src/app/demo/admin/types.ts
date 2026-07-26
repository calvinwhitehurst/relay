/**
 * The shapes the designer's AdminDashboard expects.
 *
 * Taken from the constants she hardcoded, so the component is unchanged and the
 * data is real. Keeping her names and field names verbatim means a re-export
 * drops straight in.
 */

export interface ReachChainRow {
  id: string
  label: string
  sublabel: string
  count: number
  note: string | null
  first: boolean
  last: boolean
}

export interface CohortRow {
  group: string
  flagged: number
  sent: number
  match: number
  reached: number
  /** Null renders as "No data" rather than as zero — an undefined rate and a
   *  measured zero are different facts. */
  pct: number | null
}

export interface LanguageRow {
  lang: string
  pct: number | null
  /** False renders hatched with no value. There is no number to show. */
  measured: boolean
}

export interface AsrRow {
  group: string
  accuracy: number
  gap: number
  alert: boolean
}

export interface FindingRow {
  id: string
  text: string
  source: string
  owner: string | null
  ownerMissing: boolean
  status: string
  statusNote: string
  due: string | null
}

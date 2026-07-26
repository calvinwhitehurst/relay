/**
 * The channel ladder resolver.
 *
 * Orders the permitted channels for a patient from the needs record, filters
 * them by consent and quiet hours, and reports the lock event, recall window
 * and marginal cost of each rung — all read from the blueprint, never
 * hardcoded.
 *
 * Every rung is returned, including the excluded ones, with the reason it was
 * excluded. A ladder that silently drops a rung is a ladder nobody can audit,
 * and "due regard to digital inclusion" has to be evidenced rather than
 * asserted.
 */
import {
  capability,
  getChannel,
  getLanguageClass,
  lockEventOf,
  type Channel,
} from '../blueprint/loader'

export type LanguageClassId = 'written_spoken' | 'signed' | 'tactile'

export interface Consent {
  scope: string
  granted: boolean
  expiresAt?: Date | null
}

export interface NeedsRecord {
  format: string | null
  language: string | null
  languageClass: LanguageClassId
  channelPreference: readonly string[]
  permittedChannels: readonly string[]
  communicationSupport: readonly string[]
  deafblind: boolean
  consent: readonly Consent[]
}

export type PayloadType = 'inform' | 'ask_structured' | 'ask_open' | 'instrument'

export interface QuietHours {
  /** Local hour the quiet period starts, inclusive. */
  from: number
  /** Local hour it ends, exclusive. */
  to: number
}

export interface ResolveOptions {
  payloadType: PayloadType
  /** Session-relative clock. Advancing this is what closes recall windows. */
  now: Date
  quietHours?: QuietHours
  /**
   * Interpreter supply.
   *
   * Modelled as a real constraint rather than a simulated one: when supply is
   * exhausted the interpreter channels are filtered with a reason, exactly as
   * they would be by a booking system returning nothing. A demo where an
   * interpreter is always instantly available misrepresents the constraint that
   * actually governs this market.
   */
  interpreterAvailable?: boolean
}

export type ExclusionReason =
  | 'not_permitted'
  | 'consent_withdrawn'
  | 'consent_expired'
  | 'quiet_hours'
  | 'capability_missing'
  | 'blocked_by_language_class'
  | 'requires_sight'
  | 'requires_hearing'
  | 'requires_channel_class_change'
  | 'interpreter_unavailable'

export interface Rung {
  channelId: string
  label: string
  rank: number
  permitted: boolean
  reason: ExclusionReason | null
  /** Shown next to a filtered rung. Plain language, no jargon. */
  reasonWord: string | null
  lockEvent: string
  recallWindow: string | null
  locksAt: Date | null
  correctionMode: string
  marginalCost: string
  /** True where re-rendering could never fix this rung — the text path for a
   *  signed language. Rendered greyed and labelled, never silently hidden. */
  reRenderingCannotFix: boolean
}

export interface Resolution {
  rungs: readonly Rung[]
  /** The rung that will actually be used, or null where nothing resolves. */
  selected: Rung | null
  /** Set when the language class forces a channel class change. */
  channelClassChange: {
    to: string
    communicationSupport: string | null
    why: string
  } | null
  /** Everything the ladder ruled out, in order, for the audit trail. */
  excluded: readonly Rung[]
}

const REASON_WORDS: Record<ExclusionReason, string> = {
  not_permitted: 'Not permitted on this record',
  consent_withdrawn: 'You asked us not to use this',
  consent_expired: 'Consent has expired',
  quiet_hours: 'Outside the hours you agreed',
  capability_missing: 'This channel cannot carry this message',
  blocked_by_language_class: 'Blocked — video cannot be used for hands-on interpreting',
  requires_sight: 'Blocked — this cannot be read without sight',
  requires_hearing: 'Blocked — this cannot be heard',
  requires_channel_class_change: 'Re-rendering cannot fix this',
  interpreter_unavailable: 'No interpreter available — supply, not preference',
}

/** Consent scope required per channel. Voice and video are calls; the rest are
 *  written contacts under the general care-communications scope. */
const CONSENT_SCOPE: Record<string, string> = {
  voice: 'phone_calls',
  video: 'phone_calls',
}
const DEFAULT_SCOPE = 'care_communications'

const consentFor = (record: NeedsRecord, channelId: string, now: Date): ExclusionReason | null => {
  const scope = CONSENT_SCOPE[channelId] ?? DEFAULT_SCOPE
  const entry = record.consent.find((c) => c.scope === scope)
  if (!entry) return null
  if (!entry.granted) return 'consent_withdrawn'
  if (entry.expiresAt && entry.expiresAt.getTime() <= now.getTime()) return 'consent_expired'
  return null
}

const inQuietHours = (now: Date, quiet: QuietHours | undefined): boolean => {
  if (!quiet) return false
  const hour = now.getHours()
  return quiet.from <= quiet.to
    ? hour >= quiet.from && hour < quiet.to
    : hour >= quiet.from || hour < quiet.to
}

/** Quiet hours apply to channels that interrupt. A letter arriving at 3am
 *  wakes nobody. */
const INTERRUPTS = new Set(['voice', 'video', 'sms'])

/** Which capability a payload type needs. */
const CAPABILITY_FOR: Record<PayloadType, string> = {
  inform: 'inform',
  ask_structured: 'ask_structured',
  ask_open: 'ask_open',
  instrument: 'ask_structured',
}

/** ISO 8601 duration → milliseconds. Only the forms the blueprint uses. */
const durationMs = (iso: string | null): number | null => {
  if (!iso) return null
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/)
  if (!match) return null
  const [, h, m, s] = match
  return ((Number(h ?? 0) * 60 + Number(m ?? 0)) * 60 + Number(s ?? 0)) * 1000
}

const buildRung = (
  channel: Channel,
  rank: number,
  now: Date,
  exclusion: ExclusionReason | null,
  reRenderingCannotFix = false,
): Rung => {
  const m = channel.mutability
  const window = typeof m.recall_window === 'string' ? m.recall_window : null
  const ms = durationMs(window)

  return {
    channelId: channel.id,
    label: channel.label,
    rank,
    permitted: exclusion === null,
    reason: exclusion,
    reasonWord: exclusion ? REASON_WORDS[exclusion] : null,
    lockEvent: lockEventOf(channel.id).name,
    recallWindow: window,
    locksAt: ms === null ? null : new Date(now.getTime() + ms),
    correctionMode: m.correction_mode,
    marginalCost: m.marginal_cost,
    reRenderingCannotFix,
  }
}

/**
 * Resolve the ladder.
 *
 * Signed and tactile languages short-circuit: they are a channel class change,
 * not a ranking problem. The text rungs are still returned so the UI can grey
 * them and say why, because hiding them loses the argument.
 */
export const resolveLadder = (record: NeedsRecord, options: ResolveOptions): Resolution => {
  const { now, payloadType, quietHours } = options
  const needed = CAPABILITY_FOR[payloadType]

  // ---- channel class change, before any ranking
  if (record.languageClass !== 'written_spoken') {
    const languageClass = getLanguageClass(record.languageClass)
    const target = (languageClass.resolves_to as { channel?: string; communication_support?: string }) ?? {}
    const blocked = new Set(languageClass.blocks ?? [])

    // Deafblind blocks video even where the language class would resolve to it.
    const resolvedChannel =
      record.deafblind && (target.channel === 'video' || blocked.has('video'))
        ? 'in_person'
        : (target.channel ?? 'in_person')

    /**
     * Signed and tactile are both channel class changes, and they are not the
     * same one.
     *
     * For a *signed* language, the text path genuinely cannot carry the
     * message: BSL has its own grammar and re-rendering English at any reading
     * level does not produce it. Every text rung is labelled accordingly.
     *
     * For a *tactile* language the reader is deafblind, and braille is not a
     * failed substitute for speech — it is how they read. Blocking it would be
     * the same error in the opposite direction. So only the channels the class
     * explicitly blocks, plus the ones that need hearing, are excluded; the
     * rest rank normally.
     */
    const isSigned = record.languageClass === 'signed'

    // A deafblind reader can use neither an unaided ear nor an unaided eye.
    // Braille is the one written channel that survives, which is why it is
    // absent from both sets below.
    const needsHearing = new Set(['voice'])
    const needsSight = record.deafblind ? new Set(['letter']) : new Set<string>()

    const interpreterChannels = new Set(['video', 'in_person'])

    const exclusionFor = (id: string): ExclusionReason | null => {
      // Supply first. An interpreter channel with no interpreter is unavailable
      // whatever the language class resolves to, and saying so is the honest
      // answer — Q8 in the risk register asks whether better routing improves
      // access or merely redistributes a shortage.
      if (options.interpreterAvailable === false && interpreterChannels.has(id)) {
        return 'interpreter_unavailable'
      }
      if (id === resolvedChannel) return null
      if (blocked.has(id) || (record.deafblind && id === 'video')) return 'blocked_by_language_class'
      if (isSigned) return 'requires_channel_class_change'
      if (needsHearing.has(id)) return 'requires_hearing'
      if (needsSight.has(id)) return 'requires_sight'
      // Tactile: a written or embossed channel still works. Fall through to the
      // ordinary consent and capability checks rather than assuming.
      if (!supportsPayload(id, needed)) return 'capability_missing'
      return consentFor(record, id, now)
    }

    const rungs = record.permittedChannels.map((id, index) =>
      buildRung(getChannel(id), index, now, exclusionFor(id), isSigned && id !== resolvedChannel && !blocked.has(id)),
    )

    const resolved =
      rungs.find((r) => r.channelId === resolvedChannel) ??
      buildRung(getChannel(resolvedChannel), rungs.length, now, null)
    const all = rungs.some((r) => r.channelId === resolvedChannel) ? rungs : [...rungs, resolved]

    /**
     * A conversation resolves to the interpreter channel. A one-way letter does
     * not need one — a deafblind patient reads the braille copy, and booking an
     * in-person interpreter to hand it over would waste the scarcest resource
     * in the system.
     */
    const conversational = payloadType !== 'inform'
    /**
     * A one-way contact prefers a permitted channel the patient can use
     * unaided — braille for a deafblind reader — and falls back to the
     * interpreter channel where none exists, which is the BSL case: no text
     * rendition is valid at any reading level, so even a letter goes by video.
     *
     * Null only when nothing resolves at all, which is what happens when
     * interpreter supply is exhausted. The screen must say so rather than
     * silently dropping to a channel the patient cannot use.
     */
    const unaided = all.find((r) => r.permitted && r.channelId !== resolvedChannel)
    const selected = conversational
      ? (resolved.permitted ? resolved : null)
      : (unaided ?? (resolved.permitted ? resolved : null))

    return {
      rungs: all,
      selected,
      channelClassChange: {
        to: resolvedChannel,
        communicationSupport: target.communication_support ?? 'interpreter',
        why: languageClass.description,
      },
      excluded: all.filter((r) => !r.permitted),
    }
  }

  // ---- ordinary ranking
  const ordered = [
    ...record.channelPreference,
    ...record.permittedChannels.filter((id) => !record.channelPreference.includes(id)),
  ]

  const rungs = ordered.map((id, index) => {
    const channel = getChannel(id)

    let exclusion: ExclusionReason | null = null
    if (!record.permittedChannels.includes(id)) {
      exclusion = 'not_permitted'
    } else if (!supportsPayload(id, needed)) {
      exclusion = 'capability_missing'
    } else {
      exclusion = consentFor(record, id, now)
      if (!exclusion && INTERRUPTS.has(id) && inQuietHours(now, quietHours)) {
        exclusion = 'quiet_hours'
      }
    }

    return buildRung(channel, index, now, exclusion)
  })

  const selected = rungs.find((r) => r.permitted) ?? null

  return {
    rungs,
    selected,
    channelClassChange: null,
    excluded: rungs.filter((r) => !r.permitted),
  }
}

const supportsPayload = (channelId: string, needed: string): boolean => {
  const value = capability(channelId, needed)
  // A qualified mode is still support — a letter carries ask_structured as
  // "reply_by_code_or_qr", which is a real if narrow capability.
  return value !== null && value !== false
}

/** Whether a delivery on this rung can still be recalled at `now`. Advancing
 *  the demo clock past this is what makes a letter unrecallable on screen. */
export const isRecallable = (rung: Rung, now: Date): boolean => {
  if (rung.recallWindow === 'in_session' || rung.recallWindow === 'until_session_start') return true
  if (!rung.locksAt) return false
  return now.getTime() < rung.locksAt.getTime()
}

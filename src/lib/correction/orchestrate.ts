/**
 * The correction orchestrator.
 *
 * When the language on a contact turns out to be wrong, every channel that can
 * still be changed is changed, and every channel that cannot is reported as
 * unrecallable rather than silently accepted.
 *
 * The resolution order, the guards and the hold policy all come from
 * `correction_policy` in the blueprint. Nothing here invents a rule; this
 * module is the machinery that carries them out.
 *
 * Two things make this the payoff rather than a feature:
 *
 *   The same code returns a different answer as the clock moves. At T+0 the
 *   letter recalls; at T+4h it does not.
 *
 *   Track A and track B are separated. A detection re-renders in-flight
 *   contacts immediately; it writes the needs record as *provisional* and waits
 *   for an asserted source. One utterance is weak evidence about a person.
 */
import { correctionPolicy, getChannel, getLanguageClass } from '../blueprint/loader'
import type { LanguageClassId } from '../ladder/resolve'

export type ContactState =
  | 'pre_dispatch'
  | 'queued'
  | 'dispatched'
  | 'in_session'
  | 'interpreter_booked'

export interface InFlightContact {
  id: string
  channel: string
  state: ContactState
  /** When the contact entered its current state. The recall window runs from
   *  here, so this is what the demo clock is measured against. */
  since: Date
  language: string
  format: string | null
}

export type CorrectionOutcome =
  | 'corrected_in_session'
  | 'recalled'
  | 'superseded'
  | 'unrecallable'
  | 'rebooking_required'
  | 'held'

export interface ResolvedContact {
  contactId: string
  channel: string
  outcome: CorrectionOutcome
  /** Every state carries a word. Never colour alone, and never a bare code. */
  word: string
  lockEvent: string
  /** Null where the channel has no window — a live session, or a channel that
   *  locks the instant it dispatches. */
  locksAt: Date | null
  windowRemainingMs: number | null
  marginalCost: string
  correctionMode: string
  /** Set where the correction costs money or time the service must account for. */
  arrivalLagDays: number | null
  /** Set where a guard requires a named human before the correction proceeds. */
  approverRequired: boolean
  reason: string
  /** Every corrected rendition re-enters the safety gate. Urgency never
   *  bypasses entity fidelity. */
  requiresGate: boolean
  /** A corrected easy read re-enters human review and never inherits a prior
   *  approval. */
  requiresReview: boolean
}

export type TriggerSourceId =
  | 'inbound_language_detected'
  | 'patient_explicit'
  | 'staff_correction'
  | 'interpreter_report'
  | 'comprehension_failure'

export interface CorrectionInput {
  patientId: string
  trigger: TriggerSourceId
  fromLanguage: string
  toLanguage: string
  toLanguageClass: LanguageClassId
  /** Detection confidence, 0–1. Drives the hold policy. */
  confidence: number
  now: Date
  contacts: readonly InFlightContact[]
  deafblind?: boolean
  /** Formats that require human review before send. */
  reviewFormats?: readonly string[]
}

export interface CorrectionResult {
  contacts: readonly ResolvedContact[]
  /** Track B. What happens to the canonical record. */
  needsRecord: {
    action: 'written_provisional' | 'written_confirmed' | 'no_change'
    word: string
    requiresAssertion: boolean
    why: string
  }
  /** Track A. Whether in-flight contacts were re-rendered at all. */
  reRendered: boolean
  channelClassChange: { to: string; why: string } | null
  events: readonly string[]
}

const WORDS: Record<CorrectionOutcome, string> = {
  corrected_in_session: 'Corrected in session',
  recalled: 'Recalled',
  superseded: 'Superseded — replaces the earlier contact',
  unrecallable: 'Unrecallable — past the print batch cutoff',
  rebooking_required: 'Rebooking required',
  held: 'Held — blocked before dispatch',
}

/** Arrival lag per channel, for the cost of a physical reissue. */
const ARRIVAL_LAG_DAYS: Record<string, number> = { letter: 3, braille: 6 }

const durationMs = (iso: string | null | undefined): number | null => {
  if (!iso) return null
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/)
  if (!match) return null
  const [, h, m, s] = match
  return ((Number(h ?? 0) * 60 + Number(m ?? 0)) * 60 + Number(s ?? 0)) * 1000
}

export const resolveCorrection = (input: CorrectionInput): CorrectionResult => {
  const policy = correctionPolicy()
  const trigger = policy.trigger_sources.find((t) => t.id === input.trigger)
  if (!trigger) throw new Error(`unknown correction trigger "${input.trigger}"`)

  const events: string[] = ['LANGUAGE_MISMATCH_DETECTED']

  // ---- an inferred trigger changes nothing on its own
  if (!trigger.auto_correct_renditions) {
    return {
      contacts: [],
      needsRecord: {
        action: 'no_change',
        word: 'Raised for human review',
        requiresAssertion: true,
        why:
          'Repeated non-response is weak evidence and may mean many things. It raises a ' +
          'question for a human rather than correcting anything automatically.',
      },
      reRendered: false,
      channelClassChange: null,
      events,
    }
  }

  // ---- step 1 and 2: classify, and short-circuit on a channel class change
  const languageClass = getLanguageClass(input.toLanguageClass)
  const channelClassChange =
    languageClass.correction_scope === 'channel_class_change'
      ? {
          to:
            input.deafblind && (languageClass.resolves_to as { channel?: string })?.channel === 'video'
              ? 'in_person'
              : ((languageClass.resolves_to as { channel?: string })?.channel ?? 'in_person'),
          why: languageClass.description,
        }
      : null

  const holdThreshold =
    (policy.hold_policy?.default_confidence_threshold as number | undefined) ?? 0.8
  const reviewFormats = new Set(input.reviewFormats ?? ['easy_read'])

  const contacts = input.contacts.map((contact) =>
    resolveOne(contact, input, holdThreshold, reviewFormats, channelClassChange),
  )

  for (const resolved of contacts) {
    if (resolved.outcome === 'unrecallable') {
      // Never dropped from the audit trail — guards.no_silent_discard.
      events.push('UNRECALLABLE_SEND', 'REISSUE_REQUIRED')
    } else if (resolved.outcome !== 'held') {
      events.push('CORRECTION_APPLIED')
    }
  }

  // ---- track B: the canonical record
  const asserted = trigger.confidence === 'asserted'
  events.push(asserted ? 'NEEDS_LANGUAGE_CONFIRMED' : 'NEEDS_LANGUAGE_PROVISIONAL')

  return {
    contacts,
    needsRecord: asserted
      ? {
          action: 'written_confirmed',
          word: 'Confirmed',
          requiresAssertion: false,
          why: `The correction came from an asserted source (${input.trigger}), which is sufficient to write the record.`,
        }
      : {
          action: 'written_provisional',
          word: 'Provisional — awaiting confirmation',
          requiresAssertion: true,
          why:
            'A single detected utterance is weak evidence about a person. A daughter may have ' +
            'answered on her mother\'s behalf. Re-rendering is reversible; rewriting the ' +
            'canonical record is not, and it propagates to every future contact.',
        },
    reRendered: true,
    channelClassChange,
    events: [...new Set(events)],
  }
}

const resolveOne = (
  contact: InFlightContact,
  input: CorrectionInput,
  holdThreshold: number,
  reviewFormats: Set<string>,
  channelClassChange: { to: string } | null,
): ResolvedContact => {
  const channel = getChannel(contact.channel)
  const m = channel.mutability
  const windowMs = durationMs(typeof m.recall_window === 'string' ? m.recall_window : null)
  const locksAt = windowMs === null ? null : new Date(contact.since.getTime() + windowMs)
  const remaining = locksAt ? locksAt.getTime() - input.now.getTime() : null

  const base = {
    contactId: contact.id,
    channel: contact.channel,
    lockEvent: m.lock_event,
    locksAt,
    windowRemainingMs: remaining !== null && remaining > 0 ? remaining : remaining === null ? null : 0,
    marginalCost: m.marginal_cost,
    correctionMode: m.correction_mode,
    arrivalLagDays: ARRIVAL_LAG_DAYS[contact.channel] ?? null,
    // guards.safety_gate_still_applies — urgency does not bypass entity fidelity.
    requiresGate: true,
    requiresReview: reviewFormats.has(contact.format ?? ''),
  }

  const outcome = (
    outcome: CorrectionOutcome,
    reason: string,
    extra: Partial<ResolvedContact> = {},
  ): ResolvedContact => ({
    ...base,
    outcome,
    word: WORDS[outcome],
    reason,
    approverRequired: false,
    ...extra,
  })

  // ---- hold policy, before anything is spent
  //
  // The cheapest correction is the one that happens before dispatch. Where
  // confidence is below threshold and the channel is expensive to recall, hold
  // rather than send.
  const expensiveToRecall =
    m.class === 'recallable_until_handoff' || m.class === 'recallable_until_production'
  if (
    contact.state === 'pre_dispatch' &&
    expensiveToRecall &&
    input.confidence < holdThreshold
  ) {
    return outcome(
      'held',
      `Language confidence ${input.confidence.toFixed(2)} is below the ${holdThreshold} threshold ` +
        `and ${contact.channel} costs ${m.marginal_cost} to recall. Held, and confirmed on a cheap channel first.`,
    )
  }

  switch (m.correction_mode) {
    // ---- live session: the only mode where the patient never receives the
    // wrong version at all
    case 'switch_in_session':
      return contact.state === 'in_session'
        ? outcome('corrected_in_session', 'The call is still running, so the switch happens before the patient hears the wrong version.')
        : outcome('unrecallable', 'The call has ended. Nothing on this channel can be changed after that.')

    // ---- recallable, if we are inside the window
    case 'recall_then_reissue':
      if (remaining !== null && remaining > 0) {
        return outcome(
          'recalled',
          `Inside the ${m.recall_window} recall window with ${formatDuration(remaining)} remaining. Pulled before ${m.lock_event}.`,
        )
      }
      return outcome(
        'unrecallable',
        `${m.lock_event} has passed. The contact is on its way and cannot be pulled back. ` +
          `Reissue costs ${m.marginal_cost} and arrives in ${ARRIVAL_LAG_DAYS[contact.channel] ?? '?'} days.`,
        {
          // guards.budget_guard — a high or very high cost reissue needs a
          // named approver.
          approverRequired: m.marginal_cost === 'high' || m.marginal_cost === 'very_high',
        },
      )

    // ---- nothing can be unsent; a corrected message is cheap and immediate
    case 'supersede':
      return outcome(
        'superseded',
        'Nothing can be unsent. The superseding message opens by naming and voiding the earlier ' +
          'one, in the corrected language — two unexplained appointment letters are a worse ' +
          'failure than one wrong-language letter.',
      )

    // ---- interpreter supply, not a rendition
    case 'rebook_interpreter':
      if (channelClassChange && channelClassChange.to !== contact.channel) {
        return outcome(
          'rebooking_required',
          `The corrected language resolves to ${channelClassChange.to}, so this booking is wrong ` +
            'in kind rather than in language.',
          { approverRequired: true },
        )
      }
      return outcome(
        'rebooking_required',
        contact.state === 'interpreter_booked'
          ? 'Before session start an unstarted booking can be swapped, but it is still a booking ' +
            'against constrained supply and counts toward wasted interpreter bookings.'
          : 'The session has started. A correction now is a new booking against constrained supply.',
        { approverRequired: contact.state !== 'interpreter_booked' },
      )

    default:
      return outcome('unrecallable', 'This channel has no correction mode.')
  }
}

const formatDuration = (ms: number): string => {
  const hours = Math.floor(ms / 3_600_000)
  const minutes = Math.round((ms % 3_600_000) / 60_000)
  if (hours && minutes) return `${hours}h ${minutes}m`
  if (hours) return `${hours}h`
  return `${minutes}m`
}

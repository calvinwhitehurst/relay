/**
 * The patient thread.
 *
 * One thread per patient across channels, because the patient experiences a
 * series of contacts as a conversation even when the service experiences them
 * as unrelated broadcasts from unrelated vendors. Seam 3 in the fragmentation
 * map is exactly this: outbound and inbound are different suppliers, do not
 * share an identifier, and a patient who replies to the wrong one is lost.
 *
 * The load-bearing rule here is `reconciliation_required`. A superseding
 * contact must state, in the corrected language, that it replaces a previous
 * contact and which one. Two unexplained appointment letters are a worse
 * failure than one wrong-language letter — so `supersede()` cannot construct a
 * message without the reference and the void statement. It is not a convention
 * a caller can forget; there is no code path that omits it.
 */

export type Direction = 'outbound' | 'inbound'

export type DeliveryState =
  | 'queued'
  | 'sent'
  | 'delivered'
  | 'failed'
  | 'superseded'

export interface Message {
  readonly id: string
  readonly threadId: string
  readonly direction: Direction
  readonly channel: string
  readonly language: string
  readonly body: string
  readonly sentAt: Date
  readonly deliveredAt: Date | null
  readonly state: DeliveryState
  /** Set on a superseding message: the id of the contact it voids. */
  readonly supersedes: string | null
  /** Set on the voided message, once superseded. */
  readonly supersededBy: string | null
  readonly renditionId: string | null
  /** Detected on inbound only. Never written to the needs record from here. */
  readonly detectedLanguage: string | null
  readonly asrConfidence: number | null
}

export interface Thread {
  readonly id: string
  readonly patientId: string
  readonly messages: readonly Message[]
}

/**
 * Void statements, per language.
 *
 * Machine-drafted and unverified by a native speaker, which is the one thing
 * here that a designer could never have settled — see docs/first-messages.requested.md.
 * A void statement a patient cannot read is not a reconciliation, it is a
 * second confusing message.
 */
const VOID_STATEMENT: Record<string, (reference: string) => string> = {
  en: (ref) => `This message replaces the one we sent you on ${ref}. Please ignore that message.`,
  ur: (ref) => `یہ پیغام اُس پیغام کی جگہ لیتا ہے جو ہم نے ${ref} کو بھیجا تھا۔ براہ کرم اُس پیغام کو نظر انداز کریں۔`,
  pl: (ref) => `Ta wiadomość zastępuje wiadomość wysłaną ${ref}. Prosimy zignorować tamtą wiadomość.`,
  so: (ref) => `Fariintani waxay beddelaysaa tii aan kuu dirnay ${ref}. Fadlan iska indhatir fariintaas.`,
  pa: (ref) => `ਇਹ ਸੁਨੇਹਾ ${ref} ਨੂੰ ਭੇਜੇ ਗਏ ਸੁਨੇਹੇ ਦੀ ਥਾਂ ਲੈਂਦਾ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਉਸ ਸੁਨੇਹੇ ਨੂੰ ਅਣਡਿੱਠਾ ਕਰੋ।`,
  bn: (ref) => `এই বার্তাটি ${ref} তারিখে পাঠানো বার্তাটির স্থলাভিষিক্ত হয়। অনুগ্রহ করে সেই বার্তাটি উপেক্ষা করুন।`,
}

export class NoVoidStatement extends Error {
  constructor(language: string) {
    super(
      `no void statement is available in "${language}". A superseding contact must state, in the ` +
        'corrected language, that it replaces a previous one and which. Sending it without that ' +
        'leaves the patient holding two contradictory messages, which is a worse failure than ' +
        'the one being corrected.',
    )
    this.name = 'NoVoidStatement'
  }
}

let counter = 0
const nextId = (prefix: string) => `${prefix}-${String((counter += 1)).padStart(5, '0')}`

/** Reset the id counter. Tests only — ids must be stable within a run. */
export const resetIds = () => {
  counter = 0
}

export const openThread = (patientId: string, id = nextId('TH')): Thread => ({
  id,
  patientId,
  messages: [],
})

export interface SendOptions {
  channel: string
  language: string
  body: string
  sentAt: Date
  renditionId?: string | null
  deliveredAt?: Date | null
  state?: DeliveryState
}

export const send = (thread: Thread, options: SendOptions): Thread => ({
  ...thread,
  messages: [
    ...thread.messages,
    {
      id: nextId('MSG'),
      threadId: thread.id,
      direction: 'outbound',
      channel: options.channel,
      language: options.language,
      body: options.body,
      sentAt: options.sentAt,
      deliveredAt: options.deliveredAt ?? null,
      state: options.state ?? 'sent',
      supersedes: null,
      supersededBy: null,
      renditionId: options.renditionId ?? null,
      detectedLanguage: null,
      asrConfidence: null,
    },
  ],
})

export interface ReceiveOptions {
  channel: string
  body: string
  receivedAt: Date
  /** Model-assisted. Re-renders in-flight contacts; never writes the record. */
  detectedLanguage?: string | null
  asrConfidence?: number | null
}

/**
 * Capture an inbound reply.
 *
 * The visitor can type in any language and it is captured verbatim. Detection
 * is recorded alongside rather than replacing the text — the utterance is the
 * evidence, and a transcript that has been tidied is not one.
 */
export const receive = (thread: Thread, options: ReceiveOptions): Thread => ({
  ...thread,
  messages: [
    ...thread.messages,
    {
      id: nextId('MSG'),
      threadId: thread.id,
      direction: 'inbound',
      channel: options.channel,
      language: options.detectedLanguage ?? 'unknown',
      body: options.body,
      sentAt: options.receivedAt,
      deliveredAt: options.receivedAt,
      state: 'delivered',
      supersedes: null,
      supersededBy: null,
      renditionId: null,
      detectedLanguage: options.detectedLanguage ?? null,
      asrConfidence: options.asrConfidence ?? null,
    },
  ],
})

export interface SupersedeOptions {
  /** The message being replaced. Not optional, and validated to exist. */
  replaces: string
  language: string
  body: string
  sentAt: Date
  channel?: string
  renditionId?: string | null
  /** How the earlier contact is referred to. Defaults to its send date. */
  reference?: string
}

/**
 * Send a superseding contact.
 *
 * The void statement is prepended, in the corrected language, before anything
 * new is said. That ordering is the point: a patient who stops reading after
 * the first line must still learn that the earlier message is void.
 *
 * Throws rather than degrading if the language has no void statement. A
 * superseding message the patient cannot read is a second confusing contact,
 * not a correction.
 */
export const supersede = (thread: Thread, options: SupersedeOptions): Thread => {
  const target = thread.messages.find((m) => m.id === options.replaces)
  if (!target) {
    throw new Error(
      `cannot supersede ${options.replaces}: no such message in thread ${thread.id}. ` +
        'A superseding contact must name a real prior contact.',
    )
  }
  if (target.direction !== 'outbound') {
    throw new Error(`cannot supersede ${options.replaces}: it is an inbound message.`)
  }

  const template = VOID_STATEMENT[options.language]
  if (!template) throw new NoVoidStatement(options.language)

  const reference = options.reference ?? formatReference(target.sentAt)
  const id = nextId('MSG')

  return {
    ...thread,
    messages: [
      // The voided message keeps its place in the thread and is marked, never
      // removed. Nothing is dropped from the trail.
      ...thread.messages.map((m) =>
        m.id === target.id ? { ...m, state: 'superseded' as const, supersededBy: id } : m,
      ),
      {
        id,
        threadId: thread.id,
        direction: 'outbound',
        channel: options.channel ?? target.channel,
        language: options.language,
        // Void statement first, new content after.
        body: `${template(reference)}\n\n${options.body}`,
        sentAt: options.sentAt,
        deliveredAt: null,
        state: 'sent',
        supersedes: target.id,
        supersededBy: null,
        renditionId: options.renditionId ?? null,
        detectedLanguage: null,
        asrConfidence: null,
      },
    ],
  }
}

const formatReference = (when: Date): string =>
  when.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })

/** Mark an outbound message delivered. The tick in the phone frame. */
export const markDelivered = (thread: Thread, messageId: string, at: Date): Thread => ({
  ...thread,
  messages: thread.messages.map((m) =>
    m.id === messageId && m.state === 'sent' ? { ...m, state: 'delivered', deliveredAt: at } : m,
  ),
})

/** Messages the patient can still act on — nothing voided. */
export const active = (thread: Thread): readonly Message[] =>
  thread.messages.filter((m) => m.state !== 'superseded')

/** Whether the patient is currently holding two contradictory contacts. */
export const hasUnreconciledPair = (thread: Thread): boolean =>
  thread.messages.some((m) => m.state === 'superseded' && m.deliveredAt !== null) &&
  !thread.messages.some((m) => m.supersedes !== null)

export const languagesUsed = (thread: Thread): readonly string[] => [
  ...new Set(thread.messages.map((m) => m.detectedLanguage ?? m.language).filter((l) => l !== 'unknown')),
]

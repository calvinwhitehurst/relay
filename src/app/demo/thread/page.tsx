/**
 * SMS conversation — the designer's PatientSMS with real threads.
 *
 * Both threads are produced by the thread engine rather than typed out, so the
 * correction message is the one `supersede()` actually builds: void statement
 * first, in the corrected language, naming the contact it replaces.
 */
import type { Metadata } from 'next'
import PatientSMS, { type Message } from './PatientSMS'
import { UnverifiedTranslation } from '@/components/UnverifiedTranslation'
import { openThread, receive, resetIds, send, supersede } from '@/lib/thread/thread'
import { readSession } from '@/lib/demo/store'
import { statusWord } from '@/lib/design/status'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'SMS conversation — Relay' }

const T0 = new Date('2026-08-05T09:14:00Z')
const at = (minutes: number) => new Date(T0.getTime() + minutes * 60_000)

const time = (when: Date, withDay = false) =>
  (withDay ? `${when.toLocaleDateString('en-GB', { weekday: 'short' })} ` : '') +
  when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

const APPOINTMENT =
  'Your eye operation is Tue 12 Aug at 7:30am at St. Thomas’s Hospital, Day Surgery, Level 2.' +
  '\n\nDo not eat or drink after midnight on Mon 11 Aug.' +
  '\n\nReply YES to confirm or CALL to speak to someone.'

/** The happy path: right first time, confirmed. */
const normalThread = (lowConfidence: boolean, mismatch: boolean, bounce: boolean): Message[] => {
  resetIds()
  let thread = openThread('SYN-P1', 'TH-N')
  thread = send(thread, {
    channel: 'sms',
    language: 'en-GB',
    body: APPOINTMENT,
    sentAt: T0,
    state: bounce ? 'failed' : 'sent',
  })

  /**
   * A bounce descends the ladder. The next rung carries the same payload and
   * says why it arrived by a different route — a patient who receives a letter
   * they did not expect, with no explanation, has been given a second puzzle
   * rather than a delivery.
   */
  if (bounce) {
    thread = send(thread, {
      channel: 'letter',
      language: 'en-GB',
      body: `${statusWord('Delivery', 'descended-bounce')}.\n\n${APPOINTMENT}`,
      sentAt: at(94),
    })
  }
  // Both faults change what arrives, not what the system concludes about it.
  thread = receive(thread, {
    channel: 'sms',
    body: mismatch ? 'میں یہ نہیں پڑھ سکتی' : 'YES',
    receivedAt: at(27),
    detectedLanguage: mismatch ? 'ur' : undefined,
    asrConfidence: lowConfidence ? 0.41 : undefined,
  })

  thread = send(thread, {
    channel: 'sms',
    language: 'en-GB',
    body: lowConfidence
      ? // Below threshold the field stays empty and the service asks again. It
        // never writes a low-confidence guess.
        'Sorry, we did not catch that. Please reply YES to confirm, or CALL to speak to someone.'
      : mismatch
        ? 'Sorry — we will call you. Your record says Bengali and this reply looks like Urdu, so we are checking rather than guessing.'
        : 'Thank you. Your appointment is confirmed.\n\nIf anything changes, reply CALL or phone 020 7188 7188.',
    sentAt: at(27),
  })

  return thread.messages.map((message) => ({
    id: message.id,
    from: message.direction === 'outbound' ? 'service' : 'patient',
    text: message.body,
    time: time(message.sentAt),
  }))
}

/**
 * The correction path. The wrong time goes out, the patient confirms it, and a
 * superseding message voids it.
 *
 * The correction text is not written here — `supersede()` prepends the void
 * statement, which is the guard being demonstrated rather than described.
 */
const correctionThread = (): Message[] => {
  resetIds()
  let thread = openThread('SYN-P1', 'TH-C')

  const wrong = APPOINTMENT.replace('7:30am', '9:30am')
  thread = send(thread, { channel: 'sms', language: 'en-GB', body: wrong, sentAt: T0 })
  const firstId = thread.messages[0]!.id

  thread = receive(thread, { channel: 'sms', body: 'YES', receivedAt: at(38) })

  thread = supersede(thread, {
    replaces: firstId,
    language: 'en',
    reference: 'Tuesday',
    body:
      'Your operation is Tue 12 Aug at 7:30am — not 9:30am.' +
      '\n\nDo not eat or drink after midnight on Mon 11 Aug.' +
      '\n\nReply YES to confirm the correct time, or CALL to speak to someone.',
    sentAt: at(1733),
  })

  thread = receive(thread, { channel: 'sms', body: 'Yes confirmed', receivedAt: at(1745) })
  thread = send(thread, {
    channel: 'sms',
    language: 'en-GB',
    body: 'Thank you. Your appointment is confirmed for Tue 12 Aug at 7:30am.\n\nIf anything changes, reply CALL or phone 020 7188 7188.',
    sentAt: at(1745),
  })

  return thread.messages.map((message) => ({
    id: message.id,
    from: message.direction === 'outbound' ? 'service' : 'patient',
    text: message.body,
    time: time(message.sentAt, true),
    isCorrection: message.supersedes !== null,
  }))
}

export default async function ThreadPage() {
  const session = await readSession()
  const lowConfidence = session.faults.includes('low_asr_confidence')
  const mismatch = session.faults.includes('language_mismatch')
  const bounce = session.faults.includes('delivery_bounce')

  return (
    <>
      <div style={{ padding: 'var(--space-4) var(--space-8) 0' }}>
        <UnverifiedTranslation languages={['English void statement']} />
      </div>
      <PatientSMS
        THREAD_NORMAL={normalThread(lowConfidence, mismatch, bounce)}
        THREAD_CORRECTION={correctionThread()}
      />
    </>
  )
}

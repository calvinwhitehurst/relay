/**
 * The patient thread, and the reconciliation guard.
 *
 * The guard is the reason this module exists in the shape it does: a
 * superseding contact must name and void the one it replaces, in the corrected
 * language, before it says anything new.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import {
  active,
  languagesUsed,
  markDelivered,
  NoVoidStatement,
  openThread,
  receive,
  resetIds,
  send,
  supersede,
} from '@/lib/thread/thread'

const T0 = new Date('2026-08-01T09:14:00Z')
const at = (minutes: number) => new Date(T0.getTime() + minutes * 60_000)

beforeEach(resetIds)

const seeded = () => {
  let thread = openThread('SYN-P1')
  thread = send(thread, {
    channel: 'sms',
    language: 'bn',
    body: 'আপনার অ্যাপয়েন্টমেন্ট ১২ আগস্ট, দুপুর ২:৩০।',
    sentAt: T0,
  })
  return { thread, firstId: thread.messages[0]!.id }
}

describe('the thread', () => {
  it('keeps outbound and inbound in one place', () => {
    let { thread } = seeded()
    thread = receive(thread, { channel: 'sms', body: 'میں یہ نہیں پڑھ سکتی', receivedAt: at(27), detectedLanguage: 'ur' })

    expect(thread.messages).toHaveLength(2)
    expect(thread.messages.map((m) => m.direction)).toEqual(['outbound', 'inbound'])
  })

  it('captures an inbound reply verbatim', () => {
    // The utterance is the evidence. A transcript that has been tidied is not one.
    let { thread } = seeded()
    const body = '  I  cant read this...  '
    thread = receive(thread, { channel: 'sms', body, receivedAt: at(27) })
    expect(thread.messages[1]!.body).toBe(body)
  })

  it('records a detected language without treating it as the record', () => {
    let { thread } = seeded()
    thread = receive(thread, {
      channel: 'sms',
      body: 'میں یہ نہیں پڑھ سکتی',
      receivedAt: at(27),
      detectedLanguage: 'ur',
      asrConfidence: 0.71,
    })
    const inbound = thread.messages[1]!
    expect(inbound.detectedLanguage).toBe('ur')
    expect(inbound.asrConfidence).toBe(0.71)
  })

  it('marks delivery separately from sending', () => {
    let { thread, firstId } = seeded()
    expect(thread.messages[0]!.state).toBe('sent')
    thread = markDelivered(thread, firstId, at(1))
    expect(thread.messages[0]!.state).toBe('delivered')
    expect(thread.messages[0]!.deliveredAt).toEqual(at(1))
  })
})

describe('the reconciliation guard', () => {
  it('opens the superseding message with the void statement', () => {
    // A patient who stops reading after the first line must still learn that
    // the earlier message is void.
    const { thread, firstId } = seeded()
    const corrected = supersede(thread, {
      replaces: firstId,
      language: 'ur',
      body: 'آپ کی ملاقات ۱۲ اگست، ۲:۳۰ بجے ہے۔',
      sentAt: at(30),
    })
    const message = corrected.messages.at(-1)!
    expect(message.body.startsWith('یہ پیغام')).toBe(true)
    expect(message.body).toContain('آپ کی ملاقات')
  })

  it('states the void in the corrected language, not the original', () => {
    const { thread, firstId } = seeded()
    const corrected = supersede(thread, {
      replaces: firstId,
      language: 'ur',
      body: 'x',
      sentAt: at(30),
    })
    // Urdu, not the Bengali the original was sent in.
    expect(corrected.messages.at(-1)!.body).toMatch(/[؀-ۿ]/)
  })

  it('names which contact it replaces', () => {
    const { thread, firstId } = seeded()
    const corrected = supersede(thread, {
      replaces: firstId,
      language: 'en',
      body: 'Your appointment is on 12 August at 2:30pm.',
      sentAt: at(30),
    })
    expect(corrected.messages.at(-1)!.body).toContain('1 August')
    expect(corrected.messages.at(-1)!.supersedes).toBe(firstId)
  })

  it('cannot be constructed without a reference', () => {
    // There is no code path that omits it — `replaces` is required.
    const { thread } = seeded()
    // @ts-expect-error — deliberately probing for an optional reference
    expect(() => supersede(thread, { language: 'en', body: 'x', sentAt: at(30) })).toThrow()
  })

  it('refuses a language with no void statement rather than degrading', () => {
    // A superseding message the patient cannot read is a second confusing
    // contact, not a correction.
    const { thread, firstId } = seeded()
    expect(() =>
      supersede(thread, { replaces: firstId, language: 'syl', body: 'x', sentAt: at(30) }),
    ).toThrow(NoVoidStatement)
  })

  it('refuses to supersede a message that does not exist', () => {
    const { thread } = seeded()
    expect(() =>
      supersede(thread, { replaces: 'MSG-99999', language: 'en', body: 'x', sentAt: at(30) }),
    ).toThrow(/no such message/)
  })

  it('refuses to supersede an inbound message', () => {
    let { thread } = seeded()
    thread = receive(thread, { channel: 'sms', body: 'hello', receivedAt: at(5) })
    const inboundId = thread.messages[1]!.id
    expect(() =>
      supersede(thread, { replaces: inboundId, language: 'en', body: 'x', sentAt: at(30) }),
    ).toThrow(/inbound/)
  })
})

describe('nothing is dropped from the trail', () => {
  it('marks the voided message rather than removing it', () => {
    const { thread, firstId } = seeded()
    const corrected = supersede(thread, {
      replaces: firstId,
      language: 'en',
      body: 'x',
      sentAt: at(30),
    })
    expect(corrected.messages).toHaveLength(2)
    const voided = corrected.messages.find((m) => m.id === firstId)!
    expect(voided.state).toBe('superseded')
    expect(voided.supersededBy).toBe(corrected.messages.at(-1)!.id)
  })

  it('excludes the voided message from what the patient should act on', () => {
    const { thread, firstId } = seeded()
    const corrected = supersede(thread, {
      replaces: firstId,
      language: 'en',
      body: 'x',
      sentAt: at(30),
    })
    expect(active(corrected)).toHaveLength(1)
    expect(active(corrected)[0]!.supersedes).toBe(firstId)
  })

  it('leaves the original readable for the audit trail', () => {
    const { thread, firstId } = seeded()
    const corrected = supersede(thread, {
      replaces: firstId,
      language: 'en',
      body: 'x',
      sentAt: at(30),
    })
    expect(corrected.messages.find((m) => m.id === firstId)!.body).toContain('অ্যাপয়েন্টমেন্ট')
  })
})

describe('the thread as evidence', () => {
  it('shows both languages once a correction has run', () => {
    let { thread, firstId } = seeded()
    thread = receive(thread, { channel: 'sms', body: '…', receivedAt: at(27), detectedLanguage: 'ur' })
    thread = supersede(thread, { replaces: firstId, language: 'ur', body: 'x', sentAt: at(30) })
    expect(languagesUsed(thread)).toEqual(expect.arrayContaining(['bn', 'ur']))
  })
})

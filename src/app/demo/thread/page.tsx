/**
 * Phone simulator and SMS thread — walkthrough screen 7.
 *
 * One thread across channels, because the patient experiences a series of
 * contacts as a conversation even when the service experiences them as
 * unrelated broadcasts from unrelated vendors.
 *
 * The superseding message is the point. It opens by naming and voiding the
 * contact it replaces, in the corrected language, before it says anything new.
 */
import type { Metadata } from 'next'
import Link from 'next/link'
import {
  active,
  markDelivered,
  openThread,
  receive,
  resetIds,
  send,
  supersede,
  type Thread,
} from '@/lib/thread/thread'
import styles from './thread.module.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Patient thread — Relay' }

const T0 = new Date('2026-08-01T09:14:00Z')
const at = (minutes: number) => new Date(T0.getTime() + minutes * 60_000)

/** Rebuilt per request so the ids are stable and the story is reproducible. */
const buildThread = (corrected: boolean): Thread => {
  resetIds()
  let thread = openThread('SYN-P1', 'TH-00001')

  thread = send(thread, {
    channel: 'sms',
    language: 'bn',
    body: 'আপনার চোখের অপারেশন ১২ আগস্ট, দুপুর ২:৩০ টায়। উত্তর দিতে YES লিখে পাঠান।',
    sentAt: T0,
  })
  thread = markDelivered(thread, thread.messages[0]!.id, at(1))

  thread = send(thread, {
    channel: 'sms',
    language: 'bn',
    body: 'মনে রাখবেন: সোমবার রাত ১১টার পর কিছু খাবেন না।',
    sentAt: at(20),
  })
  thread = markDelivered(thread, thread.messages[1]!.id, at(21))

  // The patient replies in a language that is not on her record.
  thread = receive(thread, {
    channel: 'sms',
    body: 'میں یہ نہیں پڑھ سکتی۔ میری بیٹی نے مجھے فون کیا تھا۔',
    receivedAt: at(27),
    detectedLanguage: 'ur',
    asrConfidence: 0.71,
  })

  if (corrected) {
    thread = supersede(thread, {
      replaces: thread.messages[0]!.id,
      language: 'ur',
      body: 'آپ کے آنکھ کے آپریشن کی تاریخ ۱۲ اگست، دوپہر ۲:۳۰ بجے ہے۔ جواب دینے کے لیے YES بھیجیں۔',
      sentAt: at(31),
    })
  }

  return thread
}

const time = (when: Date) =>
  when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

export default async function ThreadPage({
  searchParams,
}: {
  searchParams: Promise<{ corrected?: string }>
}) {
  const { corrected } = await searchParams
  const isCorrected = corrected === '1'
  const thread = buildThread(isCorrected)
  const live = active(thread)

  return (
    <div className={styles.page}>
      <p className={styles.synthetic} role="note">
        <strong>Synthetic data.</strong> The SMS gateway is stubbed — nothing leaves this machine.
      </p>

      <h1 className={styles.h1}>Patient thread</h1>
      <p className={styles.lede}>
        One thread per patient across channels. Outbound and inbound in the same place, which is the
        seam nobody owns today — the letter comes from one supplier and the feedback request from
        another, and a patient who replies to the wrong one is lost.
      </p>

      <nav className={styles.controls} aria-label="Correction">
        <Link href="?" scroll={false} className={styles.control} data-active={!isCorrected}>
          Before correction
        </Link>
        <Link href="?corrected=1" scroll={false} className={styles.control} data-active={isCorrected}>
          After correction
        </Link>
      </nav>

      <div className={styles.layout}>
        <div className={styles.phone}>
          <div className={styles.phoneScreen}>
            <p className={styles.phoneHeader}>Northfield Community Health</p>
            <ol className={styles.messages}>
              {thread.messages.map((message) => (
                <li
                  key={message.id}
                  className={styles.message}
                  data-direction={message.direction}
                  data-superseded={message.state === 'superseded'}
                >
                  <p
                    className={styles.bubble}
                    lang={message.language === 'unknown' ? undefined : message.language}
                    dir={message.language === 'ur' ? 'rtl' : 'ltr'}
                  >
                    {message.body}
                  </p>
                  <p className={styles.stamp}>
                    <time dateTime={message.sentAt.toISOString()}>{time(message.sentAt)}</time>
                    {message.direction === 'outbound' && (
                      <>
                        {' · '}
                        {message.state === 'superseded' ? (
                          /* The voided message stays in the thread, marked. It
                             is never removed — the trail keeps it readable. */
                          <span className={styles.voided}>Replaced — do not act on this</span>
                        ) : message.state === 'delivered' ? (
                          <span aria-label="Delivered">Delivered</span>
                        ) : (
                          'Sent'
                        )}
                      </>
                    )}
                    {message.detectedLanguage && (
                      <> · detected {message.detectedLanguage} at {message.asrConfidence}</>
                    )}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <aside className={styles.side}>
          <h2 className={styles.h2}>What the service sees</h2>
          <dl className={styles.meta}>
            <div>
              <dt>Messages in thread</dt>
              <dd>{thread.messages.length}</dd>
            </div>
            <div>
              <dt>Live for the patient</dt>
              <dd>{live.length}</dd>
            </div>
            <div>
              <dt>Languages used</dt>
              <dd>bn, ur</dd>
            </div>
          </dl>

          {isCorrected ? (
            <>
              <p className={styles.guard}>
                <strong>Reconciliation guard.</strong> The superseding message opens by naming and
                voiding the earlier one, in the corrected language, before it says anything new. A
                patient who stops reading after the first line must still learn the earlier message
                is void.
              </p>
              <p className={styles.note}>
                Two unexplained appointment messages are a worse failure than one in the wrong
                language, which is why this is a guard rather than a nicety.
              </p>
            </>
          ) : (
            <p className={styles.guard}>
              <strong>Detection, not correction.</strong> The reply arrived in Urdu against a
              Bengali record at confidence 0.71. That is enough to re-render what is still in
              flight. It is not enough to rewrite her record.
            </p>
          )}
        </aside>
      </div>
    </div>
  )
}

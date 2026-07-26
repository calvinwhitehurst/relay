/**
 * Demo console, the front door.
 *
 * Four verbs rather than a menu. People arriving at a sandbox do not know what
 * they want to look at; naming what the product does gets them into a screen in
 * one click.
 */
import type { Metadata } from 'next'
import Link from 'next/link'
import { specVersion, allChannels, eventNames } from '@/lib/blueprint/loader'
import { packExists } from '@/lib/evidence/load'
import styles from './demo.module.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Relay, demonstration sandbox' }

const DOORS = [
  {
    href: '/demo/renditions',
    title: 'Render something',
    body: 'One payload into every format and language. Then watch the safety gate block one of them, with a rule id and a named owner.',
    beat: 'Screens 4 and 5',
  },
  {
    href: '/demo/ladder',
    title: 'Resolve a channel',
    body: 'How a channel is chosen from a recorded need, including the rungs ruled out and why. BSL resolves to an interpreter, not a re-render.',
    beat: 'Screen 6',
  },
  {
    href: '/demo/correction',
    title: 'Correct a mistake',
    body: 'A patient answers in the wrong language. Advance the clock and the same code returns a different answer.',
    beat: 'Screen 11',
  },
  {
    href: '/demo/admin',
    title: 'See the evidence',
    body: 'Reach as a join rather than a percentage, the fairness apparatus, and findings with named owners.',
    beat: 'Screen 14',
  },
]

export default function DemoHome() {
  return (
    <div className={styles.page}>
      <p className={styles.synthetic} role="note">
        <strong>Synthetic data throughout.</strong> Every patient, letter, figure and organisation
        in this sandbox is fabricated. No real person or service is described anywhere in it.
      </p>

      <h1 className={styles.h1}>Relay</h1>
      <p className={styles.lede}>
        A patient communications layer. It renders one authored message into every format and
        language a patient can actually use, delivers it on the right channel, captures the reply,
        and proves who was reached.
      </p>

      <ul className={styles.doors}>
        {DOORS.map((door) => (
          <li key={door.href}>
            <Link href={door.href} className={styles.door}>
              <span className={styles.doorBeat}>{door.beat}</span>
              <span className={styles.doorTitle}>{door.title}</span>
              <span className={styles.doorBody}>{door.body}</span>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className={styles.h2}>What is running</h2>
      <dl className={styles.meta}>
        <div>
          <dt>Blueprint</dt>
          <dd>{specVersion}</dd>
        </div>
        <div>
          <dt>Channels</dt>
          <dd>{allChannels().length}</dd>
        </div>
        <div>
          <dt>Events</dt>
          <dd>{eventNames().length}</dd>
        </div>
        <div>
          <dt>Fixture pack</dt>
          <dd>{packExists() ? 'Generated' : 'Not generated, run npm run fixtures'}</dd>
        </div>
      </dl>

      <h2 className={styles.h2}>What is stubbed</h2>
      <ul className={styles.stubs}>
        <li>The video bridge. Interpreters are recorded humans, never an avatar.</li>
        <li>Print and braille production. Nothing is embossed.</li>
        <li>The SMS gateway. Nothing leaves the machine.</li>
        <li>EHR write-back. The outbound payload is shown rather than delivered.</li>
        <li>Clinical rules. The red-flag lexicon is illustrative and versioned.</li>
      </ul>
      <p className={styles.note}>
        A demo that hides what it fakes is not a demo, it is a claim. Every stub above sits
        behind an adapter in src/lib/providers/, and swapping one for a real provider changes
        nothing else.
      </p>
    </div>
  )
}

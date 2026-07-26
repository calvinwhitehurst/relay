import type { Metadata } from 'next'
import VideoCall from './VideoCall'
import { InterpreterPreBrief } from './InterpreterPreBrief'
import { APPOINTMENT_LETTER } from '@/lib/fixtures/appointment-letter'
import { resolveLadder, type NeedsRecord } from '@/lib/ladder/resolve'
import { readSession, sessionNow } from '@/lib/demo/store'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Video call — Relay' }

/** Daniel's record. BSL, so this is a channel class change, not a ranking. */
const DANIEL: NeedsRecord = {
  format: 'digital',
  language: 'sgn-gb',
  languageClass: 'signed',
  channelPreference: ['video', 'sms'],
  permittedChannels: ['video', 'sms', 'email'],
  communicationSupport: ['interpreter'],
  deafblind: false,
  consent: [{ scope: 'care_communications', granted: true }],
}

export default async function VideoPage() {
  const session = await readSession()
  const now = sessionNow(session)
  const available = !session.faults.includes('interpreter_unavailable')

  const resolution = resolveLadder(DANIEL, {
    payloadType: 'ask_structured',
    now,
    interpreterAvailable: available,
  })

  return (
    <>
      <VideoCall />
      <InterpreterPreBrief
        payload={APPOINTMENT_LETTER}
        resolution={resolution}
        interpreter={
          available
            ? {
                name: 'Registered BSL interpreter (SYNTHETIC)',
                register: 'SYNTHETIC-REGISTER',
                registerId: 'SYN-REG-0001',
                verifiedAt: now,
              }
            : null
        }
      />
    </>
  )
}

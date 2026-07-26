import type { Metadata } from 'next'
import VideoCall from './VideoCall'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Video call — Relay' }

export default function Page() {
  return <VideoCall />
}

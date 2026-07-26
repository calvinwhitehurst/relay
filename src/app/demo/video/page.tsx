import type { Metadata } from 'next'
import { PlaceholderData } from '@/components/PlaceholderData'
import VideoCall from './VideoCall'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Video call — Relay' }

export default function Page() {
  return (
    <>
      <PlaceholderData what="The video bridge is stubbed and the interpreter is a recorded human, visibly labelled." />
      <VideoCall />
    </>
  )
}

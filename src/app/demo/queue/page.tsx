import type { Metadata } from 'next'
import { PlaceholderData } from '@/components/PlaceholderData'
import NurseQueue from './NurseQueue'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Escalation queue — Relay' }

export default function Page() {
  return (
    <>
      <PlaceholderData what="The escalation queue is out of demo scope per decision D5 — no clinical surface is wired." />
      <NurseQueue />
    </>
  )
}

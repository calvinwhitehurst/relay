import type { Metadata } from 'next'
import NurseQueue from './NurseQueue'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Escalation queue — Relay' }

export default function Page() {
  return <NurseQueue />
}

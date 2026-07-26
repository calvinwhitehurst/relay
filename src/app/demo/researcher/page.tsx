import type { Metadata } from 'next'
import ResearcherBuilder from './ResearcherBuilder'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Instrument builder — Relay' }

export default function Page() {
  return <ResearcherBuilder />
}

import type { Metadata } from 'next'
import { PlaceholderData } from '@/components/PlaceholderData'
import ResearcherBuilder from './ResearcherBuilder'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Instrument builder — Relay' }

export default function Page() {
  return (
    <>
      <PlaceholderData what="The instrument builder is Epic 9, marked V2-only, with an unresolved licence question." />
      <ResearcherBuilder />
    </>
  )
}

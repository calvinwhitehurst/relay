import type { Metadata } from 'next'
import { PlaceholderData } from '@/components/PlaceholderData'
import AppointmentLetter from './AppointmentLetter'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Appointment letter — Relay' }

export default function Page() {
  return (
    <>
      <PlaceholderData what="Letter content is the designer's sample, not a rendition from the pipeline." />
      <AppointmentLetter />
    </>
  )
}

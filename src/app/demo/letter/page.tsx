import type { Metadata } from 'next'
import AppointmentLetter from './AppointmentLetter'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Appointment letter — Relay' }

export default function Page() {
  return <AppointmentLetter />
}

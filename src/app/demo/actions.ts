'use server'

/**
 * Demo control actions.
 *
 * Server actions rather than client state, so the clock a screen renders
 * against is the clock stored for the session. A client-held clock would drift
 * out of step with the outcomes it produces, which on the correction console
 * would quietly break the one interaction the demo turns on.
 */
import { revalidatePath } from 'next/cache'
import {
  advanceClock,
  readSession,
  resetSession,
  setFaults,
  setPersona,
} from '@/lib/demo/store'
import type { Fault, Persona } from '@/lib/demo/session'

const refresh = () => revalidatePath('/demo', 'layout')

export const advanceClockAction = async (formData: FormData) => {
  const hours = Number(formData.get('hours'))
  // No rewind. A demo that can un-close a lock window teaches the wrong thing
  // about what a lock event is.
  if (!Number.isFinite(hours) || hours <= 0) return
  const session = await readSession()
  await advanceClock(session.id, hours, session.clockOffsetMs)
  refresh()
}

export const setPersonaAction = async (formData: FormData) => {
  const persona = String(formData.get('persona')) as Persona
  const session = await readSession()
  await setPersona(session.id, persona)
  refresh()
}

export const toggleFaultAction = async (formData: FormData) => {
  const fault = String(formData.get('fault')) as Fault
  const session = await readSession()
  const next = session.faults.includes(fault)
    ? session.faults.filter((f) => f !== fault)
    : [...session.faults, fault]
  await setFaults(session.id, next)
  refresh()
}

export const resetAction = async () => {
  const session = await readSession()
  await resetSession(session.id)
  refresh()
}

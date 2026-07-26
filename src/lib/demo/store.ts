/**
 * Demo session state, read and written server-side.
 *
 * The session id lives in a cookie and everything else lives in Postgres. That
 * split matters: the clock has to survive the request it was set in, because
 * the whole point of advancing it is to see what the *next* page render does.
 * A fault held in memory would be gone before it could fire.
 */
import 'server-only'
import { cookies } from 'next/headers'
import { serviceClient } from '../supabase/server'
import { DEMO_SESSION } from '../evidence/db'
import type { Fault, Persona } from './session'

const COOKIE = 'relay-demo-session'

export interface SessionState {
  id: string
  clockOffsetMs: number
  persona: Persona
  faults: readonly Fault[]
  lastResetAt: Date | null
}

/** Postgres interval, as `HH:MM:SS` or `N days HH:MM:SS`. */
const intervalToMs = (value: string | null): number => {
  if (!value) return 0
  const days = Number(value.match(/(-?\d+)\s+day/)?.[1] ?? 0)
  const clock = value.match(/(-?\d+):(\d{2}):(\d{2})/)
  const hours = Number(clock?.[1] ?? 0)
  const minutes = Number(clock?.[2] ?? 0)
  const seconds = Number(clock?.[3] ?? 0)
  return ((days * 24 + hours) * 60 + minutes) * 60_000 + seconds * 1000
}

/**
 * The current session.
 *
 * Falls back to the seeded session rather than creating one per visitor,
 * because every visitor should see the same seeded cohort. Per-visitor
 * isolation is what the column is for; it is not what this build needs yet, and
 * a session with no data in it renders an empty demo.
 */
export const readSession = async (): Promise<SessionState> => {
  const id = (await cookies()).get(COOKIE)?.value ?? DEMO_SESSION
  const db = serviceClient()
  const { data } = await db
    .from('demo_sessions')
    .select('id, clock_offset, persona, faults, last_reset_at')
    .eq('id', id)
    .maybeSingle()

  if (!data) {
    return { id: DEMO_SESSION, clockOffsetMs: 0, persona: 'patient', faults: [], lastResetAt: null }
  }

  return {
    id: data.id as string,
    clockOffsetMs: intervalToMs(data.clock_offset as string | null),
    persona: (data.persona as Persona) ?? 'patient',
    faults: (data.faults as Fault[]) ?? [],
    lastResetAt: data.last_reset_at ? new Date(data.last_reset_at as string) : null,
  }
}

/** Session-relative now. Every screen reads time through this. */
export const sessionNow = (state: SessionState, realNow = new Date()): Date =>
  new Date(realNow.getTime() + state.clockOffsetMs)

const write = async (id: string, patch: Record<string, unknown>) => {
  const db = serviceClient()
  const { error } = await db.from('demo_sessions').update(patch).eq('id', id)
  if (error) throw new Error(`demo session: ${error.message}`)
}

export const advanceClock = async (id: string, hours: number, currentMs: number) =>
  write(id, { clock_offset: `${Math.round((currentMs + hours * 3_600_000) / 1000)} seconds` })

export const setPersona = async (id: string, persona: Persona) => write(id, { persona })

export const setFaults = async (id: string, faults: readonly Fault[]) =>
  write(id, { faults })

/**
 * Reset.
 *
 * Clock, persona and faults only. The cohort is read-only in this build —
 * nothing on any screen mutates patient data — so there is nothing to reseed,
 * and claiming otherwise in a control label would be a small lie about a big
 * thing. Reseeding is `npm run db:seed`, an operator command.
 */
export const resetSession = async (id: string) =>
  write(id, {
    clock_offset: '0 seconds',
    persona: 'patient',
    faults: [],
    last_reset_at: new Date().toISOString(),
  })

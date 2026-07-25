/**
 * Server-side Supabase clients.
 *
 * The service role key appears only in route handlers and Edge Functions. It
 * never reaches a client component — `import 'server-only'` makes that a build
 * error rather than a code review question.
 */
import 'server-only'
import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL

// Supabase is retiring anon/service_role in favour of publishable/secret keys,
// with the legacy pair deprecated at the end of 2026. Read the new names first
// and fall back, so a project on either scheme works without a code change.
const anonKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

/**
 * Session-scoped client. RLS stays on in demo mode, so every request carries
 * the demo session header that the policies are written against.
 */
export const sessionClient = (demoSessionId: string) => {
  if (!url || !anonKey)
    throw new Error('supabase: NEXT_PUBLIC_SUPABASE_URL and a publishable/anon key are required')
  return createClient(url, anonKey, {
    global: { headers: { 'x-demo-session': demoSessionId } },
    auth: { persistSession: false },
  })
}

/**
 * Service-role client. Bypasses RLS, so it is used only where a route handler
 * genuinely needs to act across sessions — seeding and reset. Never for a read
 * that could be session-scoped instead.
 */
export const serviceClient = () => {
  const serviceKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) {
    throw new Error('supabase: SUPABASE_SECRET_KEY (or the legacy SUPABASE_SERVICE_ROLE_KEY) is required')
  }
  return createClient(url, serviceKey, { auth: { persistSession: false } })
}

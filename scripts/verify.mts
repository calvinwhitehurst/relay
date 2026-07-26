/**
 * End-to-end verification. Run this before a demo.
 *
 * Everything else in `npm run check` runs without a server and without the
 * database. This runs the parts that cannot: every route renders, every demo
 * control changes something real, and the accessibility audit passes against
 * the actual HTML.
 *
 * It restores the session it borrowed, so running it does not leave the demo in
 * a state someone then presents.
 *
 * Run: npm run verify   (starts and stops its own server)
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { readFileSync } from 'node:fs'
import pg from 'pg'

for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (match) process.env[match[1]!] = match[2]!.trim()
}

const PORT = Number(process.env.VERIFY_PORT ?? 3199)
const BASE = `http://localhost:${PORT}`
const SESSION = '00000000-0000-4000-8000-000000000001'

const ROUTES = [
  '/demo', '/demo/admin', '/demo/thread', '/demo/comparison', '/demo/letter',
  '/demo/video', '/demo/queue', '/demo/researcher', '/demo/renditions',
  '/demo/ladder', '/demo/correction',
]

let failures = 0
const pass = (what: string, detail = '') => console.log(`  \x1b[32mok\x1b[0m    ${what}${detail ? `  ${detail}` : ''}`)
const fail = (what: string, detail: string) => {
  failures += 1
  console.log(`  \x1b[31mFAIL\x1b[0m  ${what}  ${detail}`)
}

const db = async () => {
  const ref = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname.split('.')[0]!
  const client = new pg.Client({
    host: `db.${ref}.supabase.co`,
    port: 5432,
    user: 'postgres',
    password: process.env.SUPABASE_DB_PASSWORD,
    database: 'postgres',
    ssl: { rejectUnauthorized: false },
  })
  await client.connect()
  return client
}

const setFaults = async (faults: string[]) => {
  const client = await db()
  await client.query('update demo_sessions set faults = $2 where id = $1', [SESSION, faults])
  await client.end()
}

const text = async (route: string): Promise<string> => {
  const response = await fetch(`${BASE}${route}`)
  if (!response.ok) throw new Error(`${route} returned ${response.status}`)
  const html = await response.text()
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/g, ' ')
    .replace(/\s+/g, ' ')
}

const waitForServer = async (attempts = 40): Promise<void> => {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const response = await fetch(`${BASE}/demo`)
      if (response.ok) return
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  throw new Error(`server did not start on ${PORT}`)
}

const section = (title: string) => console.log(`\n\x1b[1m${title}\x1b[0m`)

const main = async () => {
  let server: ChildProcess | null = null

  try {
    section('Server')
    server = spawn('npx', ['next', 'start', '-p', String(PORT)], { stdio: 'ignore' })
    await waitForServer()
    pass('started', BASE)

    // ---- every route renders
    section('Routes')
    for (const route of ROUTES) {
      try {
        const body = await text(route)
        if (body.length < 400) fail(route, `rendered only ${body.length} characters`)
        else pass(route)
      } catch (error) {
        fail(route, (error as Error).message)
      }
    }

    // ---- the seeded data is actually reaching the screens
    section('Data')
    await setFaults([])
    const admin = await text('/demo/admin')
    for (const [what, needle] of [
      ['reach chain from Postgres', '325'],
      ['cold-start cohort visible', '178'],
      ['illustrative baseline labelled', 'Illustrative'],
    ] as const) {
      admin.includes(needle) ? pass(what) : fail(what, `"${needle}" not on the page`)
    }

    const renditions = await text('/demo/renditions')
    for (const [what, needle] of [
      ['planted failure blocks', 'ENTITY_TIME_DRIFT'],
      ['Urdu renders in Eastern Arabic numerals', '۲:۳۰'],
      ['signed language refused, not blocked', 'never to a rendition'],
    ] as const) {
      renditions.includes(needle) ? pass(what) : fail(what, `"${needle}" not on the page`)
    }

    const t0 = await text('/demo/correction')
    const t19 = await text('/demo/correction?t=19')
    t0.includes('Recalled') ? pass('letter recalls at T+0') : fail('letter at T+0', 'not recalled')
    t19.includes('Unrecallable')
      ? pass('letter unrecallable at T+19h', 'same code, different answer')
      : fail('letter at T+19h', 'still recallable')

    // ---- every fault changes something real
    section('Fault injection')
    const appears: [string, string, string][] = [
      ['interpreter_unavailable', '/demo/ladder?p=daniel', 'Nothing resolves'],
      ['low_asr_confidence', '/demo/thread', 'did not catch that'],
      ['language_mismatch', '/demo/thread', 'looks like Urdu'],
      ['delivery_bounce', '/demo/thread', 'did not arrive'],
    ]

    for (const [fault, route, needle] of appears) {
      await setFaults([])
      const before = (await text(route)).includes(needle)
      await setFaults([fault])
      const after = (await text(route)).includes(needle)

      if (before) fail(fault, `"${needle}" was already present without the fault`)
      else if (!after) fail(fault, `"${needle}" did not appear with the fault`)
      else pass(fault, `→ ${needle}`)
    }

    /**
     * gate_block is counted rather than matched.
     *
     * The easy read always goes through the drifting rewriter, so a block is
     * always on the screen — that is the planted failure and it is meant to be
     * there. The fault drifts every rendition, so what changes is how many
     * block, not whether any do.
     */
    const blocks = async () =>
      ((await text('/demo/renditions')).match(/Blocked — needs review/g) ?? []).length
    await setFaults([])
    const baseline = await blocks()
    await setFaults(['gate_block'])
    const injected = await blocks()
    injected > baseline
      ? pass('gate_block', `${baseline} blocked → ${injected} blocked`)
      : fail('gate_block', `${baseline} blocked before, ${injected} after`)
    await setFaults([])

    // ---- accessibility
    section('Accessibility')
    const audit = spawn('npx', ['tsx', 'scripts/a11y-audit.mts'], {
      stdio: 'inherit',
      env: { ...process.env, AUDIT_BASE: BASE },
    })
    const auditCode: number = await new Promise((resolve) => audit.on('close', resolve))
    auditCode === 0 ? pass('11 routes, no structural findings') : fail('a11y audit', 'see above')
  } finally {
    // Leave the session as it was found. A verification run that leaves a fault
    // injected is a verification run that breaks the next demo.
    await setFaults([]).catch(() => {})
    server?.kill()
  }

  console.log(
    failures
      ? `\n\x1b[31m${failures} failure(s).\x1b[0m\n`
      : '\n\x1b[32mVerified.\x1b[0m Every route renders, every control changes something real.\n',
  )
  process.exit(failures ? 1 : 0)
}

main().catch((error) => {
  console.error(`\n${error.message}\n`)
  process.exit(1)
})

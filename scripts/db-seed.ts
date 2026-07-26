/**
 * Seeds the synthetic pack into Supabase, scoped to one demo session.
 *
 * The pack is the source; Postgres is where it lives. Reading JSON off disk in
 * a screen was a scaffold — data in a file cannot be joined, scoped by consent,
 * or reset per session, and those are the three things the demo is about.
 *
 * Everything is written under a single `demo_session_id`, so a reset is a
 * scoped delete rather than a truncate, and two visitors never see each
 * other's rows even though neither has logged in.
 *
 * Run: npm run db:seed
 *      npm run db:seed -- --session <uuid>
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import pg from 'pg'
import { RESET_ORDER } from '../src/lib/demo/session'

for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (match) process.env[match[1]!] = match[2]!.trim()
}

const OUT = join(process.cwd(), 'out')
const load = <T>(file: string): T => JSON.parse(readFileSync(join(OUT, file), 'utf8')) as T

/** The session the demo screens read. Fixed, so a fresh clone renders. */
export const DEMO_SESSION = '00000000-0000-4000-8000-000000000001'

const arg = (name: string) => {
  const index = process.argv.indexOf(`--${name}`)
  return index >= 0 ? process.argv[index + 1] : undefined
}

const client = () => {
  const ref = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname.split('.')[0]!
  return new pg.Client({
    host: `db.${ref}.supabase.co`,
    port: 5432,
    user: 'postgres',
    password: process.env.SUPABASE_DB_PASSWORD,
    database: 'postgres',
    ssl: { rejectUnauthorized: false },
  })
}

/** Insert rows in chunks. One statement per row would take minutes at 1,900. */
const insert = async (
  db: pg.Client,
  table: string,
  columns: readonly string[],
  rows: readonly unknown[][],
  chunk = 500,
) => {
  for (let start = 0; start < rows.length; start += chunk) {
    const slice = rows.slice(start, start + chunk)
    const values: unknown[] = []
    const tuples = slice.map((row) => {
      const placeholders = row.map((value) => {
        values.push(value)
        return `$${values.length}`
      })
      return `(${placeholders.join(',')})`
    })
    await db.query(
      `insert into ${table} (${columns.join(',')}) values ${tuples.join(',')}`,
      values,
    )
  }
  return rows.length
}

const main = async () => {
  const session = arg('session') ?? DEMO_SESSION
  const db = client()
  await db.connect()
  console.log(`seeding session ${session}`)

  await db.query('begin')
  try {
    // Reset first, children before parents, keyed on the session. Never a
    // truncate — another session's rows are none of this run's business.
    for (const table of [...RESET_ORDER, 'theme_observations', 'themes', 'instrument_responses']) {
      await db
        .query(`delete from ${table} where demo_session_id = $1`, [session])
        .catch(() => {})
    }
    await db.query('delete from demo_sessions where id = $1', [session])

    await db.query(
      `insert into demo_sessions (id, label, clock_offset, persona) values ($1, $2, '0', 'patient')`,
      [session, 'Seeded synthetic cohort'],
    )

    // ---- patients
    const patients = load<Record<string, any>[]>('02-patients.json')
    const patientId = new Map<string, string>()
    const patientRows = patients.map((p) => {
      const id = crypto.randomUUID()
      patientId.set(p.id, id)
      return [
        id,
        session,
        p.id,
        p.display_name,
        true,
        p.pathway_id,
        p.cohort?.spoken_language ?? null,
        JSON.stringify(p.cohort ?? {}),
        !p.needs_record,
      ]
    })
    const n1 = await insert(
      db,
      'patients',
      ['id', 'demo_session_id', 'external_ref', 'display_name', 'synthetic', 'pathway_id', 'spoken_language', 'cohort', 'cold_start'],
      patientRows,
    )

    // ---- needs records, append-only versions with provenance
    const recordId = new Map<string, string>()
    const recordRows: unknown[][] = []
    const versionRows: unknown[][] = []
    for (const p of patients) {
      if (!p.needs_record) continue
      const rec = p.needs_record
      const id = crypto.randomUUID()
      recordId.set(p.id, id)
      recordRows.push([id, session, patientId.get(p.id), rec.version])

      const provenance = rec.provenance ?? {}
      const recordedAt = new Date(
        Date.UTC(2026, 6, 25) + (provenance.recorded_offset_days ?? 0) * 86_400_000,
      )
      versionRows.push([
        crypto.randomUUID(),
        session,
        id,
        rec.version,
        rec.format,
        rec.language,
        rec.language === 'sgn-gb' ? 'signed' : 'written_spoken',
        rec.reading_level_target,
        rec.channel_preference ?? [],
        rec.permitted_channels ?? [],
        rec.communication_support ?? [],
        JSON.stringify(rec.interpreter_preference ?? null),
        rec.deafblind ?? false,
        // Recorded once and never confirmed since is the common case, and it is
        // the reason the record is wrong for exactly the people who did not
        // answer. It is stored as provisional rather than confirmed.
        'provisional',
        provenance.recorded_by ?? null,
        recordedAt.toISOString(),
        provenance.confidence ?? null,
        null,
        provenance.source ?? null,
      ])
    }
    await insert(db, 'needs_records', ['id', 'demo_session_id', 'patient_id', 'current_version'], recordRows)
    const n2 = await insert(
      db,
      'needs_record_versions',
      ['id', 'demo_session_id', 'needs_record_id', 'version', 'format', 'language', 'language_class',
       'reading_level_target', 'channel_preference', 'permitted_channels', 'communication_support',
       'interpreter_preference', 'deafblind', 'state', 'recorded_by', 'recorded_at', 'confidence',
       'last_confirmed_at', 'source_channel'],
      versionRows,
    )

    // ---- deliveries, carrying the reach join on the row
    const deliveries = load<Record<string, any>[]>('05-deliveries.json')
    const deliveryId = new Map<string, string>()
    const deliveryRows = deliveries
      .filter((d) => patientId.has(d.patient_id))
      .map((d) => {
        const id = crypto.randomUUID()
        deliveryId.set(d.id, id)
        return [
          id, session, patientId.get(d.patient_id), d.channel,
          d.delivered ? 'delivered' : 'failed',
          d.need_format, d.sent_format,
          d.format_matched, d.reached_in_format,
          d.lock_event, d.correction_mode, d.marginal_cost,
          d.sent_at,
        ]
      })
    const n3 = await insert(
      db,
      'deliveries',
      ['id', 'demo_session_id', 'patient_id', 'channel', 'status', 'need_format', 'sent_format',
       'format_matched', 'reached_in_format', 'lock_event', 'correction_mode', 'marginal_cost',
       'dispatched_at'],
      deliveryRows,
    )

    // ---- utterances, for the fairness apparatus
    const responses = load<Record<string, any>[]>('06-responses-outcomes.json')
    const utteranceId = new Map<string, string>()
    const utteranceRows = responses
      .filter((r) => typeof r.asr_confidence === 'number' && patientId.has(r.patient_id))
      .map((r) => {
        const id = crypto.randomUUID()
        utteranceId.set(r.id, id)
        return [
          id, session, patientId.get(r.patient_id), r.channel, 'audio',
          r.transcript ?? '[synthetic transcript withheld from fixture]',
          r.asr_confidence, 'demo-scribe', '1.0.0',
          // Invariant 9. The database rejects true, so this is belt and braces.
          false,
          r.at,
        ]
      })
    const n4 = await insert(
      db,
      'utterances',
      ['id', 'demo_session_id', 'patient_id', 'channel', 'modality', 'transcript',
       'asr_confidence', 'asr_engine', 'asr_engine_version', 'no_verbatim', 'captured_at'],
      utteranceRows,
    )

    // ---- themes and their observations
    const themeData = load<Record<string, any>>('09-themes.json')
    const themeId = new Map<string, string>()
    const themeRows = themeData.themes.map((t: Record<string, any>) => {
      const id = crypto.randomUUID()
      themeId.set(t.id, id)
      return [id, session, t.id, t.label, t.domain_id ?? null, t.taxonomy_status, Boolean(t.urgent_safety), t.note ?? null]
    })
    await insert(
      db,
      'themes',
      ['id', 'demo_session_id', 'external_ref', 'label', 'domain_id', 'taxonomy_status', 'urgent_safety', 'note'],
      themeRows,
    )

    const observationRows = themeData.observations
      .filter((o: Record<string, any>) => themeId.has(o.theme_id) && patientId.has(o.patient_id))
      .map((o: Record<string, any>) => [
        crypto.randomUUID(), session, themeId.get(o.theme_id), patientId.get(o.patient_id),
        o.pathway_id, o.at, o.consent_scope, null, o.seeded ?? null,
      ])
    const n5 = await insert(
      db,
      'theme_observations',
      ['id', 'demo_session_id', 'theme_id', 'patient_id', 'pathway_id', 'observed_at',
       'consent_scope', 'source_utterance_id', 'seeded_as'],
      observationRows,
    )

    // ---- instrument responses
    const instruments = load<Record<string, any>[]>('12-instrument-responses.json')
    const instrumentRows = instruments
      .filter((r) => patientId.has(r.patient_id))
      .map((r) => {
        const a = r.administration ?? {}
        return [
          crypto.randomUUID(), session, patientId.get(r.patient_id), r.instrument_id, r.wave,
          a.channel ?? null, a.format ?? null, a.language ?? null, a.spoken_language ?? null,
          a.rendering_version ?? null, Boolean(a.interpreted), Boolean(a.proxy_submitted),
          r.answers ? JSON.stringify(r.answers) : null,
          Boolean(r.blocked), r.reason_code ?? null, r.substitution_offered ?? null,
          r.recorded_as ?? null, r.consent_scope ?? 'care_communications', a.at ?? null,
        ]
      })
    const n6 = await insert(
      db,
      'instrument_responses',
      ['id', 'demo_session_id', 'patient_id', 'instrument_ref', 'wave', 'channel', 'format',
       'language', 'spoken_language', 'rendering_version', 'interpreted', 'proxy_submitted',
       'answers', 'blocked', 'reason_code', 'substitution_offered', 'recorded_as',
       'consent_scope', 'responded_at'],
      instrumentRows,
    )

    // ---- events into the append-only audit log
    const events = readFileSync(join(OUT, '15-events.jsonl'), 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as Record<string, any>)
    const auditRows = events.map((e) => [
      crypto.randomUUID(), session, e.event, 'fixture', e.at,
      JSON.stringify(Object.fromEntries(Object.entries(e).filter(([k]) => k !== 'event' && k !== 'at'))),
    ])
    const n7 = await insert(
      db,
      'audit_log',
      ['id', 'demo_session_id', 'event_name', 'emitted_by', 'occurred_at', 'payload'],
      auditRows,
    )

    await db.query('commit')
    console.log(`  patients              ${n1}`)
    console.log(`  needs record versions ${n2}`)
    console.log(`  deliveries            ${n3}`)
    console.log(`  utterances            ${n4}`)
    console.log(`  theme observations    ${n5}`)
    console.log(`  instrument responses  ${n6}`)
    console.log(`  audit entries         ${n7}`)
  } catch (error) {
    await db.query('rollback')
    throw error
  } finally {
    await db.end()
  }
}

main().catch((error) => {
  console.error(`\n${error.message}\n`)
  process.exit(1)
})

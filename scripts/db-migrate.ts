/**
 * Applies SQL migrations to Supabase, in filename order, exactly once each.
 *
 * Migrations are files in supabase/migrations/ and are never applied by hand
 * (CLAUDE.md conventions). Each runs inside a transaction and is recorded in
 * `schema_migrations`, so re-running is a no-op rather than an error.
 *
 * Run: npm run db:migrate
 *      npm run db:migrate -- --status   (show what has been applied)
 */
import { readdirSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import pg from 'pg'

for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (match) process.env[match[1]!] = match[2]!.trim()
}

const DIR = 'supabase/migrations'
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const password = process.env.SUPABASE_DB_PASSWORD

if (!url) throw new Error('NEXT_PUBLIC_SUPABASE_URL is not set')
if (!password) throw new Error('SUPABASE_DB_PASSWORD is not set in .env.local')

const ref = new URL(url).hostname.split('.')[0]!

/**
 * Direct connection first, then the pooler.
 *
 * Supabase serves direct connections over IPv6 only on newer projects, so a
 * machine without IPv6 fails to resolve. The session pooler is IPv4 and works
 * everywhere; it is tried second because the direct host is simpler when it
 * does work.
 */
const candidates = [
  { label: 'direct', host: `db.${ref}.supabase.co`, port: 5432, user: 'postgres' },
  ...['eu-west-2', 'eu-west-1', 'us-east-1', 'us-west-1'].map((region) => ({
    label: `pooler ${region}`,
    host: `aws-0-${region}.pooler.supabase.com`,
    port: 5432,
    user: `postgres.${ref}`,
  })),
]

const connect = async (): Promise<pg.Client> => {
  const failures: string[] = []
  for (const candidate of candidates) {
    const client = new pg.Client({
      host: candidate.host,
      port: candidate.port,
      user: candidate.user,
      password,
      database: 'postgres',
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 8000,
    })
    try {
      await client.connect()
      console.log(`connected via ${candidate.label} (${candidate.host})`)
      return client
    } catch (error) {
      failures.push(`  ${candidate.label}: ${(error as Error).message}`)
      await client.end().catch(() => {})
    }
  }
  throw new Error(`could not connect to Postgres.\n${failures.join('\n')}`)
}

const main = async () => {
  const client = await connect()

  await client.query(`
    create table if not exists schema_migrations (
      filename    text primary key,
      checksum    text not null,
      applied_at  timestamptz not null default now()
    )
  `)

  const applied = new Map<string, string>(
    (await client.query<{ filename: string; checksum: string }>(
      'select filename, checksum from schema_migrations',
    )).rows.map((r) => [r.filename, r.checksum]),
  )

  const files = readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort()

  if (process.argv.includes('--status')) {
    for (const file of files) {
      console.log(`  ${applied.has(file) ? 'applied' : 'PENDING'}  ${file}`)
    }
    await client.end()
    return
  }

  for (const file of files) {
    const sql = readFileSync(join(DIR, file), 'utf8')
    const checksum = createHash('sha256').update(sql).digest('hex').slice(0, 16)
    const previous = applied.get(file)

    if (previous === checksum) {
      console.log(`  skip     ${file}`)
      continue
    }
    if (previous && previous !== checksum) {
      // An applied migration that has since been edited. Editing one is how a
      // schema silently diverges between environments.
      throw new Error(
        `${file} has changed since it was applied (${previous} → ${checksum}). ` +
          'Add a new migration rather than editing one that has run.',
      )
    }

    // Each migration is one transaction: it applies whole or not at all.
    await client.query('begin')
    try {
      await client.query(sql)
      await client.query('insert into schema_migrations (filename, checksum) values ($1, $2)', [
        file,
        checksum,
      ])
      await client.query('commit')
      console.log(`  applied  ${file}`)
    } catch (error) {
      await client.query('rollback')
      throw new Error(`${file} failed and was rolled back:\n${(error as Error).message}`)
    }
  }

  const tables = await client.query<{ table_name: string }>(
    `select table_name from information_schema.tables
      where table_schema = 'public' order by table_name`,
  )
  const rls = await client.query<{ relname: string; relrowsecurity: boolean }>(
    `select c.relname, c.relrowsecurity from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'`,
  )

  console.log(`\n${tables.rowCount} tables in public:`)
  console.log('  ' + tables.rows.map((r) => r.table_name).join(', '))
  const unprotected = rls.rows.filter((r) => !r.relrowsecurity).map((r) => r.relname)
  console.log(
    unprotected.length
      ? `\nRLS NOT enabled on: ${unprotected.join(', ')}`
      : `\nRLS enabled on all ${rls.rowCount} tables.`,
  )

  await client.end()
}

main().catch((error) => {
  console.error(`\n${error.message}\n`)
  process.exit(1)
})

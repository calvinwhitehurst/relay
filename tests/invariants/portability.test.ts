/**
 * Portability rule (CLAUDE.md).
 *
 * The deployment target is not settled. Nothing may depend on a host-specific
 * primitive. These are grep-level checks over app source because that is
 * exactly the level the failures occur at — someone adds `export const runtime
 * = 'edge'` to make a cold start faster and the Node-only assumptions elsewhere
 * quietly stop holding.
 */
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const APP_ROOTS = ['src']

const sourceFiles = (dir: string): string[] => {
  let out: string[] = []
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) {
      out = out.concat(sourceFiles(path))
    } else if (/\.(ts|tsx|mjs|js)$/.test(entry) && !entry.endsWith('.d.ts')) {
      out.push(path)
    }
  }
  return out
}

const files = APP_ROOTS.flatMap((r) => {
  try {
    return sourceFiles(r)
  } catch {
    return []
  }
}).filter((f) => !f.includes('/blueprint/types.ts'))

const read = (f: string) => ({ file: f, body: readFileSync(f, 'utf8') })

describe('portability', () => {
  it('never exports an edge runtime', () => {
    const offenders = files
      .map(read)
      .filter(({ body }) => /runtime\s*=\s*['"]edge['"]/.test(body))
      .map(({ file }) => file)
    expect(offenders, 'all route handlers run on the Node runtime').toEqual([])
  })

  it('imports no host-specific package', () => {
    const banned = [
      '@vercel/functions',
      '@vercel/kv',
      '@vercel/edge',
      'firebase-functions',
      'firebase-admin',
    ]
    const offenders = files.map(read).flatMap(({ file, body }) =>
      banned.filter((pkg) => body.includes(`'${pkg}`) || body.includes(`"${pkg}`)).map((pkg) => `${file}: ${pkg}`),
    )
    expect(offenders).toEqual([])
  })

  it('does not use waitUntil', () => {
    const offenders = files
      .map(read)
      .filter(({ body }) => /\bwaitUntil\s*\(/.test(body))
      .map(({ file }) => file)
    expect(offenders, 'background work runs in Supabase Edge Functions; the app enqueues').toEqual([])
  })
})

describe('provider isolation', () => {
  it('imports no provider SDK outside its own adapter file', () => {
    const sdks = ['elevenlabs', '@elevenlabs/']
    const offenders = files
      .filter((f) => !f.includes('/lib/providers/'))
      .map(read)
      .flatMap(({ file, body }) =>
        sdks
          .filter((sdk) => new RegExp(`from\\s+['"]${sdk.replace('/', '\\/')}`).test(body))
          .map((sdk) => `${file}: ${sdk}`),
      )
    expect(offenders, 'every provider sits behind an interface in src/lib/providers/').toEqual([])
  })
})

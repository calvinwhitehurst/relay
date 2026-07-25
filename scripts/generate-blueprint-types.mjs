/**
 * Generates src/lib/blueprint/types.ts from docs/relay-blueprint.schema.json.
 *
 * Never hand-write these types (CLAUDE.md). The generated file is gitignored so
 * that hand-editing it is not merely discouraged but impossible to commit.
 *
 * Run: npm run generate:types
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { compile } from 'json-schema-to-typescript'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const schemaPath = join(root, 'docs/relay-blueprint.schema.json')
const outPath = join(root, 'src/lib/blueprint/types.ts')

const schema = JSON.parse(readFileSync(schemaPath, 'utf8'))

const banner = `/* eslint-disable */
/**
 * GENERATED FILE — DO NOT EDIT.
 *
 * Source:    docs/relay-blueprint.schema.json
 * Generator: scripts/generate-blueprint-types.mjs
 * Regenerate: npm run generate:types
 *
 * This file is gitignored. If you are reading it in a diff, something is wrong.
 */`

const ts = await compile(schema, 'RelayBlueprint', {
  bannerComment: banner,
  additionalProperties: false,
  style: { semi: false, singleQuote: true },
})

// The root interface is named from the schema's `title`, so it changes if the
// title does. Pin a stable alias for consumers — the loader imports this one.
const rootName = ts.match(/^export interface (\w+) \{/m)?.[1]
if (!rootName) {
  throw new Error('could not identify the generated root interface')
}
const alias = `\n/** Stable alias for the generated root type. Import this, not \`${rootName}\`. */\nexport type RelayBlueprint = ${rootName}\n`

mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, ts + alias)
console.log(
  `generated ${outPath.replace(root + '/', '')} ` +
    `(${(ts + alias).split('\n').length} lines, root ${rootName})`,
)

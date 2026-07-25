/**
 * Validates docs/relay-service-blueprint.v1.json in two passes.
 *
 * Pass 1 — JSON Schema (draft 2020-12). Structural shape.
 * Pass 2 — referential integrity. The schema cannot express "this string names
 *          a channel that exists", and every one of those dangling references
 *          becomes a runtime failure in a consumer that trusted the blueprint.
 *
 * Run: npm run validate:blueprint
 * Exits non-zero on any error. Warnings do not fail the build.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import Ajv2020 from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'))

const schema = read('docs/relay-blueprint.schema.json')
const bp = read('docs/relay-service-blueprint.v1.json')

const errors = []
const warnings = []

// ---------------------------------------------------------------- pass 1
const ajv = new Ajv2020({ allErrors: true, strict: false })
addFormats(ajv)
const validate = ajv.compile(schema)
if (!validate(bp)) {
  for (const e of validate.errors) {
    errors.push(`schema ${e.instancePath || '/'} ${e.message}`)
  }
}

// ---------------------------------------------------------------- pass 2
const ids = (arr, key = 'id') => new Set((arr ?? []).map((x) => x[key]))

const stages = ids(bp.stages)
const lanes = ids(bp.lanes)
const services = ids(bp.services)
const channels = ids(bp.channels)
const kpiIds = ids(bp.kpis)
const events = ids(bp.events, 'name')

/** Stages used by cross-cutting concerns that sit outside the linear journey. */
const PSEUDO_STAGES = new Set(['cross_cutting'])

const ref = (label, used, known, { warn = false } = {}) => {
  const missing = [...new Set(used)].filter((x) => x != null && !known.has(x))
  if (missing.length) {
    ;(warn ? warnings : errors).push(`${label}: ${missing.sort().join(', ')}`)
  }
}

ref(
  'kpis[].stage names an unknown stage',
  bp.kpis.map((k) => k.stage).filter((s) => !PSEUDO_STAGES.has(s)),
  stages,
)
ref(
  'events[].stage names an unknown stage',
  bp.events.map((e) => e.stage).filter((s) => s && !PSEUDO_STAGES.has(s)),
  stages,
)
ref('events[].emitted_by names an unknown service', bp.events.map((e) => e.emitted_by), services)
ref('cells[].stage names an unknown stage', bp.cells.map((c) => c.stage), stages)
ref('cells[].lane names an unknown lane', bp.cells.map((c) => c.lane), lanes)
ref('cells[].services names an unknown service', bp.cells.flatMap((c) => c.services ?? []), services)
ref('endpoints[].service names an unknown service', bp.endpoints.map((e) => e.service), services)
ref('dividers[].after_lane names an unknown lane', (bp.dividers ?? []).map((d) => d.after_lane), lanes)

for (const flow of bp.flows ?? []) {
  ref(`flows.${flow.id}.owner_service unknown`, [flow.owner_service], services)
  ref(`flows.${flow.id} step service unknown`, flow.steps.map((s) => s.service), services)
  ref(`flows.${flow.id} step emits unknown event`, flow.steps.flatMap((s) => s.emits ?? []), events)
  const guards = ids(bp.correction_policy?.guards ?? [])
  ref(
    `flows.${flow.id} step guard unknown`,
    flow.steps.map((s) => s.guard).filter(Boolean),
    guards,
  )
}

ref('correction_policy.kpis names an unknown kpi', bp.correction_policy?.kpis ?? [], kpiIds)

// Every lock_event must be an emittable event. The channel ladder and the
// correction console both key off these firing; a lock event with no definition
// is a state transition nothing can observe or audit.
ref(
  'channels[].mutability.lock_event is not declared in events[]',
  bp.channels.map((c) => c.mutability.lock_event),
  events,
)

// A language class that resolves to a channel outside channels[] leaves the
// ladder resolver with no capabilities and no mutability to reason about.
ref(
  'language_classes[].resolves_to.channel is not declared in channels[]',
  bp.language_classes.flatMap((lc) => (lc.resolves_to?.channel ? [lc.resolves_to.channel] : [])),
  channels,
)
ref(
  'language_classes[].blocks names an unknown channel',
  bp.language_classes.flatMap((lc) => lc.blocks ?? []),
  channels,
)

// ---------------------------------------------------------------- invariants
// Blueprint-level guards for the CLAUDE.md invariants that are expressible as
// data. The behavioural halves live in tests/invariants/.

// Invariant 1: no rendition path for signed or tactile languages.
const signed = bp.language_classes.find((lc) => lc.id === 'signed')
if (signed && !(signed.prohibited ?? []).includes('synthetic_signing_avatar')) {
  errors.push('invariant 1: language_classes.signed must prohibit synthetic_signing_avatar')
}
for (const lc of bp.language_classes) {
  if (lc.id !== 'written_spoken' && lc.correction_scope !== 'channel_class_change') {
    errors.push(`invariant 1: language_classes.${lc.id} must use correction_scope channel_class_change`)
  }
}

// Invariant 3: individual risk scoring must be absent, not disabled.
const boundary = bp.clinical_safety_boundary
if (!boundary?.outside?.includes('Individual risk scoring')) {
  errors.push('invariant 3: clinical_safety_boundary.outside must list "Individual risk scoring"')
}

// Invariant 4: model-assisted triggers may re-render but never write the record.
for (const t of bp.correction_policy?.trigger_sources ?? []) {
  if (t.confidence !== 'asserted' && t.auto_update_record) {
    errors.push(`invariant 4: trigger_source ${t.id} is ${t.confidence} but sets auto_update_record`)
  }
}
if (bp.correction_policy?.two_track_rule?.track_b_record?.writes_as !== 'provisional until confirmed') {
  errors.push('invariant 4: two_track_rule.track_b_record must write as provisional until confirmed')
}

// Invariant 7: illustrative baselines must be flagged wherever a baseline exists.
for (const k of bp.kpis) {
  if (k.baseline != null && k.baseline_is_illustrative == null) {
    warnings.push(`kpis.${k.id} has a baseline but no baseline_is_illustrative flag`)
  }
}

// ---------------------------------------------------------------- report
for (const w of warnings) console.warn(`warn  ${w}`)
for (const e of errors) console.error(`error ${e}`)

if (errors.length) {
  console.error(`\nblueprint invalid: ${errors.length} error(s), ${warnings.length} warning(s)`)
  process.exit(1)
}
console.log(
  `blueprint ok — spec_version ${bp.spec_version}, ` +
    `${bp.stages.length} stages, ${bp.services.length} services, ` +
    `${bp.channels.length} channels, ${bp.events.length} events, ${bp.kpis.length} kpis` +
    (warnings.length ? ` (${warnings.length} warning(s))` : ''),
)

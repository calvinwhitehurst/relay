/**
 * The blueprint loader.
 *
 * `docs/relay-service-blueprint.v1.json` is canonical and is read at runtime.
 * Everything downstream reads through this module. Nothing hardcodes a channel,
 * a lock event, a language class or a KPI id — if you find yourself typing a
 * string literal that names one, use an accessor here instead.
 *
 * Accessors throw on an unknown id rather than returning undefined. A missing
 * channel is a blueprint defect, and the failure should be loud and immediate
 * rather than a null propagating into a ladder resolution.
 */
import blueprintJson from '../../../docs/relay-service-blueprint.v1.json' with { type: 'json' }
import type { RelayBlueprint } from './types'

// ---------------------------------------------------------------- shapes
// Derived by indexed access off the generated root type so that renaming a
// generated interface cannot silently break these.

type Arr<T> = NonNullable<T> extends readonly (infer U)[] ? U : never

export type Channel = Arr<RelayBlueprint['channels']>
export type LanguageClass = Arr<RelayBlueprint['language_classes']>
export type BlueprintEvent = Arr<RelayBlueprint['events']>
export type Kpi = Arr<RelayBlueprint['kpis']>
export type Stage = Arr<RelayBlueprint['stages']>
export type Service = Arr<RelayBlueprint['services']>
export type Flow = Arr<RelayBlueprint['flows']>
export type Mutability = Channel['mutability']
export type CorrectionPolicy = NonNullable<RelayBlueprint['correction_policy']>

export type ChannelId = string
export type EventName = string

const blueprint = Object.freeze(blueprintJson as unknown as RelayBlueprint)

// ---------------------------------------------------------------- indexes
// Built once at module load. The blueprint is static data; re-scanning arrays
// on every ladder resolution would be silly.

const index = <T>(items: readonly T[] | undefined, key: (item: T) => string) =>
  new Map((items ?? []).map((item) => [key(item), item]))

const channels = index(blueprint.channels, (c) => c.id)
const languageClasses = index(blueprint.language_classes, (lc) => lc.id)
const events = index(blueprint.events, (e) => e.name)
const kpis = index(blueprint.kpis, (k) => k.id)
const stages = index(blueprint.stages, (s) => s.id)
const services = index(blueprint.services, (s) => s.id)
const flows = index(blueprint.flows, (f) => f.id)

const require_ = <T>(map: Map<string, T>, id: string, kind: string): T => {
  const found = map.get(id)
  if (!found) {
    throw new Error(
      `blueprint: no ${kind} with id "${id}". ` +
        `Known: ${[...map.keys()].sort().join(', ')}. ` +
        `This is a blueprint defect, not a runtime condition — see docs/decisions.md.`,
    )
  }
  return found
}

// ---------------------------------------------------------------- metadata

export const specVersion = blueprint.spec_version
export const blueprintId = blueprint.id

// ---------------------------------------------------------------- channels

export const allChannels = (): readonly Channel[] => blueprint.channels ?? []
export const getChannel = (id: ChannelId): Channel => require_(channels, id, 'channel')
export const channelIds = (): readonly ChannelId[] => [...channels.keys()]

export const mutabilityOf = (id: ChannelId): Mutability => getChannel(id).mutability

/**
 * Whether a channel supports a capability. Capabilities are tri-state by
 * design: `null` means not applicable to this channel, `false` means
 * explicitly unsupported, and a string carries a qualified mode (audio on SMS
 * is delivered as `"link"`, not inline). Callers that collapse null and false
 * into "no" lose the distinction the schema exists to preserve, so this returns
 * the raw value.
 */
export const capability = (id: ChannelId, name: string): boolean | string | null => {
  const caps = getChannel(id).capabilities as Record<string, boolean | string | null>
  return caps[name] ?? null
}

export const supports = (id: ChannelId, name: string): boolean => {
  const value = capability(id, name)
  return value !== null && value !== false
}

// ---------------------------------------------------------------- lock events

/**
 * The lock event for a channel — the event after which correction in place is
 * no longer possible. Resolved through the events index so that a lock event
 * naming an undeclared event throws here rather than silently failing to fire.
 */
export const lockEventOf = (id: ChannelId): BlueprintEvent => {
  const name = mutabilityOf(id).lock_event
  return require_(events, name, 'event (referenced as a channel lock_event)')
}

/** Every distinct lock event across all channels. */
export const lockEventNames = (): readonly EventName[] => [
  ...new Set(allChannels().map((c) => c.mutability.lock_event)),
]

// ---------------------------------------------------------------- languages

export const allLanguageClasses = (): readonly LanguageClass[] => blueprint.language_classes ?? []
export const getLanguageClass = (id: string): LanguageClass =>
  require_(languageClasses, id, 'language class')

/**
 * Whether a language class can be fixed by re-rendering. When this is false the
 * fix is a channel class change and the text path must be abandoned entirely —
 * a consumer that treats a signed language as a translation target has misread
 * the spec (README, consumption contract).
 */
export const isRenditionCorrectable = (languageClassId: string): boolean =>
  getLanguageClass(languageClassId).correction_scope === 'rendition'

// ---------------------------------------------------------------- events

export const allEvents = (): readonly BlueprintEvent[] => blueprint.events ?? []
export const getEvent = (name: EventName): BlueprintEvent => require_(events, name, 'event')
export const eventNames = (): readonly EventName[] => [...events.keys()]

// ---------------------------------------------------------------- kpis

export const allKpis = (): readonly Kpi[] => blueprint.kpis ?? []
export const getKpi = (id: string): Kpi => require_(kpis, id, 'kpi')

/**
 * Whether a KPI's baseline is a PRD estimate rather than a measurement.
 * Consumers MUST NOT present an illustrative baseline as measured in any report
 * reaching a commissioner, an auditor or a funder. The UI reads this flag; it
 * does not rely on anyone remembering. (CLAUDE.md invariant 7.)
 */
export const baselineIsIllustrative = (id: string): boolean =>
  getKpi(id).baseline_is_illustrative === true

// ---------------------------------------------------------------- misc

export const allStages = (): readonly Stage[] => blueprint.stages ?? []
export const getStage = (id: string): Stage => require_(stages, id, 'stage')
export const allServices = (): readonly Service[] => blueprint.services ?? []
export const getService = (id: string): Service => require_(services, id, 'service')
export const allFlows = (): readonly Flow[] => blueprint.flows ?? []
export const getFlow = (id: string): Flow => require_(flows, id, 'flow')

export const correctionPolicy = (): CorrectionPolicy => {
  if (!blueprint.correction_policy) {
    throw new Error('blueprint: correction_policy is missing')
  }
  return blueprint.correction_policy
}

export const clinicalSafetyBoundary = () => blueprint.clinical_safety_boundary

/** Escape hatch for the blueprint renderer, which needs cells and lanes whole. */
export const raw = (): RelayBlueprint => blueprint

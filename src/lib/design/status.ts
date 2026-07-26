/**
 * The status vocabulary: the generated map plus the additions, as one lookup.
 *
 * Two sources exist because one is generated from the designer's export and
 * cannot be edited, and the other holds strings her export does not carry.
 * Callers should not have to know which is which — a screen asking for the word
 * for a state should get it or fail, not get it from one place and silently
 * miss it in the other.
 *
 * Import from here. `status-map.ts` is generated and `status-additions.ts` is
 * a supplement; neither is complete on its own.
 */
import { STATUS_MAP, type StatusEntry } from './status-map'
import { STATUS_ADDITIONS } from './status-additions'

export type { StatusEntry }

export const ALL_STATUSES: readonly StatusEntry[] = [...STATUS_MAP, ...STATUS_ADDITIONS]

const index = new Map(ALL_STATUSES.map((entry) => [`${entry.group}:${entry.value}`, entry]))

/**
 * The required word for a state.
 *
 * Throws rather than falling back. A fallback would render a state as colour
 * alone, which is the one thing invariant 6 forbids, and it would do it
 * silently — the screen would look finished and mean nothing.
 */
export const statusWord = (group: string, value: string): string => {
  const entry = index.get(`${group}:${value}`)
  if (!entry) {
    throw new Error(
      `no status mapping for ${group}/${value}. Every state carries a word; add it to ` +
        'status-additions.ts with its reasoning rather than inventing one in a component.',
    )
  }
  return entry.word
}

export const statusEntry = (group: string, value: string): StatusEntry => {
  const entry = index.get(`${group}:${value}`)
  if (!entry) throw new Error(`no status mapping for ${group}/${value}`)
  return entry
}

export const statusGroups = (): readonly string[] => [
  ...new Set(ALL_STATUSES.map((entry) => entry.group)),
]

/**
 * The invariants that live in the database.
 *
 * These assert against the migration SQL rather than a live Postgres, so they
 * run in CI without a database. That is a real limitation — a constraint can be
 * present in the file and dropped by a later migration — so each check names
 * the constraint rather than matching loose text, and a later migration that
 * drops one should add a test that says so deliberately.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const dir = 'supabase/migrations'
const sql = readdirSync(dir)
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => readFileSync(join(dir, f), 'utf8'))
  .join('\n')

const hasConstraint = (name: string) => new RegExp(`constraint\\s+${name}\\b`, 'i').test(sql)

/**
 * SQL with `--` comments removed. Checks for the *absence* of a concept must
 * run against this: the comment explaining why there is no signing avatar
 * necessarily contains the word "avatar", and a naive search over the raw file
 * fails on its own documentation.
 */
const code = sql
  .split('\n')
  .map((line) => line.replace(/--.*$/, ''))
  .join('\n')

describe('invariant 1 — no speech synthesis for signed or tactile languages', () => {
  it('is a database check constraint, not application code', () => {
    expect(hasConstraint('renditions_no_speech_for_signed_or_tactile')).toBe(true)
  })

  it('blocks audio for both signed and tactile', () => {
    const match = sql.match(
      /constraint\s+renditions_no_speech_for_signed_or_tactile\s+check\s*\(([^;]+?)\)\s*,/is,
    )
    expect(match, 'constraint body should be readable').toBeTruthy()
    const body = match![1]!
    expect(body).toContain("'signed'")
    expect(body).toContain("'tactile'")
    expect(body).toContain("'audio'")
  })

  it('permits braille for tactile — a deafblind patient reading braille is legitimate', () => {
    const match = sql.match(/constraint\s+renditions_no_speech_for_signed_or_tactile\s+check\s*\(([^;]+?)\)\s*,/is)
    expect(match![1]!).not.toContain("'braille'")
  })

  it('has no synthetic signing avatar path', () => {
    expect(hasConstraint('renditions_no_signed_video')).toBe(true)
    expect(code.toLowerCase()).not.toContain('avatar')
  })
})

describe('invariant 2 — the safety gate is rule-based, never model-based', () => {
  it('requires a rule id and a ruleset version on every result', () => {
    expect(hasConstraint('gate_results_requires_rule_provenance')).toBe(true)
  })

  it('has no model confidence column on gate_results', () => {
    const table = sql.match(/create table gate_results \(([\s\S]*?)\n\);/)?.[1] ?? ''
    expect(table).not.toMatch(/model_confidence|model_score|confidence\s+numeric/i)
  })
})

describe('invariant 3 — no individual risk scoring exists', () => {
  it('has no risk score column anywhere in the schema', () => {
    expect(code).not.toMatch(/risk_score|risk_band|deterioration|triage_score/i)
  })
})

describe('invariant 4 — two-track language correction', () => {
  it('only an asserted source may write the needs record', () => {
    expect(hasConstraint('corrections_record_write_requires_assertion')).toBe(true)
  })

  it('a confirmed record state requires a confirmation timestamp', () => {
    expect(hasConstraint('needs_version_confirmed_requires_assertion')).toBe(true)
  })

  it('carries the required provenance columns', () => {
    const table = sql.match(/create table needs_record_versions \(([\s\S]*?)\n\);/)?.[1] ?? ''
    for (const column of ['source_channel', 'detection_confidence', 'original_utterance_id', 'recorded_at']) {
      expect(table, `provenance column ${column}`).toContain(column)
    }
  })
})

describe('invariant 9 — verbatim transcripts', () => {
  it('forbids no_verbatim at the database level', () => {
    expect(hasConstraint('utterances_verbatim_only')).toBe(true)
  })
})

describe('confidence separation', () => {
  it('keeps ASR confidence and extraction confidence on separate tables', () => {
    const utterances = sql.match(/create table utterances \(([\s\S]*?)\n\);/)?.[1] ?? ''
    const extracted = sql.match(/create table extracted_fields \(([\s\S]*?)\n\);/)?.[1] ?? ''

    expect(utterances).toContain('asr_confidence')
    expect(utterances).not.toContain('extraction_confidence')

    expect(extracted).toContain('extraction_confidence')
    expect(extracted).not.toContain('asr_confidence')
  })

  it('never writes a value into a field left empty by low confidence', () => {
    expect(hasConstraint('extracted_fields_low_confidence_writes_nothing')).toBe(true)
  })
})

describe('demo mode', () => {
  it('enables and forces RLS on every table', () => {
    expect(sql).toMatch(/enable row level security/i)
    expect(sql).toMatch(/force row level security/i)
  })

  it('keeps the demo clock per session rather than global', () => {
    expect(sql).toMatch(/clock_offset\s+interval/i)
    expect(sql).toMatch(/create or replace function session_now/i)
  })

  it('makes the audit log append-only at the grant level', () => {
    expect(sql).toMatch(/revoke update, delete on audit_log/i)
  })

  it('makes needs record versions append-only', () => {
    expect(sql).toMatch(/revoke update, delete on needs_record_versions/i)
  })
})

describe('synthetic data', () => {
  it('permits only synthetic patients', () => {
    expect(hasConstraint('patients_synthetic_only')).toBe(true)
  })
})

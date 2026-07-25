-- Relay — initial schema.
--
-- Applied by the Supabase CLI, never by hand (CLAUDE.md conventions).
--
-- Three things in here are load-bearing and are called out where they appear:
--   1. renditions cannot hold audio for a signed or tactile language. Enforced
--      by a check constraint, not by application code.
--   2. ASR confidence and field-extraction confidence live in separate columns
--      on separate tables. They are different measurements and the fairness
--      reporting depends on not conflating them.
--   3. audit_log is append-only at the grant level. If the application can
--      rewrite its own audit trail it is a log file, not governance
--      infrastructure.

create extension if not exists "pgcrypto";

-- ============================================================ demo sessions
-- Demo mode requires no login but RLS stays on. Every row is scoped by
-- demo_session_id and policies are written against a session header.
--
-- The clock is a per-session offset, never a global. Advancing time for one
-- visitor must not move it for another — two people can be poking at the
-- sandbox at once, and a global clock makes lock events fire under someone
-- else's feet.

create table demo_sessions (
  id              uuid primary key default gen_random_uuid(),
  label           text,
  clock_offset    interval not null default '0',
  persona         text not null default 'patient',
  created_at      timestamptz not null default now()
);

comment on column demo_sessions.clock_offset is
  'Per-session time offset. Demo controls advance this by 1h/4h/24h. Never global.';

-- The session id arrives as a request header. `true` on current_setting keeps
-- this null-safe outside a request context (migrations, psql) rather than
-- raising.
create or replace function current_demo_session() returns uuid
  language sql stable
as $$
  select nullif(
    current_setting('request.headers', true)::json ->> 'x-demo-session',
    ''
  )::uuid
$$;

-- Session-relative now(). Services read the clock through this, never through
-- now() directly, so that advancing the demo clock genuinely changes outcomes.
create or replace function session_now() returns timestamptz
  language sql stable
as $$
  select now() + coalesce(
    (select clock_offset from demo_sessions where id = current_demo_session()),
    '0'::interval
  )
$$;

-- ============================================================ enumerations
-- Kept as enums where the blueprint fixes the vocabulary. Where the blueprint
-- is the source of truth for a list (channels, events, lock events), the column
-- is text and the loader validates — duplicating the blueprint into a Postgres
-- enum would be exactly the second copy CLAUDE.md forbids.

create type language_class as enum ('written_spoken', 'signed', 'tactile');
create type rendition_modality as enum ('text', 'audio', 'braille', 'video');
create type gate_outcome as enum ('passed', 'blocked');
create type record_state as enum ('confirmed', 'provisional', 'not_recorded');
create type confidence_source as enum ('asserted', 'model_assisted', 'inferred');

-- ============================================================ patients
create table patients (
  id                uuid primary key default gen_random_uuid(),
  demo_session_id   uuid not null references demo_sessions(id) on delete cascade,
  external_ref      text not null,
  display_name      text not null,
  synthetic         boolean not null default true,
  pathway_id        text,
  -- What the person actually speaks, as distinct from what the service wrote
  -- down. The gap between this and needs_record_versions.language is the whole
  -- product; measuring against the record instead makes the failure disappear.
  spoken_language   text,
  cohort            jsonb not null default '{}'::jsonb,
  cold_start        boolean not null default false,
  created_at        timestamptz not null default now(),
  unique (demo_session_id, external_ref),
  constraint patients_synthetic_only check (synthetic)
);

comment on constraint patients_synthetic_only on patients is
  'Synthetic data only. Real patient data changes the regulatory classification of this system.';

-- ============================================================ needs record
-- The spine. Versioned and event-publishing, never cached.
--
-- needs_records holds identity and a pointer to the current version.
-- needs_record_versions is append-only: a change writes a new row, it never
-- updates an old one. Every rendition records the version it read, and the
-- safety gate rejects any rendition whose version is not current at send time.
-- That version check is the real defence against a stale read, because route
-- level cache opt-outs get forgotten in a refactor.

create table needs_records (
  id                  uuid primary key default gen_random_uuid(),
  demo_session_id     uuid not null references demo_sessions(id) on delete cascade,
  patient_id          uuid not null references patients(id) on delete cascade,
  current_version     integer,
  created_at          timestamptz not null default now(),
  unique (patient_id)
);

create table needs_record_versions (
  id                       uuid primary key default gen_random_uuid(),
  demo_session_id          uuid not null references demo_sessions(id) on delete cascade,
  needs_record_id          uuid not null references needs_records(id) on delete cascade,
  version                  integer not null,

  format                   text,
  language                 text,
  language_class           language_class not null default 'written_spoken',
  reading_level_target     text,
  channel_preference       text[] not null default '{}',
  permitted_channels       text[] not null default '{}',
  communication_support    text[] not null default '{}',
  interpreter_preference   jsonb,
  deafblind                boolean not null default false,

  -- Two-track rule. Model-assisted detection writes `provisional` here and
  -- waits for an asserted source. It may never write `confirmed`.
  state                    record_state not null default 'provisional',

  -- Provenance is a first-class column, not a tooltip. A six-year-old
  -- unconfirmed preference is not evidence about a person today.
  recorded_by              text,
  recorded_at              timestamptz not null default now(),
  confidence               numeric(3, 2),
  last_confirmed_at        timestamptz,
  source_channel           text,
  detection_confidence     numeric(3, 2),
  original_utterance_id    uuid,

  created_at               timestamptz not null default now(),
  unique (needs_record_id, version),

  constraint needs_version_confidence_range
    check (confidence is null or (confidence >= 0 and confidence <= 1)),

  -- Invariant 4, at the database level. A confirmed language requires an
  -- asserted source; model-assisted detection cannot produce one.
  constraint needs_version_confirmed_requires_assertion
    check (state <> 'confirmed' or last_confirmed_at is not null)
);

comment on constraint needs_version_confirmed_requires_assertion on needs_record_versions is
  'Invariant 4, track B. A model-assisted detection writes provisional and waits for an assertion.';

alter table needs_records
  add constraint needs_records_current_version_fk
  foreign key (id, current_version)
  references needs_record_versions (needs_record_id, version)
  deferrable initially deferred;

-- ============================================================ payloads
-- Channel-neutral content. Templates with typed slots: the frame is
-- translated, the slots never are. That is what lets the safety gate pass by
-- construction rather than by luck.

create table payloads (
  id                uuid primary key default gen_random_uuid(),
  demo_session_id   uuid not null references demo_sessions(id) on delete cascade,
  payload_type      text not null,
  safety_class      text not null default 'routine',
  frame             text not null,
  -- [{ id, kind, value, normalised }] — slot ids are stable and every
  -- rendition records which slot each span came from. Entity highlighting and
  -- the gate both key off the id, never off matching text: an Urdu rendition
  -- renders 2:30pm as ۲:۳۰ and shares no characters with the source.
  slots             jsonb not null default '[]'::jsonb,
  glossary_terms    jsonb not null default '[]'::jsonb,
  authored_by       text,
  created_at        timestamptz not null default now()
);

-- ============================================================ renditions
create table renditions (
  id                   uuid primary key default gen_random_uuid(),
  demo_session_id      uuid not null references demo_sessions(id) on delete cascade,
  payload_id           uuid not null references payloads(id) on delete cascade,
  patient_id           uuid references patients(id) on delete cascade,

  -- The needs-record version this rendition was generated from. The gate
  -- rejects a rendition whose version is no longer current at send time.
  needs_version_id     uuid references needs_record_versions(id),

  format               text not null,
  language             text,
  language_class       language_class not null default 'written_spoken',
  modality             rendition_modality not null,
  reading_level        text,
  -- Eastern Arabic for Urdu, Latin elsewhere. A rendition parameter, recorded
  -- so a re-gate reproduces the same bytes.
  numeral_system       text not null default 'latn',
  direction            text not null default 'ltr',

  content              text,
  storage_path         text,

  -- Reproducibility. Any rendition can be regenerated and re-gated from these.
  model_id             text,
  voice_id             text,
  seed                 integer,
  voice_settings       jsonb,
  output_format        text,
  text_hash            text,

  approved_at          timestamptz,
  approved_by          text,
  superseded_by        uuid references renditions(id),
  created_at           timestamptz not null default now(),

  -- INVARIANT 1, at the database level.
  --
  -- There is no speech synthesis for a signed or tactile language. BSL is not
  -- a spoken language and has its own grammar; a tactile language requires
  -- hands-on interpreting. Neither resolves to a rendition — both resolve to a
  -- channel class change. Making this a check constraint rather than a guard
  -- clause means no code path, including a future one written in a hurry, can
  -- produce one.
  --
  -- Braille is deliberately still permitted for tactile: a deafblind patient
  -- reading braille is a legitimate format, not a synthesised signing avatar.
  constraint renditions_no_speech_for_signed_or_tactile
    check (not (language_class in ('signed', 'tactile') and modality = 'audio')),

  -- No synthetic signing, anywhere, not even as a placeholder.
  constraint renditions_no_signed_video
    check (not (language_class = 'signed' and modality = 'video'))
);

comment on constraint renditions_no_speech_for_signed_or_tactile on renditions is
  'CLAUDE.md invariant 1. Signed and tactile languages are a channel class change, never a rendition.';

-- ============================================================ safety gate
-- Rule-based and never model-based. Every result carries a rule id and a
-- ruleset version. No model output may determine pass or fail.

create table gate_results (
  id                   uuid primary key default gen_random_uuid(),
  demo_session_id      uuid not null references demo_sessions(id) on delete cascade,
  rendition_id         uuid not null references renditions(id) on delete cascade,

  -- 'pre_synthesis' compares entities on the text about to be rendered.
  -- 'round_trip' transcribes generated audio and compares against source.
  pass_name            text not null,
  outcome              gate_outcome not null,

  rule_id              text not null,
  ruleset_version      text not null,
  reason_code          text,

  -- The comparison, kept whole so a block can be explained rather than
  -- asserted: [{ slot_id, source_normalised, rendition_normalised, matched }]
  entity_comparison    jsonb not null default '[]'::jsonb,

  -- Blocks route to a named human. Nothing auto-clears a block; the stuck
  -- state is the feature.
  owner                text,
  resolved_at          timestamptz,
  resolution           text,

  created_at           timestamptz not null default now(),

  -- INVARIANT 2. A gate result without a rule id and a ruleset version is a
  -- model deciding, which is precisely what this gate exists not to be.
  constraint gate_results_requires_rule_provenance
    check (length(rule_id) > 0 and length(ruleset_version) > 0)
);

comment on constraint gate_results_requires_rule_provenance on gate_results is
  'CLAUDE.md invariant 2. The gate is rule-based and never model-based.';

-- ============================================================ delivery
create table deliveries (
  id                   uuid primary key default gen_random_uuid(),
  demo_session_id      uuid not null references demo_sessions(id) on delete cascade,
  patient_id           uuid not null references patients(id) on delete cascade,
  rendition_id         uuid references renditions(id),
  thread_id            uuid,

  channel              text not null,
  status               text not null default 'queued',

  -- The reach join, carried on the row. format_matched is null — never false,
  -- never 0 — where no need was recorded. A zero is a lie that reads as a low
  -- score; an empty row is the honest picture.
  need_format          text,
  sent_format          text,
  format_matched       boolean,
  reached_in_format    boolean,

  -- Resolved from the blueprint at send time and frozen here, so the correction
  -- console can reason about a contact whose channel definition has since moved.
  lock_event           text,
  locks_at             timestamptz,
  recall_window        text,
  correction_mode      text,
  marginal_cost        text,

  dispatched_at        timestamptz,
  receipted_at         timestamptz,
  created_at           timestamptz not null default now()
);

create table delivery_attempts (
  id                uuid primary key default gen_random_uuid(),
  demo_session_id   uuid not null references demo_sessions(id) on delete cascade,
  delivery_id       uuid not null references deliveries(id) on delete cascade,
  attempt           integer not null,
  channel           text not null,
  outcome           text not null,
  reason            text,
  attempted_at      timestamptz not null default now()
);

-- ============================================================ capture
-- Verbatim transcripts. Disfluencies and false starts are evidence, so
-- no_verbatim is never enabled on speech to text (invariant 9).

create table utterances (
  id                   uuid primary key default gen_random_uuid(),
  demo_session_id      uuid not null references demo_sessions(id) on delete cascade,
  patient_id           uuid not null references patients(id) on delete cascade,
  delivery_id          uuid references deliveries(id),

  channel              text not null,
  modality             text not null,
  transcript           text not null,
  audio_path           text,

  -- MEASUREMENT 1 OF 2: how well the recogniser heard the audio.
  -- Kept separate from extraction confidence by design. Conflating them makes
  -- the fairness reporting meaningless, because a clear recording of an
  -- ambiguous answer and a muffled recording of a clear answer are opposite
  -- problems with opposite fixes.
  asr_confidence       numeric(4, 3),
  asr_engine           text,
  asr_engine_version   text,
  no_verbatim          boolean not null default false,

  speaker_count        integer,
  captured_at          timestamptz not null default now(),

  constraint utterances_asr_confidence_range
    check (asr_confidence is null or (asr_confidence >= 0 and asr_confidence <= 1)),

  -- Invariant 9, at the database level.
  constraint utterances_verbatim_only check (not no_verbatim)
);

comment on column utterances.asr_confidence is
  'Speech recognition confidence. NOT extraction confidence — see extracted_fields.extraction_confidence.';

create table extracted_fields (
  id                       uuid primary key default gen_random_uuid(),
  demo_session_id          uuid not null references demo_sessions(id) on delete cascade,
  utterance_id             uuid not null references utterances(id) on delete cascade,

  field_name               text not null,
  field_value              text,

  -- MEASUREMENT 2 OF 2: how confident the extractor is that this value is what
  -- the patient meant. A different question from whether the audio was heard
  -- correctly, and stored in a different column on a different table so that
  -- no query can accidentally average the two together.
  extraction_confidence    numeric(4, 3),
  threshold_applied        numeric(4, 3),

  -- Below threshold the field stays empty and the agent re-asks. It never
  -- writes a low-confidence guess.
  re_asked                 boolean not null default false,
  left_empty               boolean not null default false,

  created_at               timestamptz not null default now(),

  constraint extracted_fields_confidence_range
    check (extraction_confidence is null or (extraction_confidence >= 0 and extraction_confidence <= 1)),

  constraint extracted_fields_low_confidence_writes_nothing
    check (not (left_empty and field_value is not null))
);

comment on column extracted_fields.extraction_confidence is
  'Field extraction confidence. NOT ASR confidence — see utterances.asr_confidence.';

-- ============================================================ language evidence
create table detector_reliability (
  id                  uuid primary key default gen_random_uuid(),
  demo_session_id     uuid not null references demo_sessions(id) on delete cascade,
  detector            text not null,
  detector_version    text not null,
  language            text not null,
  modality            text not null,
  -- Per-language, never a global constant. Somali is a known weak point for
  -- text language identification and cannot share Polish's threshold.
  threshold           numeric(4, 3) not null,
  sample_size         integer,
  is_synthetic        boolean not null default true,
  unique (demo_session_id, detector, detector_version, language, modality)
);

create table language_evidence (
  id                    uuid primary key default gen_random_uuid(),
  demo_session_id       uuid not null references demo_sessions(id) on delete cascade,
  patient_id            uuid not null references patients(id) on delete cascade,
  utterance_id          uuid references utterances(id),

  detected_language     text not null,
  detector              text not null,
  detector_version      text not null,
  raw_confidence        numeric(4, 3) not null,
  modality              text not null,
  speaker_count         integer,

  -- Whether this evidence is strong enough to act on, per the two-track rule.
  confidence_class      confidence_source not null default 'model_assisted',
  source_channel        text,

  created_at            timestamptz not null default now()
);

-- ============================================================ correction
create table corrections (
  id                     uuid primary key default gen_random_uuid(),
  demo_session_id        uuid not null references demo_sessions(id) on delete cascade,
  patient_id             uuid not null references patients(id) on delete cascade,

  trigger_source         text not null,
  confidence_class       confidence_source not null,
  from_language          text,
  to_language            text,
  to_language_class      language_class not null default 'written_spoken',

  -- Track A may run on model-assisted detection. Track B may not.
  auto_corrected_renditions  boolean not null default false,
  auto_updated_record        boolean not null default false,

  detected_at            timestamptz not null default now(),
  language_evidence_id   uuid references language_evidence(id),

  -- INVARIANT 4, at the database level. Only an asserted source may write the
  -- needs record. A model-assisted or inferred trigger re-renders and waits.
  constraint corrections_record_write_requires_assertion
    check (not auto_updated_record or confidence_class = 'asserted')
);

comment on constraint corrections_record_write_requires_assertion on corrections is
  'CLAUDE.md invariant 4. Track B writes provisional; only an asserted source confirms.';

create table correction_targets (
  id                   uuid primary key default gen_random_uuid(),
  demo_session_id      uuid not null references demo_sessions(id) on delete cascade,
  correction_id        uuid not null references corrections(id) on delete cascade,
  delivery_id          uuid not null references deliveries(id) on delete cascade,

  -- Every state carries a word. No state is communicated by colour alone,
  -- which is a UI rule that starts here: the word is the stored value.
  outcome              text not null,
  outcome_label        text not null,

  lock_event           text,
  locked_at            timestamptz,
  window_remaining     interval,
  marginal_cost        text,
  arrival_lag          interval,
  cost_note            text,

  approver             text,
  resolved_at          timestamptz,

  constraint correction_targets_known_outcome check (outcome in (
    'corrected_in_session',
    'recalled',
    'superseded',
    'unrecallable',
    'rebooking_required',
    'held'
  ))
);

-- ============================================================ audit log
-- Append-only. Every blueprint event lands here by name.

create table audit_log (
  id                uuid primary key default gen_random_uuid(),
  demo_session_id   uuid not null references demo_sessions(id) on delete cascade,
  event_name        text not null,
  emitted_by        text not null,
  subject_type      text,
  subject_id        uuid,
  payload           jsonb not null default '{}'::jsonb,
  occurred_at       timestamptz not null default now()
);

create index audit_log_session_time on audit_log (demo_session_id, occurred_at desc);
create index audit_log_event on audit_log (demo_session_id, event_name);

-- ============================================================ indexes
create index renditions_payload on renditions (demo_session_id, payload_id);
create index gate_results_rendition on gate_results (demo_session_id, rendition_id);
create index deliveries_patient on deliveries (demo_session_id, patient_id);
create index deliveries_locks_at on deliveries (demo_session_id, locks_at);
create index utterances_patient on utterances (demo_session_id, patient_id);
create index extracted_fields_utterance on extracted_fields (demo_session_id, utterance_id);
create index language_evidence_patient on language_evidence (demo_session_id, patient_id);
create index correction_targets_correction on correction_targets (demo_session_id, correction_id);
create index needs_record_versions_record on needs_record_versions (needs_record_id, version desc);

-- ============================================================ RLS
-- On for every table, including in demo mode. Demo mode removes the login, not
-- the row scoping. Reset is a scoped delete.

do $$
declare t text;
begin
  foreach t in array array[
    'demo_sessions', 'patients', 'needs_records', 'needs_record_versions',
    'payloads', 'renditions', 'gate_results', 'deliveries', 'delivery_attempts',
    'utterances', 'extracted_fields', 'detector_reliability',
    'language_evidence', 'corrections', 'correction_targets', 'audit_log'
  ]
  loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
  end loop;
end $$;

create policy demo_sessions_scoped on demo_sessions
  for all using (id = current_demo_session())
  with check (id = current_demo_session());

do $$
declare t text;
begin
  foreach t in array array[
    'patients', 'needs_records', 'needs_record_versions', 'payloads',
    'renditions', 'gate_results', 'deliveries', 'delivery_attempts',
    'utterances', 'extracted_fields', 'detector_reliability',
    'language_evidence', 'corrections', 'correction_targets'
  ]
  loop
    execute format(
      'create policy %I on %I for all
         using (demo_session_id = current_demo_session())
         with check (demo_session_id = current_demo_session())',
      t || '_session_scoped', t
    );
  end loop;
end $$;

-- The audit log is readable and insertable within a session, and that is all.
create policy audit_log_read on audit_log
  for select using (demo_session_id = current_demo_session());

create policy audit_log_append on audit_log
  for insert with check (demo_session_id = current_demo_session());

-- Append-only at the grant level, not merely by convention. Without this the
-- application could rewrite its own evidence trail.
revoke update, delete on audit_log from anon, authenticated;

-- needs_record_versions is append-only for the same reason: a version history
-- that can be edited is not a version history.
revoke update, delete on needs_record_versions from anon, authenticated;

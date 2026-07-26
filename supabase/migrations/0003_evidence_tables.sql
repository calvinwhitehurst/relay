-- Tables the evidence screens read from.
--
-- 0001 covered the contact lifecycle. The LEARN half of the loop — themes,
-- their observations, and the instrument responses the representativeness
-- figures are computed from — had no home, so the screens were reading the
-- fixture pack off disk. Data that lives in a file is not data a service can
-- query, join or scope by consent.

create table themes (
  id                uuid primary key default gen_random_uuid(),
  demo_session_id   uuid not null references demo_sessions(id) on delete cascade,
  external_ref      text not null,
  label             text not null,
  -- Null where the theme is novel. A theme the existing taxonomy has no name
  -- for is precisely the kind the survey incumbents structurally cannot find,
  -- so this is nullable by design rather than by omission.
  domain_id         text,
  taxonomy_status   text not null default 'mapped',
  urgent_safety     boolean not null default false,
  note              text,
  unique (demo_session_id, external_ref),
  constraint themes_known_taxonomy_status
    check (taxonomy_status in ('mapped', 'novel', 'candidate_ambiguous')),
  -- A mapped theme without a domain is a contradiction; a novel one with a
  -- domain is a mapped theme that nobody reclassified.
  constraint themes_mapped_has_domain
    check ((taxonomy_status = 'mapped') = (domain_id is not null))
);

comment on column themes.domain_id is
  'Null for novel themes. A theme with no home in the taxonomy is a finding, not a gap.';

create table theme_observations (
  id                    uuid primary key default gen_random_uuid(),
  demo_session_id       uuid not null references demo_sessions(id) on delete cascade,
  theme_id              uuid not null references themes(id) on delete cascade,
  patient_id            uuid not null references patients(id) on delete cascade,
  pathway_id            text,
  observed_at           timestamptz not null,
  -- Findings are built only from observations inside the scope they were given
  -- under. A finding assembled from data outside its consent scope is not
  -- publishable at all, so the scope travels with the observation.
  consent_scope         text not null default 'care_communications',
  source_utterance_id   uuid references utterances(id),
  seeded_as             text
);

create index theme_observations_theme on theme_observations (demo_session_id, theme_id, observed_at desc);
create index theme_observations_patient on theme_observations (demo_session_id, patient_id);

create table instrument_responses (
  id                    uuid primary key default gen_random_uuid(),
  demo_session_id       uuid not null references demo_sessions(id) on delete cascade,
  patient_id            uuid not null references patients(id) on delete cascade,
  instrument_ref        text not null,
  wave                  text not null,

  -- Administration metadata. Every administration carries channel, format,
  -- language and rendering version, because a response without them cannot be
  -- compared with another response.
  channel               text,
  format                text,
  language              text,
  spoken_language       text,
  rendering_version     text,
  interpreted           boolean not null default false,
  proxy_submitted       boolean not null default false,

  answers               jsonb,

  -- A blocked administration is recorded as an access limitation rather than
  -- dropped. The gap between who was asked and who could answer is the
  -- measurement; silently omitting the blocked rows erases it.
  blocked               boolean not null default false,
  reason_code           text,
  substitution_offered  text,
  recorded_as           text,

  consent_scope         text not null default 'care_communications',
  responded_at          timestamptz,

  constraint instrument_responses_blocked_has_reason
    check (not blocked or reason_code is not null),
  constraint instrument_responses_blocked_has_no_answers
    check (not blocked or answers is null)
);

create index instrument_responses_patient on instrument_responses (demo_session_id, patient_id);
create index instrument_responses_wave on instrument_responses (demo_session_id, wave);

comment on constraint instrument_responses_blocked_has_no_answers on instrument_responses is
  'A blocked administration has no answers. Recording both would mean the block did not hold.';

-- ---------------------------------------------------------------- RLS
do $$
declare t text;
begin
  foreach t in array array['themes', 'theme_observations', 'instrument_responses']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format(
      'create policy %I on %I for all
         using (demo_session_id = current_demo_session())
         with check (demo_session_id = current_demo_session())',
      t || '_session_scoped', t
    );
  end loop;
end $$;

-- Observations are evidence. Same reasoning as the audit log: a trail that can
-- be edited after the fact is not a trail.
revoke update, delete, truncate on theme_observations from anon, authenticated;
